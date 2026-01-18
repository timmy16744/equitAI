"""Settings API endpoints."""
from typing import Optional, Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db, User
from backend.settings import SettingsManager, SettingsValidator
from backend.api.websocket import broadcast_settings_change
from backend.api.auth_routes import get_current_active_user, require_admin
from backend.utils.llm_client import get_all_models, LLMProvider, AVAILABLE_MODELS
from backend.utils.env_manager import set_env_value, get_env_var_name, ensure_env_file_exists

router = APIRouter()

# Ensure .env file exists on module load
ensure_env_file_exists()


class SettingCreate(BaseModel):
    """Request model for creating a setting."""
    category: str
    key: str
    value: Any
    value_type: str = "string"
    description: Optional[str] = None
    is_sensitive: bool = False
    validation_rules: Optional[dict] = None


class SettingUpdate(BaseModel):
    """Request model for updating a setting."""
    value: Any
    value_type: Optional[str] = None
    description: Optional[str] = None
    is_sensitive: Optional[bool] = None
    validation_rules: Optional[dict] = None


class SettingsImport(BaseModel):
    """Request model for importing settings."""
    settings: dict
    skip_sensitive: bool = True


@router.get("")
async def get_all_settings(
    category: Optional[str] = Query(None, description="Filter by category"),
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get all settings, optionally filtered by category."""
    manager = SettingsManager(db)
    settings = await manager.get_all(category)
    return {"settings": settings}


@router.get("/categories")
async def get_categories(
    user: User = Depends(get_current_active_user),
) -> dict:
    """Get list of valid setting categories."""
    return {
        "categories": [
            {"id": "api_config", "name": "API Configuration", "description": "API keys and connection settings"},
            {"id": "agent_config", "name": "Agent Configuration", "description": "Enable/disable and configure agents"},
            {"id": "risk_management", "name": "Risk Management", "description": "Portfolio risk parameters"},
            {"id": "scheduling", "name": "Scheduling", "description": "Agent run schedules"},
            {"id": "performance", "name": "Performance & Cost", "description": "Token budgets and alerts"},
            {"id": "ui_preferences", "name": "UI Preferences", "description": "Dashboard appearance settings"},
            {"id": "system", "name": "System Configuration", "description": "Logging and system settings"},
            {"id": "trading", "name": "Trading", "description": "Automated trading and broker settings"},
        ]
    }


# LLM Provider endpoints - must be before /{category} to avoid route conflict
@router.get("/llm/providers")
async def get_llm_providers(
    user: User = Depends(get_current_active_user),
) -> dict:
    """Get list of available LLM providers."""
    providers = [
        {
            "id": "anthropic",
            "name": "Anthropic",
            "description": "Claude AI models - Opus, Sonnet, and Haiku",
            "api_key_setting": "anthropic_api_key",
        },
        {
            "id": "openai",
            "name": "OpenAI",
            "description": "GPT models - GPT-4.1, o3, o4-mini",
            "api_key_setting": "openai_api_key",
        },
        {
            "id": "google",
            "name": "Google",
            "description": "Gemini models - 2.5 Pro, 2.5 Flash, 2.0 Flash",
            "api_key_setting": "google_api_key",
        },
    ]
    return {"providers": providers}


@router.get("/llm/models")
async def get_llm_models(
    provider: Optional[str] = Query(None, description="Filter by provider"),
    user: User = Depends(get_current_active_user),
) -> dict:
    """Get available LLM models, optionally filtered by provider."""
    all_models = get_all_models()

    if provider:
        if provider not in all_models:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid provider: {provider}. Valid providers: {list(all_models.keys())}"
            )
        return {"provider": provider, "models": all_models[provider]}

    return {"models": all_models}


@router.get("/llm/models/{provider}")
async def get_provider_models(
    provider: str,
    user: User = Depends(get_current_active_user),
) -> dict:
    """Get all models for a specific provider."""
    all_models = get_all_models()

    if provider not in all_models:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid provider: {provider}. Valid providers: {list(all_models.keys())}"
        )

    return {"provider": provider, "models": all_models[provider]}


@router.get("/{category}")
async def get_category_settings(
    category: str,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get all settings in a category."""
    if not SettingsValidator.validate_category(category):
        raise HTTPException(status_code=400, detail=f"Invalid category: {category}")

    manager = SettingsManager(db)
    settings = await manager.get_all(category)
    return {"category": category, "settings": settings.get(category, {})}


@router.get("/{category}/{key}")
async def get_setting(
    category: str,
    key: str,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get a specific setting."""
    if not SettingsValidator.validate_category(category):
        raise HTTPException(status_code=400, detail=f"Invalid category: {category}")

    manager = SettingsManager(db)
    value = await manager.get(key, category)

    if value is None:
        raise HTTPException(
            status_code=404,
            detail=f"Setting not found: {category}/{key}"
        )

    # Get full setting details
    all_settings = await manager.get_all(category)
    setting_details = all_settings.get(category, {}).get(key, {})

    return {
        "category": category,
        "key": key,
        "value": value if not setting_details.get("is_sensitive") else "***REDACTED***",
        "value_type": setting_details.get("value_type", "string"),
        "description": setting_details.get("description"),
        "is_sensitive": setting_details.get("is_sensitive", False),
    }


@router.post("")
async def create_setting(
    setting: SettingCreate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Create a new setting."""
    if not SettingsValidator.validate_category(setting.category):
        raise HTTPException(status_code=400, detail=f"Invalid category: {setting.category}")

    if not SettingsValidator.validate_value_type(setting.value_type):
        raise HTTPException(status_code=400, detail=f"Invalid value_type: {setting.value_type}")

    manager = SettingsManager(db)

    try:
        result = await manager.set(
            category=setting.category,
            key=setting.key,
            value=setting.value,
            value_type=setting.value_type,
            description=setting.description,
            is_sensitive=setting.is_sensitive,
            validation_rules=setting.validation_rules,
            updated_by="api",
        )

        # Broadcast change via WebSocket
        await broadcast_settings_change(setting.category, setting.key, str(setting.value))

        return {
            "status": "created",
            "category": result.category,
            "key": result.key,
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{category}/{key}")
async def update_setting(
    category: str,
    key: str,
    update: SettingUpdate,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Update an existing setting."""
    if not SettingsValidator.validate_category(category):
        raise HTTPException(status_code=400, detail=f"Invalid category: {category}")

    manager = SettingsManager(db)

    # Get existing setting to preserve fields not being updated
    existing_settings = await manager.get_all(category)
    existing = existing_settings.get(category, {}).get(key)

    if not existing:
        raise HTTPException(
            status_code=404,
            detail=f"Setting not found: {category}/{key}"
        )

    try:
        result = await manager.set(
            category=category,
            key=key,
            value=update.value,
            value_type=update.value_type or existing.get("value_type", "string"),
            description=update.description or existing.get("description"),
            is_sensitive=update.is_sensitive if update.is_sensitive is not None else existing.get("is_sensitive", False),
            validation_rules=update.validation_rules,
            updated_by="api",
        )

        # Sync API keys to .env file
        if get_env_var_name(key):
            set_env_value(key, str(update.value) if update.value else "")

        # Broadcast change via WebSocket
        await broadcast_settings_change(category, key, str(update.value))

        return {
            "status": "updated",
            "category": result.category,
            "key": result.key,
            "synced_to_env": get_env_var_name(key) is not None,
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{category}/{key}")
async def delete_setting(
    category: str,
    key: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Delete a setting."""
    if not SettingsValidator.validate_category(category):
        raise HTTPException(status_code=400, detail=f"Invalid category: {category}")

    manager = SettingsManager(db)
    deleted = await manager.delete(category, key, deleted_by="api")

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail=f"Setting not found: {category}/{key}"
        )

    # Broadcast change via WebSocket
    await broadcast_settings_change(category, key, "DELETED")

    return {"status": "deleted", "category": category, "key": key}


@router.get("/history")
async def get_settings_history(
    category: Optional[str] = Query(None),
    key: Optional[str] = Query(None),
    limit: int = Query(default=100, ge=1, le=1000),
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get settings change history."""
    manager = SettingsManager(db)
    history = await manager.get_history(category, key, limit)
    return {"history": history}


@router.post("/import")
async def import_settings(
    data: SettingsImport,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Import settings from JSON."""
    manager = SettingsManager(db)
    count = await manager.import_settings(
        data.settings,
        imported_by="api",
        skip_sensitive=data.skip_sensitive,
    )
    return {"status": "imported", "count": count}


@router.get("/export")
async def export_settings(
    include_sensitive: bool = Query(default=False),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Export all settings as JSON."""
    manager = SettingsManager(db)
    settings = await manager.export_settings(include_sensitive)
    return {"settings": settings}


@router.post("/reset")
async def reset_settings(
    category: Optional[str] = Query(None, description="Category to reset (None = all)"),
    confirm: bool = Query(False, description="Must be true to confirm reset"),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Reset settings to defaults."""
    if not confirm:
        raise HTTPException(
            status_code=400,
            detail="Must set confirm=true to reset settings"
        )

    manager = SettingsManager(db)
    count = await manager.reset_to_defaults(category, reset_by="api")

    return {"status": "reset", "count": count, "category": category or "all"}
