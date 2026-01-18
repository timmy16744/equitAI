"""Celery tasks for automated trading operations."""

import asyncio
import uuid
from datetime import date, datetime, timezone
from typing import Optional

import structlog
from celery import shared_task
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from backend.broker.alpaca_client import (
    AlpacaClient,
    AlpacaEnvironment,
    OrderSide,
    OrderType,
)
from backend.broker.safety_controls import SafetyControls
from backend.database.models import (
    BrokerOrder,
    DailyTradingStats,
    TradingSession,
)
from backend.settings.manager import SettingsManager
from backend.tasks.celery_app import celery_app

logger = structlog.get_logger(__name__)

# Database URL from environment
import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://equities:equities_dev_password@localhost:5432/equities_ai",
)


async def get_async_session() -> AsyncSession:
    """Create async database session."""
    engine = create_async_engine(DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    return async_session()


async def get_alpaca_client(settings: SettingsManager) -> Optional[AlpacaClient]:
    """Create Alpaca client if configured."""
    api_key = await settings.get("alpaca_api_key", category="trading")
    api_secret = await settings.get("alpaca_api_secret", category="trading")

    if not api_key or not api_secret:
        logger.warning("Alpaca credentials not configured")
        return None

    environment_str = await settings.get(
        "alpaca_environment",
        category="trading",
        default="paper",
    )
    environment = (
        AlpacaEnvironment.LIVE
        if environment_str == "live"
        else AlpacaEnvironment.PAPER
    )

    return AlpacaClient(
        api_key=api_key,
        api_secret=api_secret,
        environment=environment,
    )


def run_async(coro):
    """Run async coroutine in sync context."""
    loop = asyncio.get_event_loop()
    if loop.is_running():
        # Create new event loop if current one is running
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    return loop.run_until_complete(coro)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def run_automated_trading(self, session_name: str = "scheduled") -> dict:
    """
    Run automated trading session.

    This task:
    1. Checks if automation is enabled
    2. Runs safety checks
    3. Triggers analysis pipeline
    4. Generates and submits orders via Alpaca
    """
    return run_async(_run_automated_trading(session_name))


async def _run_automated_trading(session_name: str) -> dict:
    """Async implementation of automated trading."""
    session_id = f"session-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:8]}"
    db = await get_async_session()

    try:
        settings = SettingsManager(db)

        # Check if automation is enabled
        automation_enabled = await settings.get(
            "automation_enabled",
            category="trading",
            default=False,
        )
        if not automation_enabled:
            logger.info("Automation is disabled, skipping")
            return {"status": "skipped", "reason": "automation_disabled"}

        # Create trading session record
        trading_session = TradingSession(
            session_id=session_id,
            session_type="scheduled",
            trigger_source="celery_beat",
            status="running",
        )
        db.add(trading_session)
        await db.commit()
        await db.refresh(trading_session)

        # Initialize safety controls
        safety = SafetyControls(db, settings)

        # Run safety checks
        safety_status = await safety.check_all()
        if not safety_status.can_trade:
            logger.warning(
                "Safety checks failed",
                session_id=session_id,
                checks=[c.to_dict() for c in safety_status.checks if not c.passed],
            )
            trading_session.status = "aborted"
            trading_session.error_message = "Safety checks failed"
            trading_session.safety_checks_passed = False
            trading_session.ended_at = datetime.now(timezone.utc)
            await db.commit()
            return {
                "status": "aborted",
                "reason": "safety_checks_failed",
                "checks": [c.to_dict() for c in safety_status.checks],
            }

        # Get Alpaca client
        alpaca = await get_alpaca_client(settings)
        if not alpaca:
            logger.error("Alpaca client not configured")
            trading_session.status = "failed"
            trading_session.error_message = "Alpaca not configured"
            trading_session.ended_at = datetime.now(timezone.utc)
            await db.commit()
            return {"status": "failed", "reason": "alpaca_not_configured"}

        # Check if market is open
        is_open = await alpaca.is_market_open()
        if not is_open:
            logger.info("Market is closed")
            trading_session.status = "completed"
            trading_session.ended_at = datetime.now(timezone.utc)
            trading_session.details = {"reason": "market_closed"}
            await db.commit()
            await alpaca.close()
            return {"status": "completed", "reason": "market_closed"}

        # Run analysis and get execution orders
        from backend.agents.execution_agent import ExecutionAgent
        import redis.asyncio as redis_lib

        redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
        redis_client = redis_lib.from_url(redis_url)

        portfolio_value = await settings.get(
            "portfolio_size",
            category="risk_management",
            default=100000.0,
        )

        execution_agent = ExecutionAgent(
            db=db,
            redis_client=redis_client,
            portfolio_value=portfolio_value,
        )

        # Run the execution agent
        result = await execution_agent.run()
        pending_orders = execution_agent.get_pending_orders()

        trading_session.signals_analyzed = len(pending_orders)
        orders_submitted = 0
        orders_filled = 0
        orders_rejected = 0
        total_value = 0.0

        # Submit orders to Alpaca
        for order in pending_orders:
            # Check if order requires approval
            if order.requires_approval:
                logger.info(
                    "Order requires approval, skipping",
                    symbol=order.symbol,
                    reason=order.approval_reason,
                )
                continue

            # Run safety check for this specific order
            order_value = order.kelly_sizing.position_size_dollars
            order_safety = await safety.check_all(
                symbol=order.symbol,
                order_value=order_value,
            )

            if not order_safety.can_trade:
                logger.warning(
                    "Order failed safety check",
                    symbol=order.symbol,
                    checks=[c.to_dict() for c in order_safety.checks if not c.passed],
                )
                continue

            # Determine order side
            side = (
                OrderSide.BUY
                if order.action.value in ["buy", "cover"]
                else OrderSide.SELL
            )

            # Map order type
            order_type_map = {
                "market": OrderType.MARKET,
                "limit": OrderType.LIMIT,
                "stop": OrderType.STOP,
                "stop_limit": OrderType.STOP_LIMIT,
            }
            alpaca_order_type = order_type_map.get(
                order.order_type.value, OrderType.MARKET
            )

            # Submit to Alpaca
            client_order_id = f"eq-{uuid.uuid4().hex[:12]}"
            alpaca_order = await alpaca.execute_trade(
                symbol=order.symbol,
                side=side,
                quantity=order.quantity,
                order_type=alpaca_order_type,
                limit_price=order.limit_price,
                client_order_id=client_order_id,
            )

            if alpaca_order:
                # Create broker order record
                broker_order = BrokerOrder(
                    trading_session_id=trading_session.id,
                    broker_order_id=alpaca_order.id,
                    client_order_id=client_order_id,
                    broker="alpaca",
                    symbol=order.symbol,
                    side=side.value,
                    order_type=alpaca_order_type.value,
                    quantity=order.quantity,
                    limit_price=order.limit_price,
                    status=alpaca_order.status,
                    submitted_at=datetime.now(timezone.utc),
                    safety_check_passed=True,
                    safety_check_details=order_safety.to_dict(),
                )
                db.add(broker_order)

                orders_submitted += 1
                total_value += order_value

                if alpaca_order.status == "filled":
                    orders_filled += 1
                    broker_order.filled_quantity = alpaca_order.filled_qty
                    broker_order.filled_avg_price = alpaca_order.filled_avg_price
                    broker_order.filled_at = alpaca_order.filled_at

                    # Update daily stats
                    await safety.increment_trade_count()

                logger.info(
                    "Order submitted",
                    order_id=alpaca_order.id,
                    symbol=order.symbol,
                    status=alpaca_order.status,
                )
            else:
                orders_rejected += 1
                logger.error(
                    "Failed to submit order",
                    symbol=order.symbol,
                )

        # Update trading session
        trading_session.orders_generated = len(pending_orders)
        trading_session.orders_submitted = orders_submitted
        trading_session.orders_filled = orders_filled
        trading_session.orders_rejected = orders_rejected
        trading_session.total_value_traded = total_value
        trading_session.status = "completed"
        trading_session.ended_at = datetime.now(timezone.utc)

        await db.commit()
        await alpaca.close()
        await redis_client.close()

        return {
            "status": "completed",
            "session_id": session_id,
            "orders_submitted": orders_submitted,
            "orders_filled": orders_filled,
            "orders_rejected": orders_rejected,
            "total_value": total_value,
        }

    except Exception as e:
        logger.exception("Error in automated trading", error=str(e))
        return {"status": "error", "error": str(e)}
    finally:
        await db.close()


@shared_task(bind=True)
def run_safety_check(self) -> dict:
    """
    Run safety check during market hours.

    Monitors P&L and triggers kill switch if limits exceeded.
    """
    return run_async(_run_safety_check())


async def _run_safety_check() -> dict:
    """Async implementation of safety check."""
    db = await get_async_session()

    try:
        settings = SettingsManager(db)
        safety = SafetyControls(db, settings)

        # Check if automation is enabled
        automation_enabled = await settings.get(
            "automation_enabled",
            category="trading",
            default=False,
        )
        if not automation_enabled:
            return {"status": "skipped", "reason": "automation_disabled"}

        # Get Alpaca client for account info
        alpaca = await get_alpaca_client(settings)
        if not alpaca:
            return {"status": "skipped", "reason": "alpaca_not_configured"}

        # Get current account equity
        account = await alpaca.get_account()
        if account:
            portfolio_value = await settings.get(
                "portfolio_size",
                category="risk_management",
                default=100000.0,
            )

            # Calculate unrealized P&L
            positions = await alpaca.get_positions()
            unrealized_pnl = sum(p.unrealized_pl for p in positions)

            # Update daily stats
            today = date.today()
            target_datetime = datetime.combine(
                today,
                datetime.min.time(),
                tzinfo=timezone.utc,
            )
            stmt = select(DailyTradingStats).where(
                func.date(DailyTradingStats.date) == today
            )
            result = await db.execute(stmt)
            stats = result.scalar_one_or_none()

            if stats:
                stats.unrealized_pnl = unrealized_pnl
                stats.ending_equity = account.equity
                await db.commit()

        # Run safety checks
        safety_status = await safety.check_all()

        await alpaca.close()

        return {
            "status": "completed",
            "can_trade": safety_status.can_trade,
            "kill_switch_active": safety_status.kill_switch_active,
            "checks": [c.to_dict() for c in safety_status.checks],
        }

    except Exception as e:
        logger.exception("Error in safety check", error=str(e))
        return {"status": "error", "error": str(e)}
    finally:
        await db.close()


@shared_task(bind=True)
def sync_broker_positions(self) -> dict:
    """
    Sync positions from Alpaca to local database.
    """
    return run_async(_sync_broker_positions())


async def _sync_broker_positions() -> dict:
    """Async implementation of position sync."""
    db = await get_async_session()

    try:
        settings = SettingsManager(db)

        alpaca = await get_alpaca_client(settings)
        if not alpaca:
            return {"status": "skipped", "reason": "alpaca_not_configured"}

        # Get positions
        positions = await alpaca.get_positions()

        # Get account
        account = await alpaca.get_account()

        # Update any pending orders
        pending_orders = await db.execute(
            select(BrokerOrder).where(
                BrokerOrder.status.in_(["new", "pending", "partially_filled", "accepted"])
            )
        )

        for broker_order in pending_orders.scalars():
            alpaca_order = await alpaca.get_order(broker_order.broker_order_id)
            if alpaca_order:
                broker_order.status = alpaca_order.status
                broker_order.filled_quantity = alpaca_order.filled_qty
                broker_order.filled_avg_price = alpaca_order.filled_avg_price

                if alpaca_order.filled_at:
                    broker_order.filled_at = alpaca_order.filled_at
                if alpaca_order.canceled_at:
                    broker_order.canceled_at = alpaca_order.canceled_at

        await db.commit()
        await alpaca.close()

        return {
            "status": "completed",
            "positions_count": len(positions),
            "account_equity": account.equity if account else None,
        }

    except Exception as e:
        logger.exception("Error syncing positions", error=str(e))
        return {"status": "error", "error": str(e)}
    finally:
        await db.close()


@shared_task(bind=True)
def reset_daily_stats(self) -> dict:
    """
    Reset daily trading stats at midnight.

    - Creates new daily stats record
    - Optionally resets kill switch (configurable)
    """
    return run_async(_reset_daily_stats())


async def _reset_daily_stats() -> dict:
    """Async implementation of daily stats reset."""
    db = await get_async_session()

    try:
        settings = SettingsManager(db)

        # Create new daily stats for today
        today = date.today()
        target_datetime = datetime.combine(
            today,
            datetime.min.time(),
            tzinfo=timezone.utc,
        )

        # Get limits for the new day
        max_trades = await settings.get(
            "max_daily_trades",
            category="trading",
            default=10,
        )
        max_loss = await settings.get(
            "max_daily_loss",
            category="trading",
            default=1000.0,
        )

        # Check if stats already exist
        stmt = select(DailyTradingStats).where(
            func.date(DailyTradingStats.date) == today
        )
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if not existing:
            new_stats = DailyTradingStats(
                date=target_datetime,
                trade_limit_max=max_trades,
                loss_limit_max=max_loss,
            )
            db.add(new_stats)
            await db.commit()

        # Reset kill switch at start of new day (optional)
        kill_switch_active = await settings.get(
            "kill_switch_active",
            category="trading",
            default=False,
        )
        if kill_switch_active:
            # Deactivate kill switch for new trading day
            await settings.set(
                "kill_switch_active",
                "false",
                category="trading",
            )
            logger.info("Kill switch reset for new trading day")

        return {
            "status": "completed",
            "date": today.isoformat(),
            "trade_limit": max_trades,
            "loss_limit": max_loss,
        }

    except Exception as e:
        logger.exception("Error resetting daily stats", error=str(e))
        return {"status": "error", "error": str(e)}
    finally:
        await db.close()


@shared_task(bind=True)
def trigger_manual_trading(self) -> dict:
    """
    Manually triggered trading session via API.
    """
    return run_async(_run_automated_trading("manual"))
