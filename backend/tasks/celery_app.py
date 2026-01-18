"""Celery application configuration for scheduled trading tasks."""

import os

from celery import Celery
from celery.schedules import crontab

# Redis connection URL
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

# Create Celery app
celery_app = Celery(
    "equities_ai",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=["backend.tasks.trading_tasks"],
)

# Celery configuration
celery_app.conf.update(
    # Task serialization
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    # Timezone
    timezone="America/New_York",
    enable_utc=True,
    # Task execution
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    # Results
    result_expires=3600,
    # Beat scheduler
    beat_scheduler="celery.beat:PersistentScheduler",
    beat_schedule_filename="celerybeat-schedule",
)

# Scheduled tasks (Celery Beat)
celery_app.conf.beat_schedule = {
    # Run automated trading at 9:30am and 3:30pm Eastern, Mon-Fri
    "run-automated-trading-morning": {
        "task": "backend.tasks.trading_tasks.run_automated_trading",
        "schedule": crontab(minute=30, hour=9, day_of_week="1-5"),
        "args": ("morning_session",),
    },
    "run-automated-trading-afternoon": {
        "task": "backend.tasks.trading_tasks.run_automated_trading",
        "schedule": crontab(minute=30, hour=15, day_of_week="1-5"),
        "args": ("afternoon_session",),
    },
    # Safety check every 5 minutes during market hours (9:30am - 4:00pm)
    "run-safety-check": {
        "task": "backend.tasks.trading_tasks.run_safety_check",
        "schedule": crontab(minute="*/5", hour="9-16", day_of_week="1-5"),
    },
    # Sync broker positions hourly during market hours
    "sync-broker-positions": {
        "task": "backend.tasks.trading_tasks.sync_broker_positions",
        "schedule": crontab(minute=0, hour="9-16", day_of_week="1-5"),
    },
    # Reset daily stats at midnight
    "reset-daily-stats": {
        "task": "backend.tasks.trading_tasks.reset_daily_stats",
        "schedule": crontab(minute=0, hour=0),
    },
}
