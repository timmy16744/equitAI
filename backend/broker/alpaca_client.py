"""Alpaca broker client for automated trading."""

from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Any, Optional

import aiohttp
import structlog

from pydantic import BaseModel, Field

logger = structlog.get_logger(__name__)


class AlpacaEnvironment(str, Enum):
    """Alpaca trading environment."""

    PAPER = "paper"
    LIVE = "live"


class OrderSide(str, Enum):
    """Order side."""

    BUY = "buy"
    SELL = "sell"


class OrderType(str, Enum):
    """Order type."""

    MARKET = "market"
    LIMIT = "limit"
    STOP = "stop"
    STOP_LIMIT = "stop_limit"
    TRAILING_STOP = "trailing_stop"


class TimeInForce(str, Enum):
    """Time in force for orders."""

    DAY = "day"
    GTC = "gtc"
    IOC = "ioc"
    FOK = "fok"
    OPG = "opg"
    CLS = "cls"


class OrderStatus(str, Enum):
    """Order status from Alpaca."""

    NEW = "new"
    PARTIALLY_FILLED = "partially_filled"
    FILLED = "filled"
    DONE_FOR_DAY = "done_for_day"
    CANCELED = "canceled"
    EXPIRED = "expired"
    REPLACED = "replaced"
    PENDING_CANCEL = "pending_cancel"
    PENDING_REPLACE = "pending_replace"
    PENDING_NEW = "pending_new"
    ACCEPTED = "accepted"
    ACCEPTED_FOR_BIDDING = "accepted_for_bidding"
    STOPPED = "stopped"
    REJECTED = "rejected"
    SUSPENDED = "suspended"
    CALCULATED = "calculated"


class AlpacaAccount(BaseModel):
    """Alpaca account information."""

    account_number: str
    status: str
    currency: str = "USD"
    buying_power: float
    cash: float
    portfolio_value: float
    equity: float
    last_equity: float
    long_market_value: float
    short_market_value: float
    initial_margin: float
    maintenance_margin: float
    daytrade_count: int
    pattern_day_trader: bool
    trading_blocked: bool
    transfers_blocked: bool
    account_blocked: bool
    created_at: Optional[datetime] = None


class AlpacaPosition(BaseModel):
    """Alpaca position information."""

    asset_id: str
    symbol: str
    exchange: str
    asset_class: str
    avg_entry_price: float
    qty: float
    side: str
    market_value: float
    cost_basis: float
    unrealized_pl: float
    unrealized_plpc: float
    unrealized_intraday_pl: float
    unrealized_intraday_plpc: float
    current_price: float
    lastday_price: float
    change_today: float


class AlpacaOrder(BaseModel):
    """Alpaca order information."""

    id: str
    client_order_id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    filled_at: Optional[datetime] = None
    expired_at: Optional[datetime] = None
    canceled_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None
    replaced_at: Optional[datetime] = None
    replaced_by: Optional[str] = None
    replaces: Optional[str] = None
    asset_id: str
    symbol: str
    asset_class: str
    notional: Optional[float] = None
    qty: Optional[float] = None
    filled_qty: float = 0.0
    filled_avg_price: Optional[float] = None
    order_class: str = ""
    order_type: str
    type: str
    side: str
    time_in_force: str
    limit_price: Optional[float] = None
    stop_price: Optional[float] = None
    status: str
    extended_hours: bool = False
    legs: Optional[list] = None
    trail_percent: Optional[float] = None
    trail_price: Optional[float] = None
    hwm: Optional[float] = None


class OrderRequest(BaseModel):
    """Request to submit an order to Alpaca."""

    symbol: str
    qty: Optional[float] = None
    notional: Optional[float] = None
    side: OrderSide
    type: OrderType = OrderType.MARKET
    time_in_force: TimeInForce = TimeInForce.DAY
    limit_price: Optional[float] = None
    stop_price: Optional[float] = None
    trail_price: Optional[float] = None
    trail_percent: Optional[float] = None
    extended_hours: bool = False
    client_order_id: Optional[str] = None


