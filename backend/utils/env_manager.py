"""
Environment file manager for API keys and sensitive configuration.

Handles reading and writing to .env file, keeping it in sync with database settings.
"""

import os
from pathlib import Path
from typing import Optional

import structlog

logger = structlog.get_logger()

# Path to .env file (project root)
ENV_FILE_PATH = Path(__file__).parent.parent.parent / ".env"

# Mapping of setting keys to environment variable names
SETTING_TO_ENV_MAP = {
    # LLM Provider API Keys
    "anthropic_api_key": "ANTHROPIC_API_KEY",
    "openai_api_key": "OPENAI_API_KEY",
    "google_api_key": "GOOGLE_API_KEY",
    # Data Provider API Keys
    "alpha_vantage_api_key": "ALPHA_VANTAGE_API_KEY",
    "news_api_key": "NEWS_API_KEY",
    "fred_api_key": "FRED_API_KEY",
    # Trading API Keys
    "alpaca_api_key": "ALPACA_API_KEY",
    "alpaca_api_secret": "ALPACA_API_SECRET",
}

# Reverse mapping
ENV_TO_SETTING_MAP = {v: k for k, v in SETTING_TO_ENV_MAP.items()}


def get_env_var_name(setting_key: str) -> Optional[str]:
    """Get the environment variable name for a setting key."""
    return SETTING_TO_ENV_MAP.get(setting_key)


def get_setting_key(env_var: str) -> Optional[str]:
    """Get the setting key for an environment variable name."""
    return ENV_TO_SETTING_MAP.get(env_var)


def read_env_file() -> dict[str, str]:
    """Read all values from the .env file."""
    env_values = {}

    if not ENV_FILE_PATH.exists():
        return env_values

    try:
        with open(ENV_FILE_PATH, "r") as f:
            for line in f:
                line = line.strip()
                # Skip comments and empty lines
                if not line or line.startswith("#"):
                    continue

                # Parse KEY=VALUE
                if "=" in line:
                    key, _, value = line.partition("=")
                    key = key.strip()
                    value = value.strip()

                    # Remove quotes if present
                    if (value.startswith('"') and value.endswith('"')) or \
                       (value.startswith("'") and value.endswith("'")):
                        value = value[1:-1]

                    env_values[key] = value
    except Exception as e:
        logger.error("Failed to read .env file", error=str(e))

    return env_values


def write_env_file(env_values: dict[str, str]) -> bool:
    """Write all values to the .env file."""
    try:
        # Read existing file to preserve comments and order
        lines = []
        existing_keys = set()

        if ENV_FILE_PATH.exists():
            with open(ENV_FILE_PATH, "r") as f:
                for line in f:
                    original_line = line
                    line = line.strip()

                    # Preserve comments and empty lines
                    if not line or line.startswith("#"):
                        lines.append(original_line.rstrip("\n"))
                        continue

                    # Update existing values
                    if "=" in line:
                        key, _, _ = line.partition("=")
                        key = key.strip()

                        if key in env_values:
                            value = env_values[key]
                            # Quote values with spaces or special chars
                            if " " in value or "'" in value or '"' in value:
                                value = f'"{value}"'
                            lines.append(f"{key}={value}")
                            existing_keys.add(key)
                        else:
                            lines.append(original_line.rstrip("\n"))

        # Add new keys that weren't in the file
        for key, value in env_values.items():
            if key not in existing_keys:
                if " " in value or "'" in value or '"' in value:
                    value = f'"{value}"'
                lines.append(f"{key}={value}")

        # Write back to file
        with open(ENV_FILE_PATH, "w") as f:
            f.write("\n".join(lines))
            f.write("\n")

        logger.info("Updated .env file", path=str(ENV_FILE_PATH))
        return True

    except Exception as e:
        logger.error("Failed to write .env file", error=str(e))
        return False


def get_env_value(setting_key: str) -> Optional[str]:
    """
    Get a value from environment variable or .env file.

    Priority:
    1. Environment variable (os.environ)
    2. .env file
    """
    env_var = get_env_var_name(setting_key)
    if not env_var:
        return None

    # Check environment variable first
    value = os.environ.get(env_var)
    if value:
        return value

    # Fall back to .env file
    env_values = read_env_file()
    return env_values.get(env_var)


def set_env_value(setting_key: str, value: str) -> bool:
    """
    Set a value in the .env file.

    Also updates os.environ for immediate use.
    """
    env_var = get_env_var_name(setting_key)
    if not env_var:
        logger.warning("No env var mapping for setting", setting_key=setting_key)
        return False

    # Read current values
    env_values = read_env_file()

    # Update or add the value
    if value:
        env_values[env_var] = value
        os.environ[env_var] = value
    else:
        # Remove empty values
        env_values.pop(env_var, None)
        os.environ.pop(env_var, None)

    # Write back
    return write_env_file(env_values)


def sync_settings_to_env(settings: dict[str, str]) -> int:
    """
    Sync multiple settings to the .env file.

    Args:
        settings: Dict of setting_key -> value

    Returns:
        Number of values updated
    """
    env_values = read_env_file()
    updated = 0

    for setting_key, value in settings.items():
        env_var = get_env_var_name(setting_key)
        if env_var:
            if value:
                env_values[env_var] = value
                os.environ[env_var] = value
            else:
                env_values.pop(env_var, None)
                os.environ.pop(env_var, None)
            updated += 1

    if updated > 0:
        write_env_file(env_values)

    return updated


def load_env_to_settings() -> dict[str, str]:
    """
    Load all API keys from .env file as settings dict.

    Returns:
        Dict of setting_key -> value
    """
    env_values = read_env_file()
    settings = {}

    for env_var, value in env_values.items():
        setting_key = get_setting_key(env_var)
        if setting_key:
            settings[setting_key] = value

    return settings


def ensure_env_file_exists() -> None:
    """Create .env file with template if it doesn't exist."""
    if ENV_FILE_PATH.exists():
        return

    template = """# Equities AI Configuration
# API keys are stored here and synced with the database settings

# LLM Provider API Keys
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
GOOGLE_API_KEY=

# Data Provider API Keys
ALPHA_VANTAGE_API_KEY=
NEWS_API_KEY=
FRED_API_KEY=

# Trading API Keys (Alpaca)
ALPACA_API_KEY=
ALPACA_API_SECRET=
"""

    try:
        with open(ENV_FILE_PATH, "w") as f:
            f.write(template)
        logger.info("Created .env file template", path=str(ENV_FILE_PATH))
    except Exception as e:
        logger.error("Failed to create .env file", error=str(e))
