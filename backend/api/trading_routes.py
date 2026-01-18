"""Trading API routes for broker integration and automation."""

import uuid
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.auth_routes import get_current_active_user
from backend.broker.alpaca_client import (
    AlpacaClient,
    AlpacaEnvironment,
    OrderRequest,
    OrderSide,
    OrderType,
    TimeInForce,
)
from backend.broker.safety_controls import SafetyControls
from backend.database import get_db
from backend.database.models import (
    BrokerOrder,
    DailyTradingStats,
    TradingSession,
)
from backend.database.auth_models import User
from backend.settings.manager import SettingsManager

router = APIRouter()


# Request/Response Models
class ToggleRequest(BaseModel):
    """Request to toggle a boolean setting."""

    enabled: bool


class ManualOrderRequest(BaseModel):
    """Request to submit a manual order."""

    symbol: str
    side: str = Field(..., pattern="^(buy|sell)$")
    quantity: float = Field(..., gt=0)
    order_type: str = Field(default="market", pattern="^(market|limit|stop|stop_limit)$")
    limit_price: Optional[float] = None
    stop_price: Optional[float] = None
    time_in_force: str = Field(default="day", pattern="^(day|gtc|ioc|fok)$")


class TradingStatusResponse(BaseModel):
    """Trading status response."""

    automation_enabled: bool
    kill_switch_active: bool
    alpaca_configured: bool
    alpaca_environment: str
    market_open: Optional[bool] = None
    account: Optional[dict] = None
    safety_status: dict
    daily_stats: Optional[dict] = None


async def get_alpaca_client(settings: SettingsManager) -> Optional[AlpacaClient]:
    """Create Alpaca client if configured."""
    api_key = await settings.get("alpaca_api_key", category="trading")
    api_secret = await settings.get("alpaca_api_secret", category="trading")

    if not api_key or not api_secret:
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


