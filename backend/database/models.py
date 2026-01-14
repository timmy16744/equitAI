"""SQLAlchemy database models."""
from datetime import datetime
from typing import Optional, Any

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    Text,
    DateTime,
    ForeignKey,
    JSON,
    UniqueConstraint,
    Index,
)
from sqlalchemy.orm import DeclarativeBase, relationship
from sqlalchemy.sql import func


class Base(DeclarativeBase):
    """Base class for all models."""
    pass


class Setting(Base):
    """System settings stored in database."""
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True)
    category = Column(String(50), nullable=False)
    key = Column(String(100), nullable=False)
    value = Column(Text)
    value_type = Column(String(20), nullable=False, default="string")
    description = Column(Text)
    is_sensitive = Column(Boolean, default=False)
    validation_rules = Column(JSON)
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())
    updated_by = Column(String(100))

    __table_args__ = (
        UniqueConstraint("category", "key", name="uq_settings_category_key"),
        Index("idx_settings_category", "category"),
    )

    def get_typed_value(self) -> Any:
        """Return value converted to appropriate Python type."""
        if self.value is None:
            return None

        if self.value_type == "integer":
            return int(self.value)
        elif self.value_type == "float":
            return float(self.value)
        elif self.value_type == "boolean":
            return self.value.lower() in ("true", "1", "yes")
        elif self.value_type == "json":
            import json
            return json.loads(self.value)
        return self.value

    def __repr__(self) -> str:
        return f"<Setting {self.category}.{self.key}={self.value}>"


class SettingHistory(Base):
    """Audit trail for settings changes."""
    __tablename__ = "settings_history"

    id = Column(Integer, primary_key=True)
    setting_id = Column(Integer, ForeignKey("settings.id", ondelete="SET NULL"))
    category = Column(String(50), nullable=False)
    key = Column(String(100), nullable=False)
    old_value = Column(Text)
    new_value = Column(Text)
    changed_at = Column(DateTime(timezone=True), default=func.now())
    changed_by = Column(String(100))
    change_type = Column(String(20), nullable=False)  # 'create', 'update', 'delete'

    setting = relationship("Setting", backref="history")

    def __repr__(self) -> str:
        return f"<SettingHistory {self.category}.{self.key} {self.change_type}>"


class AgentPrediction(Base):
    """Predictions from individual agents."""
    __tablename__ = "agent_predictions"

    id = Column(Integer, primary_key=True)
    agent_id = Column(String(50), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True)
    outlook = Column(String(20))  # 'bearish', 'neutral', 'bullish'
    confidence = Column(Float)
    timeframe = Column(String(20))  # '1week', '1month', '3month', '1year'
    specific_predictions = Column(JSON)
    reasoning = Column(Text)
    key_factors = Column(JSON)
    uncertainties = Column(JSON)
    data_sources = Column(JSON)
    supporting_evidence = Column(JSON)
    # Note: embedding column handled separately for pgvector
    created_at = Column(DateTime(timezone=True), default=func.now())

    def __repr__(self) -> str:
        return f"<AgentPrediction {self.agent_id} {self.outlook} ({self.confidence:.2f})>"


class MarketData(Base):
    """Cached market data from various sources."""
    __tablename__ = "market_data"

    id = Column(Integer, primary_key=True)
    data_type = Column(String(50), nullable=False)  # 'stock', 'economic', 'commodity'
    symbol = Column(String(20))
    indicator = Column(String(100))
    data = Column(JSON, nullable=False)
    source = Column(String(50), nullable=False)
    fetched_at = Column(DateTime(timezone=True), default=func.now())
    expires_at = Column(DateTime(timezone=True))

    __table_args__ = (
        UniqueConstraint("data_type", "symbol", "indicator", "source",
                        name="uq_market_data_unique"),
        Index("idx_market_data_type_symbol", "data_type", "symbol"),
        Index("idx_market_data_expires", "expires_at"),
    )

    def is_expired(self) -> bool:
        """Check if cached data has expired."""
        if self.expires_at is None:
            return False
        return datetime.now(self.expires_at.tzinfo) > self.expires_at

    def __repr__(self) -> str:
        return f"<MarketData {self.data_type} {self.symbol or self.indicator}>"


class AggregatedInsight(Base):
    """Aggregated insights from all agents."""
    __tablename__ = "aggregated_insights"

    id = Column(Integer, primary_key=True)
    timestamp = Column(DateTime(timezone=True), default=func.now(), index=True)
    overall_outlook = Column(String(20))
    confidence = Column(Float)
    agent_outputs = Column(JSON)
    conflicts = Column(JSON)
    resolution_reasoning = Column(Text)
    final_recommendations = Column(JSON)
    risk_assessment = Column(JSON)
    vetoed = Column(Boolean, default=False)
    veto_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), default=func.now())

    def __repr__(self) -> str:
        status = "VETOED" if self.vetoed else self.overall_outlook
        return f"<AggregatedInsight {status} ({self.confidence:.2f})>"


class PerformanceMetric(Base):
    """Track prediction accuracy over time."""
    __tablename__ = "performance_metrics"

    id = Column(Integer, primary_key=True)
    agent_id = Column(String(50), nullable=False, index=True)
    prediction_id = Column(Integer, ForeignKey("agent_predictions.id"))
    predicted_outlook = Column(String(20))
    actual_outcome = Column(String(20))
    prediction_date = Column(DateTime(timezone=True))
    outcome_date = Column(DateTime(timezone=True))
    accuracy_score = Column(Float)
    details = Column(JSON)
    created_at = Column(DateTime(timezone=True), default=func.now())

    prediction = relationship("AgentPrediction", backref="metrics")

    def __repr__(self) -> str:
        return f"<PerformanceMetric {self.agent_id} {self.accuracy_score:.2f}>"


class AgentWeight(Base):
    """Dynamic weights for agents based on performance."""
    __tablename__ = "agent_weights"

    id = Column(Integer, primary_key=True)
    agent_id = Column(String(50), nullable=False, unique=True)
    weight = Column(Float, default=1.0)
    accuracy_30d = Column(Float)
    accuracy_90d = Column(Float)
    accuracy_all_time = Column(Float)
    total_predictions = Column(Integer, default=0)
    correct_predictions = Column(Integer, default=0)
    last_updated = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())

    def __repr__(self) -> str:
        return f"<AgentWeight {self.agent_id} w={self.weight:.2f}>"
