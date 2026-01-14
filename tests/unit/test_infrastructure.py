"""Tests for infrastructure components."""
import pytest
from datetime import datetime

from backend.database.models import (
    Setting,
    SettingHistory,
    AgentPrediction,
    MarketData,
    AggregatedInsight,
    PerformanceMetric,
    AgentWeight,
)
from backend.utils.schemas import (
    AgentOutput,
    AgentForecast,
    Outlook,
    Timeframe,
    RiskAssessment,
)


class TestDatabaseModels:
    """Tests for SQLAlchemy models."""

    def test_setting_model(self, sync_db):
        """Test Setting model."""
        setting = Setting(
            category="api_config",
            key="test_key",
            value="test_value",
            value_type="string",
            description="Test setting",
            is_sensitive=False,
        )
        sync_db.add(setting)
        sync_db.commit()

        assert setting.id is not None
        assert setting.get_typed_value() == "test_value"

    def test_setting_typed_value_integer(self, sync_db):
        """Test Setting integer type coercion."""
        setting = Setting(
            category="test",
            key="int_key",
            value="42",
            value_type="integer",
        )
        sync_db.add(setting)
        sync_db.commit()

        assert setting.get_typed_value() == 42

    def test_setting_typed_value_float(self, sync_db):
        """Test Setting float type coercion."""
        setting = Setting(
            category="test",
            key="float_key",
            value="3.14",
            value_type="float",
        )
        sync_db.add(setting)
        sync_db.commit()

        assert setting.get_typed_value() == 3.14

    def test_setting_typed_value_boolean(self, sync_db):
        """Test Setting boolean type coercion."""
        setting = Setting(
            category="test",
            key="bool_key",
            value="true",
            value_type="boolean",
        )
        sync_db.add(setting)
        sync_db.commit()

        assert setting.get_typed_value() is True

    def test_setting_typed_value_json(self, sync_db):
        """Test Setting JSON type coercion."""
        setting = Setting(
            category="test",
            key="json_key",
            value='{"key": "value"}',
            value_type="json",
        )
        sync_db.add(setting)
        sync_db.commit()

        assert setting.get_typed_value() == {"key": "value"}

    def test_setting_history_model(self, sync_db):
        """Test SettingHistory model."""
        history = SettingHistory(
            category="api_config",
            key="test_key",
            old_value="old",
            new_value="new",
            changed_by="test_user",
            change_type="update",
        )
        sync_db.add(history)
        sync_db.commit()

        assert history.id is not None
        assert history.change_type == "update"

    def test_agent_prediction_model(self, sync_db):
        """Test AgentPrediction model."""
        prediction = AgentPrediction(
            agent_id="macro_economics",
            outlook="bullish",
            confidence=0.75,
            timeframe="1month",
            reasoning="Strong economic indicators",
            key_factors=["GDP growth", "Low unemployment"],
            uncertainties=["Fed policy"],
            data_sources=["FRED", "Alpha Vantage"],
        )
        sync_db.add(prediction)
        sync_db.commit()

        assert prediction.id is not None
        assert prediction.agent_id == "macro_economics"

    def test_market_data_model(self, sync_db):
        """Test MarketData model."""
        market_data = MarketData(
            data_type="economic",
            indicator="GDP",
            data={"value": 2.8, "period": "Q4 2025"},
            source="FRED",
        )
        sync_db.add(market_data)
        sync_db.commit()

        assert market_data.id is not None
        assert market_data.is_expired() is False

    def test_aggregated_insight_model(self, sync_db):
        """Test AggregatedInsight model."""
        insight = AggregatedInsight(
            overall_outlook="bullish",
            confidence=0.72,
            agent_outputs={"macro": {"outlook": "bullish"}},
            conflicts=[],
            resolution_reasoning="All agents agree",
            final_recommendations=["Buy SPY"],
            vetoed=False,
        )
        sync_db.add(insight)
        sync_db.commit()

        assert insight.id is not None
        assert insight.vetoed is False

    def test_performance_metric_model(self, sync_db):
        """Test PerformanceMetric model."""
        metric = PerformanceMetric(
            agent_id="macro_economics",
            predicted_outlook="bullish",
            actual_outcome="bullish",
            accuracy_score=1.0,
            prediction_date=datetime.utcnow(),
            outcome_date=datetime.utcnow(),
        )
        sync_db.add(metric)
        sync_db.commit()

        assert metric.id is not None
        assert metric.accuracy_score == 1.0

    def test_agent_weight_model(self, sync_db):
        """Test AgentWeight model."""
        weight = AgentWeight(
            agent_id="macro_economics",
            weight=1.2,
            accuracy_30d=0.75,
            accuracy_90d=0.72,
            total_predictions=100,
            correct_predictions=75,
        )
        sync_db.add(weight)
        sync_db.commit()

        assert weight.id is not None
        assert weight.weight == 1.2


