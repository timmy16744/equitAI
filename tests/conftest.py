"""Pytest configuration and fixtures."""
import asyncio
import os
from typing import AsyncGenerator, Generator

import pytest
import pytest_asyncio
from sqlalchemy import create_engine
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool

from backend.database.models import Base

# Use in-memory SQLite for tests
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"
SYNC_TEST_DATABASE_URL = "sqlite:///:memory:"


@pytest.fixture(scope="session")
def event_loop() -> Generator[asyncio.AbstractEventLoop, None, None]:
    """Create event loop for async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture
async def async_db() -> AsyncGenerator[AsyncSession, None]:
    """Create async database session for tests."""
    engine = create_async_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async_session = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with async_session() as session:
        yield session

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest.fixture
def sync_db() -> Generator[Session, None, None]:
    """Create sync database session for tests."""
    engine = create_engine(
        SYNC_TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture
def sample_agent_output() -> dict:
    """Sample agent output for testing."""
    return {
        "agent_id": "test_agent",
        "timestamp": "2026-01-15T10:00:00Z",
        "forecast": {
            "outlook": "bullish",
            "confidence": 0.75,
            "timeframe": "1month",
            "specific_predictions": {"sp500": "up"},
        },
        "reasoning": "Test reasoning",
        "key_factors": ["factor1", "factor2"],
        "uncertainties": ["uncertainty1"],
        "data_sources": ["source1"],
    }


@pytest.fixture
def sample_settings() -> dict:
    """Sample settings for testing."""
    return {
        "api_config": {
            "anthropic_rpm": {
                "value": "50",
                "value_type": "integer",
                "description": "Rate limit",
            }
        },
        "risk_management": {
            "max_position_size": {
                "value": "5.0",
                "value_type": "float",
                "description": "Max position size",
            }
        },
    }
