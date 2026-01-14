"""Tests for settings management."""
import pytest
from backend.settings.validator import SettingsValidator, ValidationResult
from backend.settings.defaults import DEFAULT_SETTINGS, get_default_value


class TestSettingsValidator:
    """Tests for SettingsValidator."""

    def test_validate_string(self):
        """Test string validation."""
        result = SettingsValidator.validate("hello", "string", None)
        assert result.valid is True
        assert result.coerced_value == "hello"

    def test_validate_integer(self):
        """Test integer validation."""
        result = SettingsValidator.validate("42", "integer", None)
        assert result.valid is True
        assert result.coerced_value == 42

    def test_validate_integer_invalid(self):
        """Test invalid integer validation."""
        result = SettingsValidator.validate("not_a_number", "integer", None)
        assert result.valid is False
        assert "not a valid integer" in result.error

    def test_validate_float(self):
        """Test float validation."""
        result = SettingsValidator.validate("3.14", "float", None)
        assert result.valid is True
        assert result.coerced_value == 3.14

    def test_validate_boolean_true(self):
        """Test boolean true values."""
        for value in ["true", "True", "1", "yes", "on"]:
            result = SettingsValidator.validate(value, "boolean", None)
            assert result.valid is True
            assert result.coerced_value is True

    def test_validate_boolean_false(self):
        """Test boolean false values."""
        for value in ["false", "False", "0", "no", "off"]:
            result = SettingsValidator.validate(value, "boolean", None)
            assert result.valid is True
            assert result.coerced_value is False

    def test_validate_json(self):
        """Test JSON validation."""
        result = SettingsValidator.validate('{"key": "value"}', "json", None)
        assert result.valid is True
        assert result.coerced_value == {"key": "value"}

    def test_validate_json_invalid(self):
        """Test invalid JSON validation."""
        result = SettingsValidator.validate("not json", "json", None)
        assert result.valid is False
        assert "not valid JSON" in result.error

    def test_validate_min_rule(self):
        """Test minimum value rule."""
        rules = {"min": 10}
        result = SettingsValidator.validate("5", "integer", rules)
        assert result.valid is False
        assert "at least 10" in result.error

    def test_validate_max_rule(self):
        """Test maximum value rule."""
        rules = {"max": 100}
        result = SettingsValidator.validate("150", "integer", rules)
        assert result.valid is False
        assert "at most 100" in result.error

    def test_validate_enum_rule(self):
        """Test enum rule."""
        rules = {"enum": ["dark", "light", "auto"]}
        result = SettingsValidator.validate("dark", "string", rules)
        assert result.valid is True

        result = SettingsValidator.validate("invalid", "string", rules)
        assert result.valid is False
        assert "must be one of" in result.error

    def test_validate_pattern_rule(self):
        """Test pattern rule."""
        rules = {"pattern": "^sk-ant-.*$"}
        result = SettingsValidator.validate("sk-ant-abc123", "string", rules)
        assert result.valid is True

        result = SettingsValidator.validate("invalid-key", "string", rules)
        assert result.valid is False

    def test_validate_required_rule(self):
        """Test required rule."""
        rules = {"required": True}
        result = SettingsValidator.validate("", "string", rules)
        assert result.valid is False
        assert "required" in result.error

    def test_validate_empty_not_required(self):
        """Test empty value when not required."""
        result = SettingsValidator.validate("", "string", None)
        assert result.valid is True
        assert result.coerced_value is None

    def test_validate_category(self):
        """Test category validation."""
        assert SettingsValidator.validate_category("api_config") is True
        assert SettingsValidator.validate_category("agent_config") is True
        assert SettingsValidator.validate_category("invalid_category") is False

    def test_validate_value_type(self):
        """Test value type validation."""
        assert SettingsValidator.validate_value_type("string") is True
        assert SettingsValidator.validate_value_type("integer") is True
        assert SettingsValidator.validate_value_type("invalid_type") is False


class TestDefaultSettings:
    """Tests for default settings."""

    def test_default_settings_structure(self):
        """Test default settings have correct structure."""
        assert "api_config" in DEFAULT_SETTINGS
        assert "agent_config" in DEFAULT_SETTINGS
        assert "risk_management" in DEFAULT_SETTINGS
        assert "scheduling" in DEFAULT_SETTINGS
        assert "performance" in DEFAULT_SETTINGS
        assert "ui_preferences" in DEFAULT_SETTINGS
        assert "system" in DEFAULT_SETTINGS

    def test_api_config_defaults(self):
        """Test API config defaults."""
        api_config = DEFAULT_SETTINGS["api_config"]
        assert "anthropic_api_key" in api_config
        assert api_config["anthropic_api_key"]["is_sensitive"] is True
        assert "anthropic_rpm" in api_config
        assert api_config["anthropic_rpm"]["value_type"] == "integer"

    def test_risk_management_defaults(self):
        """Test risk management defaults."""
        risk = DEFAULT_SETTINGS["risk_management"]
        assert "max_position_size" in risk
        assert risk["max_position_size"]["value"] == "5.0"
        assert risk["max_drawdown"]["value"] == "15.0"
        assert risk["correlation_limit"]["value"] == "0.7"

    def test_get_default_value(self):
        """Test get_default_value function."""
        assert get_default_value("api_config", "anthropic_rpm") == "50"
        assert get_default_value("risk_management", "max_position_size") == "5.0"
        assert get_default_value("invalid", "invalid", "default") == "default"

    def test_all_defaults_have_required_fields(self):
        """Test all defaults have required fields."""
        for category, settings in DEFAULT_SETTINGS.items():
            for key, config in settings.items():
                assert "value" in config, f"{category}.{key} missing 'value'"
                assert "value_type" in config, f"{category}.{key} missing 'value_type'"
                assert "description" in config, f"{category}.{key} missing 'description'"
