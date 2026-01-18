"""Safety controls for automated trading."""

from dataclasses import dataclass
from datetime import date, datetime, timezone
from enum import Enum
from typing import Any, Optional

import structlog
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database.models import BrokerOrder, DailyTradingStats
from backend.settings.manager import SettingsManager

logger = structlog.get_logger(__name__)


class SafetyCheckType(str, Enum):
    """Types of safety checks."""

    KILL_SWITCH = "kill_switch"
    DAILY_TRADE_LIMIT = "daily_trade_limit"
    DAILY_LOSS_LIMIT = "daily_loss_limit"
    POSITION_VALUE_LIMIT = "position_value_limit"
    SYMBOL_ALLOWLIST = "symbol_allowlist"
    MARKET_HOURS = "market_hours"
    ORDER_APPROVAL = "order_approval"


@dataclass
class SafetyCheckResult:
    """Result of a safety check."""

    passed: bool
    check_type: SafetyCheckType
    message: str
    details: Optional[dict] = None

    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "passed": self.passed,
            "check_type": self.check_type.value,
            "message": self.message,
            "details": self.details or {},
        }


@dataclass
class SafetyStatus:
    """Overall safety status."""

    can_trade: bool
    kill_switch_active: bool
    checks: list[SafetyCheckResult]
    daily_stats: Optional[dict] = None

    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "can_trade": self.can_trade,
            "kill_switch_active": self.kill_switch_active,
            "checks": [c.to_dict() for c in self.checks],
            "daily_stats": self.daily_stats,
        }


