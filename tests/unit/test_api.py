"""Tests for API endpoints."""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch

from backend.api.main import app


@pytest.fixture
def client():
    """Create test client."""
    return TestClient(app)


class TestHealthEndpoints:
    """Tests for health check endpoints."""

    def test_health_check(self, client):
        """Test health check endpoint."""
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["service"] == "equities-ai"
        assert "version" in data

    def test_root_endpoint(self, client):
        """Test root endpoint."""
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert data["docs"] == "/docs"


class TestSettingsEndpoints:
    """Tests for settings API endpoints."""

    def test_get_categories(self, client):
        """Test getting settings categories."""
        response = client.get("/api/settings/categories")
        assert response.status_code == 200
        data = response.json()
        assert "categories" in data
        categories = [c["id"] for c in data["categories"]]
        assert "api_config" in categories
        assert "agent_config" in categories
        assert "risk_management" in categories

    def test_invalid_category(self, client):
        """Test invalid category returns 400."""
        response = client.get("/api/settings/invalid_category")
        assert response.status_code == 400
        assert "Invalid category" in response.json()["detail"]


class TestAnalysisEndpoints:
    """Tests for analysis API endpoints."""

    def test_trigger_analysis(self, client):
        """Test triggering analysis."""
        response = client.post("/api/analyze")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "analysis_triggered"
        assert "timestamp" in data

    def test_trigger_analysis_with_agents(self, client):
        """Test triggering analysis with specific agents."""
        response = client.post(
            "/api/analyze",
            params={"agents": ["macro", "technical"]}
        )
        assert response.status_code == 200

    def test_run_specific_agent(self, client):
        """Test running a specific agent."""
        response = client.post("/api/agents/macro_economics/run")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "agent_triggered"
        assert data["agent_id"] == "macro_economics"


class TestWebSocket:
    """Tests for WebSocket endpoints."""

    def test_websocket_updates_connection(self, client):
        """Test WebSocket connection for updates."""
        with client.websocket_connect("/ws/updates") as websocket:
            # Send subscribe message
            websocket.send_json({"type": "subscribe", "channel": "all"})
            data = websocket.receive_json()
            assert data["type"] == "subscribed"

    def test_websocket_ping_pong(self, client):
        """Test WebSocket ping/pong."""
        with client.websocket_connect("/ws/updates") as websocket:
            websocket.send_json({"type": "ping"})
            data = websocket.receive_json()
            assert data["type"] == "pong"

    def test_websocket_settings_connection(self, client):
        """Test WebSocket connection for settings."""
        with client.websocket_connect("/ws/settings") as websocket:
            websocket.send_json({"type": "ping"})
            data = websocket.receive_json()
            assert data["type"] == "pong"
