#!/bin/bash
# Setup script for Alpaca trading integration
# Performs checks and fixes for database migrations

set -e

PROJECT_DIR="/home/timh/projects/equities-ai"
BACKEND_DIR="$PROJECT_DIR/backend"
VENV_DIR="$PROJECT_DIR/venv"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "========================================"
echo "Alpaca Trading Integration Setup"
echo "========================================"
echo

# Function to print status
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}[OK]${NC} $2"
    else
        echo -e "${RED}[FAIL]${NC} $2"
    fi
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_info() {
    echo -e "[INFO] $1"
}

# 1. Check virtual environment
echo "1. Checking virtual environment..."
if [ -d "$VENV_DIR" ]; then
    print_status 0 "Virtual environment exists at $VENV_DIR"
else
    print_status 1 "Virtual environment not found"
    echo "   Creating virtual environment..."
    python3 -m venv "$VENV_DIR"
    print_status $? "Created virtual environment"
fi

# Activate venv
source "$VENV_DIR/bin/activate"
print_status 0 "Activated virtual environment"

# 2. Check/install dependencies
echo
echo "2. Checking dependencies..."
pip install --quiet --upgrade pip

# Check if alembic is installed
if python -c "import alembic" 2>/dev/null; then
    print_status 0 "alembic is installed"
else
    print_warn "alembic not installed, installing..."
    pip install alembic
    print_status $? "Installed alembic"
fi

# Check if asyncpg is installed
if python -c "import asyncpg" 2>/dev/null; then
    print_status 0 "asyncpg is installed"
else
    print_warn "asyncpg not installed, installing..."
    pip install asyncpg
    print_status $? "Installed asyncpg"
fi

# Check if psycopg2 is installed
if python -c "import psycopg2" 2>/dev/null; then
    print_status 0 "psycopg2 is installed"
else
    print_warn "psycopg2 not installed, installing..."
    pip install psycopg2-binary
    print_status $? "Installed psycopg2-binary"
fi

# 3. Check database connectivity
echo
echo "3. Checking database connectivity..."

# Try to get database URL from .env or use default
if [ -f "$PROJECT_DIR/.env" ]; then
    source "$PROJECT_DIR/.env" 2>/dev/null || true
fi

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-equities_ai}"
DB_USER="${DB_USER:-equities}"
DB_PASS="${DB_PASS:-equities_dev_password}"

# Check if postgres is running
if command -v pg_isready &> /dev/null; then
    if pg_isready -h "$DB_HOST" -p "$DB_PORT" &> /dev/null; then
        print_status 0 "PostgreSQL is running on $DB_HOST:$DB_PORT"
    else
        print_status 1 "PostgreSQL is not running on $DB_HOST:$DB_PORT"
        echo "   Checking if docker postgres is available..."

        if docker ps --format '{{.Names}}' | grep -q postgres; then
            print_status 0 "Found postgres in docker"
        else
            print_warn "Starting postgres with docker..."
            docker run -d --name equities-postgres \
                -e POSTGRES_USER=equities \
                -e POSTGRES_PASSWORD=equities \
                -e POSTGRES_DB=equities_ai \
                -p 5432:5432 \
                postgres:15 2>/dev/null || true
            sleep 3
        fi
    fi
else
    print_warn "pg_isready not found, skipping postgres check"
fi

# Test database connection with Python
echo
print_info "Testing database connection..."
python3 << 'PYEOF'
import sys
try:
    import psycopg2
    conn = psycopg2.connect(
        host="localhost",
        port=5432,
        dbname="equities_ai",
        user="equities",
        password="equities_dev_password",
        connect_timeout=5
    )
    conn.close()
    print("\033[0;32m[OK]\033[0m Database connection successful")
except psycopg2.OperationalError as e:
    print(f"\033[0;31m[FAIL]\033[0m Database connection failed: {e}")
    print("   You may need to start the database:")
    print("   cd /home/timh/projects/equities-ai && docker-compose up -d db")
    print("   Or check your PostgreSQL configuration")
    sys.exit(1)
except Exception as e:
    print(f"\033[0;31m[FAIL]\033[0m Unexpected error: {e}")
    sys.exit(1)
PYEOF

# 4. Check alembic configuration
echo
echo "4. Checking alembic configuration..."

if [ -f "$BACKEND_DIR/alembic.ini" ]; then
    print_status 0 "alembic.ini exists"
else
    print_status 1 "alembic.ini not found"
    exit 1
fi

if [ -d "$BACKEND_DIR/alembic" ]; then
    print_status 0 "alembic directory exists"
else
    print_status 1 "alembic directory not found"
    exit 1
fi

if [ -f "$BACKEND_DIR/alembic/env.py" ]; then
    print_status 0 "alembic/env.py exists"
else
    print_status 1 "alembic/env.py not found"
    exit 1
fi

# Check versions directory
if [ -d "$BACKEND_DIR/alembic/versions" ]; then
    VERSION_COUNT=$(ls -1 "$BACKEND_DIR/alembic/versions"/*.py 2>/dev/null | wc -l)
    print_status 0 "Found $VERSION_COUNT migration files"
else
    print_status 1 "alembic/versions directory not found"
    mkdir -p "$BACKEND_DIR/alembic/versions"
    print_status 0 "Created alembic/versions directory"
fi

# 5. Check env.py for async support
echo
echo "5. Checking alembic env.py configuration..."
if grep -q "asyncpg" "$BACKEND_DIR/alembic/env.py"; then
    print_status 0 "env.py configured for async"
else
    print_warn "env.py may need async configuration"
fi

# 6. Run migrations
echo
echo "6. Running database migrations..."
cd "$BACKEND_DIR"

# Show current revision
print_info "Current database revision:"
alembic current 2>&1 || echo "   (No current revision - database may be empty)"

echo
print_info "Running upgrade to head..."
if alembic upgrade head; then
    print_status 0 "Migrations completed successfully"
else
    print_status 1 "Migration failed"
    echo
    echo "Attempting to diagnose..."
    echo

    # Show migration history
    print_info "Migration history:"
    alembic history --verbose 2>&1 | head -20

    echo
    print_info "Checking for pending migrations:"
    alembic check 2>&1 || true

    exit 1
fi

# 7. Verify tables created
echo
echo "7. Verifying trading tables..."
python3 << 'PYEOF'
import psycopg2

tables_to_check = [
    'broker_orders',
    'trading_sessions',
    'daily_trading_stats',
    'trade_signals',
    'execution_orders'
]

conn = psycopg2.connect(
    host="localhost",
    port=5432,
    dbname="equities_ai",
    user="equities",
    password="equities_dev_password"
)
cur = conn.cursor()

for table in tables_to_check:
    cur.execute("""
        SELECT EXISTS (
            SELECT FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name = %s
        )
    """, (table,))
    exists = cur.fetchone()[0]
    status = "\033[0;32m[OK]\033[0m" if exists else "\033[0;31m[MISSING]\033[0m"
    print(f"{status} Table: {table}")

cur.close()
conn.close()
PYEOF

echo
echo "========================================"
echo "Setup complete!"
echo "========================================"
echo
echo "Next steps:"
echo "1. Configure Alpaca API keys in the settings"
echo "2. Start the Celery worker:"
echo "   cd $PROJECT_DIR && celery -A backend.tasks.celery_app worker --beat --loglevel=info"
echo "3. Start the API server:"
echo "   cd $PROJECT_DIR && uvicorn backend.api.main:app --reload"
echo