class TestSchemas:
    """Tests for Pydantic schemas."""

    def test_agent_forecast_schema(self):
        """Test AgentForecast schema."""
        forecast = AgentForecast(
            outlook=Outlook.BULLISH,
            confidence=0.75,
            timeframe=Timeframe.ONE_MONTH,
            specific_predictions={"sp500": "up"},
        )
        assert forecast.outlook == Outlook.BULLISH
        assert forecast.confidence == 0.75

    def test_agent_output_schema(self, sample_agent_output):
        """Test AgentOutput schema."""
        output = AgentOutput(**sample_agent_output)
        assert output.agent_id == "test_agent"
        assert output.forecast.outlook == Outlook.BULLISH
        assert len(output.key_factors) == 2

    def test_agent_output_serialization(self, sample_agent_output):
        """Test AgentOutput JSON serialization."""
        output = AgentOutput(**sample_agent_output)
        json_data = output.model_dump_json()
        assert "test_agent" in json_data
        assert "bullish" in json_data

    def test_risk_assessment_schema(self):
        """Test RiskAssessment schema."""
        assessment = RiskAssessment(
            approved=True,
            risk_score=0.3,
            portfolio_risk=0.25,
            recommendations=["Reduce tech exposure"],
        )
        assert assessment.approved is True
        assert assessment.veto_reason is None

    def test_risk_assessment_veto(self):
        """Test RiskAssessment veto."""
        assessment = RiskAssessment(
            approved=False,
            veto_reason="Position size exceeds limit",
            risk_score=0.8,
            portfolio_risk=0.75,
        )
        assert assessment.approved is False
        assert "exceeds limit" in assessment.veto_reason

    def test_outlook_enum(self):
        """Test Outlook enum values."""
        assert Outlook.BEARISH.value == "bearish"
        assert Outlook.NEUTRAL.value == "neutral"
        assert Outlook.BULLISH.value == "bullish"

    def test_timeframe_enum(self):
        """Test Timeframe enum values."""
        assert Timeframe.ONE_WEEK.value == "1week"
        assert Timeframe.ONE_MONTH.value == "1month"
        assert Timeframe.THREE_MONTHS.value == "3month"
        assert Timeframe.ONE_YEAR.value == "1year"

    def test_agent_forecast_confidence_bounds(self):
        """Test confidence bounds validation."""
        # Valid confidence
        forecast = AgentForecast(
            outlook=Outlook.NEUTRAL,
            confidence=0.5,
            timeframe=Timeframe.ONE_MONTH,
        )
        assert forecast.confidence == 0.5

        # Confidence at bounds
        forecast_zero = AgentForecast(
            outlook=Outlook.NEUTRAL,
            confidence=0.0,
            timeframe=Timeframe.ONE_MONTH,
        )
        assert forecast_zero.confidence == 0.0

        forecast_one = AgentForecast(
            outlook=Outlook.NEUTRAL,
            confidence=1.0,
            timeframe=Timeframe.ONE_MONTH,
        )
        assert forecast_one.confidence == 1.0
