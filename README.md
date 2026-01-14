# Equities AI Analysis Platform

A multi-agent AI system for equity market analysis using specialized agents orchestrated with LangGraph.

## Overview

This platform uses 8 specialized AI agents, each focusing on a different aspect of market analysis:

1. **Macro Economics Agent** - Analyzes GDP, inflation, unemployment, Fed policy
2. **Geopolitical Agent** - Processes global news, political events, trade relations
3. **Commodities Agent** - Tracks oil, metals, agricultural commodities
4. **Sentiment Agent** - Analyzes market sentiment from news and social media
5. **Fundamentals Agent** - Evaluates company financials and industry trends
6. **Technical Analysis Agent** - Pattern recognition and momentum indicators
7. **Risk Management Agent** - Portfolio risk with veto power
8. **Aggregation Engine** - Synthesizes all outputs into actionable insights

## Tech Stack

- **Backend**: FastAPI, LangGraph, PostgreSQL (pgvector), Redis, Celery
- **AI**: Claude Sonnet 4.5 via Anthropic API
- **Frontend**: React, TypeScript, Tailwind CSS, Recharts
- **Data**: Alpha Vantage, FRED, News API, Yahoo Finance

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Python 3.11+
- Node.js 18+

### 1. Clone and Setup

```bash
cd ~/projects/equities-ai
cp .env.example .env
# Edit .env with your settings
```

### 2. Start Infrastructure

```bash
docker-compose up -d db redis
```

### 3. Install Backend Dependencies

```bash
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows
pip install -r requirements.txt
```

### 4. Run the API

```bash
uvicorn backend.api.main:app --reload
```

The API will be available at http://localhost:8000

### 5. Configure API Keys

Open http://localhost:8000/docs and use the Settings endpoints to configure:
- `anthropic_api_key` - Required for AI analysis
- `alpha_vantage_api_key` - For market data
- `fred_api_key` - For economic data
- `news_api_key` - For news aggregation

Or use the Settings UI in the frontend once it's running.

## API Endpoints

### Analysis
- `POST /api/analyze` - Trigger full analysis
- `GET /api/agents/{agent_id}/latest` - Get latest agent output
- `GET /api/insights/latest` - Get aggregated insights
- `POST /api/agents/{agent_id}/run` - Run specific agent

### Settings
- `GET /api/settings` - Get all settings
- `GET /api/settings/{category}` - Get settings by category
- `PUT /api/settings/{category}/{key}` - Update a setting
- `POST /api/settings/reset?confirm=true` - Reset to defaults
- `GET /api/settings/export` - Export settings as JSON
- `POST /api/settings/import` - Import settings from JSON

### WebSocket
- `ws://localhost:8000/ws/updates` - Real-time agent updates
- `ws://localhost:8000/ws/settings` - Settings change notifications

## Configuration

All configuration is managed through the database-backed settings system:

| Category | Description |
|----------|-------------|
| `api_config` | API keys, rate limits, timeouts |
| `agent_config` | Enable/disable agents, model selection |
| `risk_management` | Position limits, drawdown tolerance |
| `scheduling` | Cron schedules for each agent |
| `performance` | Token budgets, cost alerts |
| `ui_preferences` | Theme, refresh intervals |
| `system` | Log level, environment settings |

## Project Structure

```
equities-ai/
├── backend/
│   ├── agents/           # Specialized analysis agents
│   ├── api/              # FastAPI routes
│   ├── database/         # SQLAlchemy models
│   ├── orchestration/    # LangGraph workflows
│   ├── settings/         # Settings management
│   └── utils/            # Shared utilities
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page views
│   │   └── hooks/        # Custom hooks
│   └── public/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── end_to_end/
├── docker-compose.yml
└── requirements.txt
```

## Development

### Running Tests

```bash
# Unit tests
pytest tests/unit/ -v

# With coverage
pytest --cov=backend tests/

# Integration tests (requires running services)
pytest tests/integration/ -v
```

### Code Quality

```bash
# Format code
black backend/

# Lint
ruff check backend/

# Type checking
mypy backend/
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                        │
├─────────────────────────────────────────────────────────────┤
│                    FastAPI + WebSocket                       │
├─────────────────────────────────────────────────────────────┤
│                  LangGraph Orchestrator                      │
├────────┬────────┬────────┬────────┬────────┬────────┬───────┤
│ Macro  │  Geo   │Commod. │Sentim. │Fundam. │ Tech   │ Risk  │
│ Agent  │ Agent  │ Agent  │ Agent  │ Agent  │ Agent  │ Agent │
├────────┴────────┴────────┴────────┴────────┴────────┴───────┤
│              Aggregation Engine + Risk Veto                  │
├─────────────────────────────────────────────────────────────┤
│  PostgreSQL (pgvector)  │  Redis Cache  │  External APIs    │
└─────────────────────────────────────────────────────────────┘
```

## License

MIT License - See LICENSE file for details.