@router.get("/status")
async def get_trading_status(
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> TradingStatusResponse:
    """Get current trading status, account info, and safety status."""
    settings = SettingsManager(db)
    safety = SafetyControls(db, settings)

    # Get settings
    automation_enabled = await settings.get(
        "automation_enabled",
        category="trading",
        default=False,
    )
    kill_switch_active = await settings.get(
        "kill_switch_active",
        category="trading",
        default=False,
    )
    environment = await settings.get(
        "alpaca_environment",
        category="trading",
        default="paper",
    )

    # Get Alpaca client
    alpaca = await get_alpaca_client(settings)
    alpaca_configured = alpaca is not None

    account_data = None
    market_open = None

    if alpaca:
        try:
            account = await alpaca.get_account()
            if account:
                account_data = {
                    "account_number": account.account_number,
                    "status": account.status,
                    "buying_power": account.buying_power,
                    "cash": account.cash,
                    "portfolio_value": account.portfolio_value,
                    "equity": account.equity,
                    "daytrade_count": account.daytrade_count,
                    "pattern_day_trader": account.pattern_day_trader,
                    "trading_blocked": account.trading_blocked,
                }

            market_open = await alpaca.is_market_open()
        finally:
            await alpaca.close()

    # Get safety status
    safety_status = await safety.check_all()

    # Get daily stats
    today = date.today()
    stmt = select(DailyTradingStats).where(
        func.date(DailyTradingStats.date) == today
    )
    result = await db.execute(stmt)
    stats = result.scalar_one_or_none()

    daily_stats = None
    if stats:
        daily_stats = {
            "date": today.isoformat(),
            "total_trades": stats.total_trades,
            "trade_limit_max": stats.trade_limit_max,
            "realized_pnl": stats.realized_pnl,
            "unrealized_pnl": stats.unrealized_pnl,
            "loss_limit_max": stats.loss_limit_max,
            "orders_submitted": stats.orders_submitted,
            "orders_filled": stats.orders_filled,
        }

    return TradingStatusResponse(
        automation_enabled=automation_enabled,
        kill_switch_active=kill_switch_active,
        alpaca_configured=alpaca_configured,
        alpaca_environment=environment,
        market_open=market_open,
        account=account_data,
        safety_status=safety_status.to_dict(),
        daily_stats=daily_stats,
    )


@router.post("/automation")
async def toggle_automation(
    request: ToggleRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Enable or disable automated trading."""
    settings = SettingsManager(db)

    await settings.set(
        "automation_enabled",
        str(request.enabled).lower(),
        category="trading",
    )

    return {
        "status": "success",
        "automation_enabled": request.enabled,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.post("/kill-switch")
async def toggle_kill_switch(
    request: ToggleRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Activate or deactivate the kill switch."""
    settings = SettingsManager(db)
    safety = SafetyControls(db, settings)

    if request.enabled:
        await safety.activate_kill_switch(f"Manually activated by user {user.id}")
    else:
        await safety.deactivate_kill_switch()

    return {
        "status": "success",
        "kill_switch_active": request.enabled,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/orders")
async def get_orders(
    status: Optional[str] = Query(default=None),
    symbol: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get order history."""
    query = select(BrokerOrder).order_by(desc(BrokerOrder.created_at))

    if status:
        query = query.where(BrokerOrder.status == status)
    if symbol:
        query = query.where(BrokerOrder.symbol == symbol.upper())

    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    orders = result.scalars().all()

    return {
        "orders": [
            {
                "id": o.id,
                "broker_order_id": o.broker_order_id,
                "client_order_id": o.client_order_id,
                "symbol": o.symbol,
                "side": o.side,
                "order_type": o.order_type,
                "quantity": o.quantity,
                "limit_price": o.limit_price,
                "status": o.status,
                "filled_quantity": o.filled_quantity,
                "filled_avg_price": o.filled_avg_price,
                "submitted_at": o.submitted_at.isoformat() if o.submitted_at else None,
                "filled_at": o.filled_at.isoformat() if o.filled_at else None,
                "created_at": o.created_at.isoformat(),
            }
            for o in orders
        ],
        "limit": limit,
        "offset": offset,
    }


@router.post("/orders")
async def submit_order(
    request: ManualOrderRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Submit a manual order."""
    settings = SettingsManager(db)
    safety = SafetyControls(db, settings)

    # Get Alpaca client
    alpaca = await get_alpaca_client(settings)
    if not alpaca:
        raise HTTPException(
            status_code=400,
            detail="Alpaca not configured. Please set API credentials.",
        )

    try:
        # Check kill switch
        kill_switch = await settings.get(
            "kill_switch_active",
            category="trading",
            default=False,
        )
        if kill_switch:
            raise HTTPException(
                status_code=403,
                detail="Kill switch is active. Trading is halted.",
            )

        # Estimate order value for safety check
        # For market orders, we'd need current price
        # For now, use limit price or a reasonable estimate
        order_value = request.quantity * (request.limit_price or 100)

        # Run safety checks
        safety_status = await safety.check_all(
            symbol=request.symbol.upper(),
            order_value=order_value,
        )

        if not safety_status.can_trade:
            failed_checks = [c for c in safety_status.checks if not c.passed]
            raise HTTPException(
                status_code=403,
                detail=f"Safety check failed: {failed_checks[0].message}" if failed_checks else "Safety check failed",
            )

        # Map request to Alpaca types
        side = OrderSide.BUY if request.side == "buy" else OrderSide.SELL
        order_type_map = {
            "market": OrderType.MARKET,
            "limit": OrderType.LIMIT,
            "stop": OrderType.STOP,
            "stop_limit": OrderType.STOP_LIMIT,
        }
        tif_map = {
            "day": TimeInForce.DAY,
            "gtc": TimeInForce.GTC,
            "ioc": TimeInForce.IOC,
            "fok": TimeInForce.FOK,
        }

        client_order_id = f"manual-{uuid.uuid4().hex[:12]}"

        order_request = OrderRequest(
            symbol=request.symbol.upper(),
            qty=request.quantity,
            side=side,
            type=order_type_map[request.order_type],
            time_in_force=tif_map[request.time_in_force],
            limit_price=request.limit_price,
            stop_price=request.stop_price,
            client_order_id=client_order_id,
        )

        # Submit to Alpaca
        alpaca_order = await alpaca.submit_order(order_request)

        if not alpaca_order:
            raise HTTPException(
                status_code=500,
                detail="Failed to submit order to broker",
            )

        # Create broker order record
        broker_order = BrokerOrder(
            broker_order_id=alpaca_order.id,
            client_order_id=client_order_id,
            broker="alpaca",
            symbol=request.symbol.upper(),
            side=request.side,
            order_type=request.order_type,
            quantity=request.quantity,
            limit_price=request.limit_price,
            stop_price=request.stop_price,
            time_in_force=request.time_in_force,
            status=alpaca_order.status,
            submitted_at=datetime.now(timezone.utc),
            safety_check_passed=True,
            safety_check_details=safety_status.to_dict(),
        )
        db.add(broker_order)

        # Update daily stats
        await safety.increment_trade_count()

        await db.commit()
        await db.refresh(broker_order)

        return {
            "status": "submitted",
            "order": {
                "id": broker_order.id,
                "broker_order_id": alpaca_order.id,
                "client_order_id": client_order_id,
                "symbol": request.symbol.upper(),
                "side": request.side,
                "quantity": request.quantity,
                "order_status": alpaca_order.status,
            },
        }

    finally:
        await alpaca.close()


@router.delete("/orders/{order_id}")
async def cancel_order(
    order_id: str,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Cancel an order."""
    settings = SettingsManager(db)

    # Get Alpaca client
    alpaca = await get_alpaca_client(settings)
    if not alpaca:
        raise HTTPException(
            status_code=400,
            detail="Alpaca not configured",
        )

    try:
        # Cancel on Alpaca
        success = await alpaca.cancel_order(order_id)

        if not success:
            raise HTTPException(
                status_code=500,
                detail="Failed to cancel order",
            )

        # Update local record
        stmt = select(BrokerOrder).where(BrokerOrder.broker_order_id == order_id)
        result = await db.execute(stmt)
        broker_order = result.scalar_one_or_none()

        if broker_order:
            broker_order.status = "canceled"
            broker_order.canceled_at = datetime.now(timezone.utc)
            await db.commit()

        return {
            "status": "cancelled",
            "order_id": order_id,
        }

    finally:
        await alpaca.close()


@router.get("/positions")
async def get_positions(
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get current positions from broker."""
    settings = SettingsManager(db)

    alpaca = await get_alpaca_client(settings)
    if not alpaca:
        raise HTTPException(
            status_code=400,
            detail="Alpaca not configured",
        )

    try:
        positions = await alpaca.get_positions()

        return {
            "positions": [
                {
                    "symbol": p.symbol,
                    "qty": p.qty,
                    "side": p.side,
                    "avg_entry_price": p.avg_entry_price,
                    "current_price": p.current_price,
                    "market_value": p.market_value,
                    "cost_basis": p.cost_basis,
                    "unrealized_pl": p.unrealized_pl,
                    "unrealized_plpc": p.unrealized_plpc,
                    "change_today": p.change_today,
                }
                for p in positions
            ],
            "count": len(positions),
        }

    finally:
        await alpaca.close()


@router.get("/sessions")
async def get_trading_sessions(
    status: Optional[str] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get trading session history."""
    query = select(TradingSession).order_by(desc(TradingSession.started_at))

    if status:
        query = query.where(TradingSession.status == status)

    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    sessions = result.scalars().all()

    return {
        "sessions": [
            {
                "id": s.id,
                "session_id": s.session_id,
                "session_type": s.session_type,
                "status": s.status,
                "started_at": s.started_at.isoformat() if s.started_at else None,
                "ended_at": s.ended_at.isoformat() if s.ended_at else None,
                "signals_analyzed": s.signals_analyzed,
                "orders_submitted": s.orders_submitted,
                "orders_filled": s.orders_filled,
                "orders_rejected": s.orders_rejected,
                "total_value_traded": s.total_value_traded,
                "realized_pnl": s.realized_pnl,
                "error_message": s.error_message,
            }
            for s in sessions
        ],
        "limit": limit,
        "offset": offset,
    }


@router.get("/stats/daily")
async def get_daily_stats(
    days: int = Query(default=7, ge=1, le=90),
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get daily trading statistics."""
    result = await db.execute(
        select(DailyTradingStats)
        .order_by(desc(DailyTradingStats.date))
        .limit(days)
    )
    stats = result.scalars().all()

    return {
        "stats": [
            {
                "date": s.date.date().isoformat() if s.date else None,
                "total_trades": s.total_trades,
                "orders_submitted": s.orders_submitted,
                "orders_filled": s.orders_filled,
                "realized_pnl": s.realized_pnl,
                "unrealized_pnl": s.unrealized_pnl,
                "total_commissions": s.total_commissions,
                "ending_equity": s.ending_equity,
                "daily_return_pct": s.daily_return_pct,
                "kill_switch_triggered": s.kill_switch_triggered,
            }
            for s in stats
        ],
        "days": days,
    }


@router.post("/run")
async def trigger_trading_run(
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Manually trigger a trading run."""
    settings = SettingsManager(db)
    safety = SafetyControls(db, settings)

    # Check kill switch
    kill_switch = await settings.get(
        "kill_switch_active",
        category="trading",
        default=False,
    )
    if kill_switch:
        raise HTTPException(
            status_code=403,
            detail="Kill switch is active. Cannot trigger trading run.",
        )

    # Run safety check
    safety_status = await safety.check_all()
    if not safety_status.can_trade:
        failed = [c for c in safety_status.checks if not c.passed]
        raise HTTPException(
            status_code=403,
            detail=f"Safety check failed: {failed[0].message}" if failed else "Safety check failed",
        )

    # Trigger Celery task
    from backend.tasks.trading_tasks import trigger_manual_trading

    task = trigger_manual_trading.delay()

    return {
        "status": "triggered",
        "task_id": task.id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