class SafetyControls:
    """
    Safety controls for automated trading.

    Implements:
    - Kill switch (emergency stop)
    - Daily trade count limit
    - Daily loss limit (absolute and percentage)
    - Maximum position value per trade
    - Symbol allowlist
    - Order approval requirements
    """

    def __init__(
        self,
        db: AsyncSession,
        settings: SettingsManager,
    ) -> None:
        """
        Initialize safety controls.

        Args:
            db: Database session
            settings: Settings manager
        """
        self.db = db
        self.settings = settings
        self._logger = logger.bind(component="safety_controls")

    async def check_all(
        self,
        symbol: Optional[str] = None,
        order_value: Optional[float] = None,
    ) -> SafetyStatus:
        """
        Run all safety checks.

        Args:
            symbol: Symbol being traded (for allowlist check)
            order_value: Value of order (for position limit check)

        Returns:
            SafetyStatus with all check results
        """
        checks = []

        # Kill switch check (always first)
        kill_switch_result = await self.check_kill_switch()
        checks.append(kill_switch_result)

        # If kill switch is active, no need for other checks
        if not kill_switch_result.passed:
            return SafetyStatus(
                can_trade=False,
                kill_switch_active=True,
                checks=checks,
            )

        # Run remaining checks
        checks.append(await self.check_daily_trade_limit())
        checks.append(await self.check_daily_loss_limit())

        if order_value is not None:
            checks.append(await self.check_position_value_limit(order_value))

        if symbol is not None:
            checks.append(await self.check_symbol_allowlist(symbol))

        # Get daily stats for status
        daily_stats = await self._get_daily_stats()

        # Determine if trading is allowed
        can_trade = all(check.passed for check in checks)

        return SafetyStatus(
            can_trade=can_trade,
            kill_switch_active=False,
            checks=checks,
            daily_stats=daily_stats,
        )

    async def check_kill_switch(self) -> SafetyCheckResult:
        """
        Check if kill switch is active.

        Returns:
            SafetyCheckResult
        """
        kill_switch = await self.settings.get(
            "kill_switch_active",
            category="trading",
            default=False,
        )

        if kill_switch:
            self._logger.warning("Kill switch is active")
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.KILL_SWITCH,
                message="Kill switch is active - all trading halted",
            )

        return SafetyCheckResult(
            passed=True,
            check_type=SafetyCheckType.KILL_SWITCH,
            message="Kill switch is not active",
        )

    async def check_daily_trade_limit(self) -> SafetyCheckResult:
        """
        Check if daily trade limit has been reached.

        Returns:
            SafetyCheckResult
        """
        max_trades = await self.settings.get(
            "max_daily_trades",
            category="trading",
            default=10,
        )

        # Get today's trade count
        today = date.today()
        stats = await self._get_or_create_daily_stats(today)
        current_trades = stats.total_trades if stats else 0

        if current_trades >= max_trades:
            self._logger.warning(
                "Daily trade limit reached",
                current=current_trades,
                max=max_trades,
            )
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.DAILY_TRADE_LIMIT,
                message=f"Daily trade limit reached ({current_trades}/{max_trades})",
                details={"current": current_trades, "max": max_trades},
            )

        return SafetyCheckResult(
            passed=True,
            check_type=SafetyCheckType.DAILY_TRADE_LIMIT,
            message=f"Within daily trade limit ({current_trades}/{max_trades})",
            details={"current": current_trades, "max": max_trades},
        )

    async def check_daily_loss_limit(self) -> SafetyCheckResult:
        """
        Check if daily loss limit has been exceeded.

        Returns:
            SafetyCheckResult
        """
        max_loss = await self.settings.get(
            "max_daily_loss",
            category="trading",
            default=1000.0,
        )
        max_loss_pct = await self.settings.get(
            "max_daily_loss_pct",
            category="trading",
            default=2.0,
        )
        portfolio_size = await self.settings.get(
            "portfolio_size",
            category="risk_management",
            default=100000.0,
        )

        # Get today's P&L
        today = date.today()
        stats = await self._get_or_create_daily_stats(today)
        current_pnl = stats.realized_pnl if stats else 0.0

        # Check absolute loss limit
        if current_pnl <= -max_loss:
            self._logger.warning(
                "Daily loss limit reached (absolute)",
                current_pnl=current_pnl,
                max_loss=max_loss,
            )
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.DAILY_LOSS_LIMIT,
                message=f"Daily loss limit exceeded (${current_pnl:.2f} vs ${max_loss:.2f} max)",
                details={
                    "current_pnl": current_pnl,
                    "max_loss": max_loss,
                    "trigger": "absolute",
                },
            )

        # Check percentage loss limit
        loss_pct = (current_pnl / portfolio_size) * 100 if portfolio_size > 0 else 0
        if loss_pct <= -max_loss_pct:
            self._logger.warning(
                "Daily loss limit reached (percentage)",
                current_pnl=current_pnl,
                loss_pct=loss_pct,
                max_loss_pct=max_loss_pct,
            )
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.DAILY_LOSS_LIMIT,
                message=f"Daily loss limit exceeded ({loss_pct:.2f}% vs {max_loss_pct:.2f}% max)",
                details={
                    "current_pnl": current_pnl,
                    "loss_pct": loss_pct,
                    "max_loss_pct": max_loss_pct,
                    "trigger": "percentage",
                },
            )

        return SafetyCheckResult(
            passed=True,
            check_type=SafetyCheckType.DAILY_LOSS_LIMIT,
            message=f"Within daily loss limit (P&L: ${current_pnl:.2f})",
            details={
                "current_pnl": current_pnl,
                "max_loss": max_loss,
                "loss_pct": loss_pct,
                "max_loss_pct": max_loss_pct,
            },
        )

    async def check_position_value_limit(self, order_value: float) -> SafetyCheckResult:
        """
        Check if order value exceeds position limit.

        Args:
            order_value: Value of the proposed order

        Returns:
            SafetyCheckResult
        """
        max_position = await self.settings.get(
            "max_position_value",
            category="trading",
            default=10000.0,
        )

        if order_value > max_position:
            self._logger.warning(
                "Order exceeds position limit",
                order_value=order_value,
                max_position=max_position,
            )
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.POSITION_VALUE_LIMIT,
                message=f"Order value (${order_value:.2f}) exceeds position limit (${max_position:.2f})",
                details={
                    "order_value": order_value,
                    "max_position": max_position,
                },
            )

        return SafetyCheckResult(
            passed=True,
            check_type=SafetyCheckType.POSITION_VALUE_LIMIT,
            message=f"Order value (${order_value:.2f}) within position limit",
            details={
                "order_value": order_value,
                "max_position": max_position,
            },
        )

    async def check_symbol_allowlist(self, symbol: str) -> SafetyCheckResult:
        """
        Check if symbol is in the allowlist.

        Args:
            symbol: Stock symbol to check

        Returns:
            SafetyCheckResult
        """
        allowed_symbols = await self.settings.get(
            "allowed_symbols",
            category="trading",
            default=[],
        )

        # Empty list means all symbols allowed
        if not allowed_symbols:
            return SafetyCheckResult(
                passed=True,
                check_type=SafetyCheckType.SYMBOL_ALLOWLIST,
                message="All symbols allowed (no allowlist configured)",
            )

        if symbol.upper() not in [s.upper() for s in allowed_symbols]:
            self._logger.warning(
                "Symbol not in allowlist",
                symbol=symbol,
                allowed=allowed_symbols,
            )
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.SYMBOL_ALLOWLIST,
                message=f"Symbol {symbol} not in allowlist",
                details={
                    "symbol": symbol,
                    "allowed_symbols": allowed_symbols,
                },
            )

        return SafetyCheckResult(
            passed=True,
            check_type=SafetyCheckType.SYMBOL_ALLOWLIST,
            message=f"Symbol {symbol} is in allowlist",
        )

    async def check_order_approval(self, order_value: float) -> SafetyCheckResult:
        """
        Check if order requires manual approval.

        Args:
            order_value: Value of the proposed order

        Returns:
            SafetyCheckResult
        """
        require_approval = await self.settings.get(
            "require_order_approval",
            category="trading",
            default=False,
        )
        approval_threshold = await self.settings.get(
            "require_approval_threshold",
            category="trading",
            default=5000.0,
        )

        if require_approval:
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.ORDER_APPROVAL,
                message="All orders require approval",
                details={"reason": "require_order_approval is enabled"},
            )

        if order_value > approval_threshold:
            return SafetyCheckResult(
                passed=False,
                check_type=SafetyCheckType.ORDER_APPROVAL,
                message=f"Order value (${order_value:.2f}) exceeds approval threshold (${approval_threshold:.2f})",
                details={
                    "order_value": order_value,
                    "threshold": approval_threshold,
                },
            )

        return SafetyCheckResult(
            passed=True,
            check_type=SafetyCheckType.ORDER_APPROVAL,
            message="Order does not require approval",
        )

    async def activate_kill_switch(self, reason: str) -> None:
        """
        Activate the kill switch.

        Args:
            reason: Reason for activating kill switch
        """
        await self.settings.set(
            "kill_switch_active",
            "true",
            category="trading",
        )

        # Update daily stats
        today = date.today()
        stats = await self._get_or_create_daily_stats(today)
        if stats:
            stats.kill_switch_triggered = True
            stats.kill_switch_trigger_reason = reason
            stats.kill_switch_triggered_at = datetime.now(timezone.utc)
            await self.db.commit()

        self._logger.warning(
            "Kill switch activated",
            reason=reason,
        )

    async def deactivate_kill_switch(self) -> None:
        """Deactivate the kill switch."""
        await self.settings.set(
            "kill_switch_active",
            "false",
            category="trading",
        )
        self._logger.info("Kill switch deactivated")

    async def increment_trade_count(self) -> None:
        """Increment the daily trade count."""
        today = date.today()
        stats = await self._get_or_create_daily_stats(today)
        if stats:
            stats.total_trades += 1
            await self.db.commit()

    async def update_daily_pnl(self, pnl_change: float) -> None:
        """
        Update daily P&L.

        Args:
            pnl_change: Change in P&L (positive or negative)
        """
        today = date.today()
        stats = await self._get_or_create_daily_stats(today)
        if stats:
            stats.realized_pnl += pnl_change
            await self.db.commit()

            # Check if loss limit is now exceeded
            result = await self.check_daily_loss_limit()
            if not result.passed:
                await self.activate_kill_switch(
                    f"Daily loss limit exceeded: {result.message}"
                )

    async def _get_or_create_daily_stats(
        self, target_date: date
    ) -> Optional[DailyTradingStats]:
        """Get or create daily stats record."""
        # Convert date to datetime
        target_datetime = datetime.combine(
            target_date,
            datetime.min.time(),
            tzinfo=timezone.utc,
        )

        stmt = select(DailyTradingStats).where(
            func.date(DailyTradingStats.date) == target_date
        )
        result = await self.db.execute(stmt)
        stats = result.scalar_one_or_none()

        if not stats:
            # Get limits for the record
            max_trades = await self.settings.get(
                "max_daily_trades",
                category="trading",
                default=10,
            )
            max_loss = await self.settings.get(
                "max_daily_loss",
                category="trading",
                default=1000.0,
            )

            stats = DailyTradingStats(
                date=target_datetime,
                trade_limit_max=max_trades,
                loss_limit_max=max_loss,
            )
            self.db.add(stats)
            await self.db.commit()
            await self.db.refresh(stats)

        return stats

    async def _get_daily_stats(self) -> Optional[dict]:
        """Get current daily stats as dictionary."""
        today = date.today()
        stats = await self._get_or_create_daily_stats(today)
        if stats:
            return {
                "date": today.isoformat(),
                "total_trades": stats.total_trades,
                "trade_limit_max": stats.trade_limit_max,
                "realized_pnl": stats.realized_pnl,
                "loss_limit_max": stats.loss_limit_max,
                "kill_switch_triggered": stats.kill_switch_triggered,
            }
        return None