class AlpacaClient:
    """
    Async client for Alpaca Trading API.

    Supports both paper and live trading environments.
    """

    PAPER_BASE_URL = "https://paper-api.alpaca.markets"
    LIVE_BASE_URL = "https://api.alpaca.markets"
    DATA_BASE_URL = "https://data.alpaca.markets"

    def __init__(
        self,
        api_key: str,
        api_secret: str,
        environment: AlpacaEnvironment = AlpacaEnvironment.PAPER,
    ) -> None:
        """
        Initialize the Alpaca client.

        Args:
            api_key: Alpaca API key
            api_secret: Alpaca API secret
            environment: Trading environment (paper or live)
        """
        self.api_key = api_key
        self.api_secret = api_secret
        self.environment = environment
        self._session: Optional[aiohttp.ClientSession] = None
        self._logger = logger.bind(
            broker="alpaca",
            environment=environment.value,
        )

        self.base_url = (
            self.PAPER_BASE_URL
            if environment == AlpacaEnvironment.PAPER
            else self.LIVE_BASE_URL
        )

    @property
    def headers(self) -> dict[str, str]:
        """Get authentication headers."""
        return {
            "APCA-API-KEY-ID": self.api_key,
            "APCA-API-SECRET-KEY": self.api_secret,
            "Content-Type": "application/json",
        }

    async def _get_session(self) -> aiohttp.ClientSession:
        """Get or create aiohttp session."""
        if self._session is None or self._session.closed:
            self._session = aiohttp.ClientSession(headers=self.headers)
        return self._session

    async def close(self) -> None:
        """Close the session."""
        if self._session and not self._session.closed:
            await self._session.close()
            self._session = None

    async def _request(
        self,
        method: str,
        endpoint: str,
        params: Optional[dict] = None,
        json_data: Optional[dict] = None,
        base_url: Optional[str] = None,
    ) -> Optional[dict | list]:
        """
        Make HTTP request to Alpaca API.

        Args:
            method: HTTP method (GET, POST, DELETE)
            endpoint: API endpoint
            params: Query parameters
            json_data: JSON body data
            base_url: Override base URL

        Returns:
            Response data or None on error
        """
        session = await self._get_session()
        url = f"{base_url or self.base_url}{endpoint}"

        try:
            async with session.request(
                method,
                url,
                params=params,
                json=json_data,
            ) as response:
                if response.status in (200, 201, 204):
                    if response.status == 204:
                        return {}
                    return await response.json()
                else:
                    error_text = await response.text()
                    self._logger.error(
                        "Alpaca API request failed",
                        url=url,
                        method=method,
                        status=response.status,
                        error=error_text,
                    )
                    return None
        except aiohttp.ClientError as e:
            self._logger.error(
                "Alpaca API connection error",
                url=url,
                method=method,
                error=str(e),
            )
            return None
        except Exception as e:
            self._logger.error(
                "Alpaca API unexpected error",
                url=url,
                method=method,
                error=str(e),
            )
            return None

    async def get_account(self) -> Optional[AlpacaAccount]:
        """
        Get account information.

        Returns:
            Account information or None on error
        """
        data = await self._request("GET", "/v2/account")
        if data:
            self._logger.info(
                "Retrieved account info",
                account_number=data.get("account_number"),
                portfolio_value=data.get("portfolio_value"),
            )
            return AlpacaAccount(
                account_number=data["account_number"],
                status=data["status"],
                currency=data.get("currency", "USD"),
                buying_power=float(data["buying_power"]),
                cash=float(data["cash"]),
                portfolio_value=float(data["portfolio_value"]),
                equity=float(data["equity"]),
                last_equity=float(data["last_equity"]),
                long_market_value=float(data["long_market_value"]),
                short_market_value=float(data["short_market_value"]),
                initial_margin=float(data["initial_margin"]),
                maintenance_margin=float(data["maintenance_margin"]),
                daytrade_count=int(data["daytrade_count"]),
                pattern_day_trader=data["pattern_day_trader"],
                trading_blocked=data["trading_blocked"],
                transfers_blocked=data["transfers_blocked"],
                account_blocked=data["account_blocked"],
                created_at=datetime.fromisoformat(
                    data["created_at"].replace("Z", "+00:00")
                )
                if data.get("created_at")
                else None,
            )
        return None

    async def get_positions(self) -> list[AlpacaPosition]:
        """
        Get all open positions.

        Returns:
            List of positions
        """
        data = await self._request("GET", "/v2/positions")
        if data:
            positions = []
            for pos in data:
                positions.append(
                    AlpacaPosition(
                        asset_id=pos["asset_id"],
                        symbol=pos["symbol"],
                        exchange=pos["exchange"],
                        asset_class=pos["asset_class"],
                        avg_entry_price=float(pos["avg_entry_price"]),
                        qty=float(pos["qty"]),
                        side=pos["side"],
                        market_value=float(pos["market_value"]),
                        cost_basis=float(pos["cost_basis"]),
                        unrealized_pl=float(pos["unrealized_pl"]),
                        unrealized_plpc=float(pos["unrealized_plpc"]),
                        unrealized_intraday_pl=float(pos["unrealized_intraday_pl"]),
                        unrealized_intraday_plpc=float(pos["unrealized_intraday_plpc"]),
                        current_price=float(pos["current_price"]),
                        lastday_price=float(pos["lastday_price"]),
                        change_today=float(pos["change_today"]),
                    )
                )
            self._logger.info(
                "Retrieved positions",
                count=len(positions),
            )
            return positions
        return []

    async def get_position(self, symbol: str) -> Optional[AlpacaPosition]:
        """
        Get position for a specific symbol.

        Args:
            symbol: Stock symbol

        Returns:
            Position or None if not found
        """
        data = await self._request("GET", f"/v2/positions/{symbol}")
        if data:
            return AlpacaPosition(
                asset_id=data["asset_id"],
                symbol=data["symbol"],
                exchange=data["exchange"],
                asset_class=data["asset_class"],
                avg_entry_price=float(data["avg_entry_price"]),
                qty=float(data["qty"]),
                side=data["side"],
                market_value=float(data["market_value"]),
                cost_basis=float(data["cost_basis"]),
                unrealized_pl=float(data["unrealized_pl"]),
                unrealized_plpc=float(data["unrealized_plpc"]),
                unrealized_intraday_pl=float(data["unrealized_intraday_pl"]),
                unrealized_intraday_plpc=float(data["unrealized_intraday_plpc"]),
                current_price=float(data["current_price"]),
                lastday_price=float(data["lastday_price"]),
                change_today=float(data["change_today"]),
            )
        return None

    async def close_position(self, symbol: str) -> Optional[AlpacaOrder]:
        """
        Close all shares of a position.

        Args:
            symbol: Stock symbol

        Returns:
            Order for closing position or None on error
        """
        data = await self._request("DELETE", f"/v2/positions/{symbol}")
        if data:
            self._logger.info(
                "Closed position",
                symbol=symbol,
                order_id=data.get("id"),
            )
            return self._parse_order(data)
        return None

    async def close_all_positions(self) -> list[AlpacaOrder]:
        """
        Close all open positions.

        Returns:
            List of orders for closing positions
        """
        data = await self._request("DELETE", "/v2/positions")
        orders = []
        if data:
            for item in data:
                if "body" in item:
                    orders.append(self._parse_order(item["body"]))
            self._logger.info(
                "Closed all positions",
                order_count=len(orders),
            )
        return orders

    async def get_orders(
        self,
        status: Optional[str] = None,
        limit: int = 100,
        after: Optional[datetime] = None,
        until: Optional[datetime] = None,
        direction: str = "desc",
        symbols: Optional[list[str]] = None,
    ) -> list[AlpacaOrder]:
        """
        Get orders with optional filtering.

        Args:
            status: Filter by status (open, closed, all)
            limit: Maximum number of orders
            after: Filter orders after this time
            until: Filter orders until this time
            direction: Sort direction (asc or desc)
            symbols: Filter by symbols

        Returns:
            List of orders
        """
        params: dict[str, Any] = {
            "limit": limit,
            "direction": direction,
        }
        if status:
            params["status"] = status
        if after:
            params["after"] = after.isoformat()
        if until:
            params["until"] = until.isoformat()
        if symbols:
            params["symbols"] = ",".join(symbols)

        data = await self._request("GET", "/v2/orders", params=params)
        if data:
            orders = [self._parse_order(order) for order in data]
            self._logger.info(
                "Retrieved orders",
                count=len(orders),
                status=status,
            )
            return orders
        return []

    async def get_order(self, order_id: str) -> Optional[AlpacaOrder]:
        """
        Get a specific order by ID.

        Args:
            order_id: Alpaca order ID

        Returns:
            Order or None if not found
        """
        data = await self._request("GET", f"/v2/orders/{order_id}")
        if data:
            return self._parse_order(data)
        return None

    async def get_order_by_client_id(self, client_order_id: str) -> Optional[AlpacaOrder]:
        """
        Get order by client order ID.

        Args:
            client_order_id: Client-provided order ID

        Returns:
            Order or None if not found
        """
        data = await self._request(
            "GET",
            "/v2/orders:by_client_order_id",
            params={"client_order_id": client_order_id},
        )
        if data:
            return self._parse_order(data)
        return None

    async def submit_order(self, request: OrderRequest) -> Optional[AlpacaOrder]:
        """
        Submit a new order.

        Args:
            request: Order request details

        Returns:
            Submitted order or None on error
        """
        order_data: dict[str, Any] = {
            "symbol": request.symbol,
            "side": request.side.value,
            "type": request.type.value,
            "time_in_force": request.time_in_force.value,
        }

        if request.qty is not None:
            order_data["qty"] = str(request.qty)
        elif request.notional is not None:
            order_data["notional"] = str(request.notional)

        if request.limit_price is not None:
            order_data["limit_price"] = str(request.limit_price)
        if request.stop_price is not None:
            order_data["stop_price"] = str(request.stop_price)
        if request.trail_price is not None:
            order_data["trail_price"] = str(request.trail_price)
        if request.trail_percent is not None:
            order_data["trail_percent"] = str(request.trail_percent)
        if request.extended_hours:
            order_data["extended_hours"] = True
        if request.client_order_id:
            order_data["client_order_id"] = request.client_order_id

        self._logger.info(
            "Submitting order",
            symbol=request.symbol,
            side=request.side.value,
            type=request.type.value,
            qty=request.qty,
            notional=request.notional,
        )

        data = await self._request("POST", "/v2/orders", json_data=order_data)
        if data:
            order = self._parse_order(data)
            self._logger.info(
                "Order submitted",
                order_id=order.id,
                symbol=order.symbol,
                status=order.status,
            )
            return order
        return None

    async def cancel_order(self, order_id: str) -> bool:
        """
        Cancel an order.

        Args:
            order_id: Alpaca order ID

        Returns:
            True if cancelled successfully
        """
        result = await self._request("DELETE", f"/v2/orders/{order_id}")
        if result is not None:
            self._logger.info(
                "Order cancelled",
                order_id=order_id,
            )
            return True
        return False

    async def cancel_all_orders(self) -> int:
        """
        Cancel all open orders.

        Returns:
            Number of orders cancelled
        """
        data = await self._request("DELETE", "/v2/orders")
        if data:
            count = len(data)
            self._logger.info(
                "Cancelled all orders",
                count=count,
            )
            return count
        return 0

    async def get_clock(self) -> Optional[dict]:
        """
        Get market clock information.

        Returns:
            Clock info with is_open, next_open, next_close
        """
        data = await self._request("GET", "/v2/clock")
        if data:
            return {
                "is_open": data["is_open"],
                "timestamp": datetime.fromisoformat(
                    data["timestamp"].replace("Z", "+00:00")
                ),
                "next_open": datetime.fromisoformat(
                    data["next_open"].replace("Z", "+00:00")
                ),
                "next_close": datetime.fromisoformat(
                    data["next_close"].replace("Z", "+00:00")
                ),
            }
        return None

    async def is_market_open(self) -> bool:
        """
        Check if the market is currently open.

        Returns:
            True if market is open
        """
        clock = await self.get_clock()
        return clock["is_open"] if clock else False

    async def get_asset(self, symbol: str) -> Optional[dict]:
        """
        Get asset information for a symbol.

        Args:
            symbol: Stock symbol

        Returns:
            Asset info or None if not found
        """
        data = await self._request("GET", f"/v2/assets/{symbol}")
        return data

    async def is_tradable(self, symbol: str) -> bool:
        """
        Check if a symbol is tradable.

        Args:
            symbol: Stock symbol

        Returns:
            True if tradable
        """
        asset = await self.get_asset(symbol)
        return asset.get("tradable", False) if asset else False

    def _parse_order(self, data: dict) -> AlpacaOrder:
        """Parse order data into AlpacaOrder model."""
        return AlpacaOrder(
            id=data["id"],
            client_order_id=data["client_order_id"],
            created_at=datetime.fromisoformat(
                data["created_at"].replace("Z", "+00:00")
            ),
            updated_at=datetime.fromisoformat(
                data["updated_at"].replace("Z", "+00:00")
            )
            if data.get("updated_at")
            else None,
            submitted_at=datetime.fromisoformat(
                data["submitted_at"].replace("Z", "+00:00")
            )
            if data.get("submitted_at")
            else None,
            filled_at=datetime.fromisoformat(data["filled_at"].replace("Z", "+00:00"))
            if data.get("filled_at")
            else None,
            expired_at=datetime.fromisoformat(
                data["expired_at"].replace("Z", "+00:00")
            )
            if data.get("expired_at")
            else None,
            canceled_at=datetime.fromisoformat(
                data["canceled_at"].replace("Z", "+00:00")
            )
            if data.get("canceled_at")
            else None,
            failed_at=datetime.fromisoformat(data["failed_at"].replace("Z", "+00:00"))
            if data.get("failed_at")
            else None,
            replaced_at=datetime.fromisoformat(
                data["replaced_at"].replace("Z", "+00:00")
            )
            if data.get("replaced_at")
            else None,
            replaced_by=data.get("replaced_by"),
            replaces=data.get("replaces"),
            asset_id=data["asset_id"],
            symbol=data["symbol"],
            asset_class=data.get("asset_class", "us_equity"),
            notional=float(data["notional"]) if data.get("notional") else None,
            qty=float(data["qty"]) if data.get("qty") else None,
            filled_qty=float(data.get("filled_qty", 0)),
            filled_avg_price=float(data["filled_avg_price"])
            if data.get("filled_avg_price")
            else None,
            order_class=data.get("order_class", ""),
            order_type=data["order_type"],
            type=data["type"],
            side=data["side"],
            time_in_force=data["time_in_force"],
            limit_price=float(data["limit_price"]) if data.get("limit_price") else None,
            stop_price=float(data["stop_price"]) if data.get("stop_price") else None,
            status=data["status"],
            extended_hours=data.get("extended_hours", False),
            legs=data.get("legs"),
            trail_percent=float(data["trail_percent"])
            if data.get("trail_percent")
            else None,
            trail_price=float(data["trail_price"]) if data.get("trail_price") else None,
            hwm=float(data["hwm"]) if data.get("hwm") else None,
        )

    async def execute_trade(
        self,
        symbol: str,
        side: OrderSide,
        quantity: int,
        order_type: OrderType = OrderType.MARKET,
        limit_price: Optional[float] = None,
        stop_price: Optional[float] = None,
        time_in_force: TimeInForce = TimeInForce.DAY,
        client_order_id: Optional[str] = None,
    ) -> Optional[AlpacaOrder]:
        """
        Convenience method to execute a trade.

        Args:
            symbol: Stock symbol
            side: Buy or sell
            quantity: Number of shares
            order_type: Type of order
            limit_price: Limit price for limit orders
            stop_price: Stop price for stop orders
            time_in_force: Time in force
            client_order_id: Optional client order ID

        Returns:
            Submitted order or None on error
        """
        request = OrderRequest(
            symbol=symbol,
            qty=float(quantity),
            side=side,
            type=order_type,
            time_in_force=time_in_force,
            limit_price=limit_price,
            stop_price=stop_price,
            client_order_id=client_order_id,
        )
        return await self.submit_order(request)
