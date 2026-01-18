"""Add trading tables for broker integration.

Revision ID: 002_trading
Revises: 001_initial
Create Date: 2026-01-18

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '002_trading'
down_revision: Union[str, None] = '001_initial'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Trade signals table
    op.create_table(
        'trade_signals',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('signal_id', sa.String(50), nullable=False),
        sa.Column('symbol', sa.String(20), nullable=False),
        sa.Column('action', sa.String(20), nullable=False),
        sa.Column('strength', sa.String(20), nullable=True),
        sa.Column('confidence', sa.Float(), nullable=True),
        sa.Column('target_price', sa.Float(), nullable=True),
        sa.Column('stop_loss', sa.Float(), nullable=True),
        sa.Column('take_profit', sa.Float(), nullable=True),
        sa.Column('timeframe', sa.String(20), nullable=True),
        sa.Column('reasoning', sa.Text(), nullable=True),
        sa.Column('source_agent', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(20), server_default='pending'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('signal_id'),
    )
    op.create_index('idx_trade_signals_symbol', 'trade_signals', ['symbol'])
    op.create_index('idx_trade_signals_source_agent', 'trade_signals', ['source_agent'])
    op.create_index('idx_trade_signals_created', 'trade_signals', ['created_at'])
    op.create_index('idx_trade_signals_symbol_created', 'trade_signals', ['symbol', 'created_at'])

    # Execution orders table
    op.create_table(
        'execution_orders',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('order_id', sa.String(50), nullable=False),
        sa.Column('signal_id', sa.Integer(), nullable=True),
        sa.Column('symbol', sa.String(20), nullable=False),
        sa.Column('action', sa.String(20), nullable=False),
        sa.Column('quantity', sa.Integer(), nullable=False),
        sa.Column('order_type', sa.String(20), server_default='market'),
        sa.Column('limit_price', sa.Float(), nullable=True),
        sa.Column('stop_price', sa.Float(), nullable=True),
        sa.Column('time_in_force', sa.String(20), server_default='day'),
        sa.Column('kelly_fraction', sa.Float(), nullable=True),
        sa.Column('recommended_fraction', sa.Float(), nullable=True),
        sa.Column('position_size_dollars', sa.Float(), nullable=True),
        sa.Column('win_probability', sa.Float(), nullable=True),
        sa.Column('edge', sa.Float(), nullable=True),
        sa.Column('status', sa.String(20), server_default='pending'),
        sa.Column('requires_approval', sa.Boolean(), server_default='false'),
        sa.Column('approval_reason', sa.String(200), nullable=True),
        sa.Column('approved_by', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('filled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('filled_quantity', sa.Integer(), nullable=True),
        sa.Column('avg_fill_price', sa.Float(), nullable=True),
        sa.Column('commission', sa.Float(), server_default='0.0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['signal_id'], ['trade_signals.id']),
        sa.ForeignKeyConstraint(['approved_by'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('order_id'),
    )
    op.create_index('idx_execution_orders_symbol', 'execution_orders', ['symbol'])
    op.create_index('idx_execution_orders_status', 'execution_orders', ['status'])
    op.create_index('idx_execution_orders_created', 'execution_orders', ['created_at'])
    op.create_index('idx_execution_orders_symbol_created', 'execution_orders', ['symbol', 'created_at'])

    # Trade outcomes table
    op.create_table(
        'trade_outcomes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('order_id', sa.Integer(), nullable=True),
        sa.Column('symbol', sa.String(20), nullable=False),
        sa.Column('entry_price', sa.Float(), nullable=False),
        sa.Column('entry_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('position_size', sa.Integer(), nullable=False),
        sa.Column('position_type', sa.String(20), nullable=True),
        sa.Column('exit_price', sa.Float(), nullable=True),
        sa.Column('exit_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('exit_reason', sa.String(50), nullable=True),
        sa.Column('realized_pnl', sa.Float(), nullable=True),
        sa.Column('realized_pnl_pct', sa.Float(), nullable=True),
        sa.Column('holding_period_days', sa.Integer(), nullable=True),
        sa.Column('max_drawdown', sa.Float(), nullable=True),
        sa.Column('max_gain', sa.Float(), nullable=True),
        sa.Column('predicted_direction', sa.String(20), nullable=True),
        sa.Column('actual_direction', sa.String(20), nullable=True),
        sa.Column('was_correct', sa.Boolean(), nullable=True),
        sa.Column('source_agent', sa.String(50), nullable=True),
        sa.Column('attribution_score', sa.Float(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['order_id'], ['execution_orders.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('order_id'),
    )
    op.create_index('idx_trade_outcomes_symbol', 'trade_outcomes', ['symbol'])
    op.create_index('idx_trade_outcomes_source_agent', 'trade_outcomes', ['source_agent'])

    # Trading sessions table
    op.create_table(
        'trading_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.String(50), nullable=False),
        sa.Column('session_type', sa.String(30), nullable=False),
        sa.Column('trigger_source', sa.String(50), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('ended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String(30), server_default='running'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('signals_analyzed', sa.Integer(), server_default='0'),
        sa.Column('orders_generated', sa.Integer(), server_default='0'),
        sa.Column('orders_submitted', sa.Integer(), server_default='0'),
        sa.Column('orders_filled', sa.Integer(), server_default='0'),
        sa.Column('orders_rejected', sa.Integer(), server_default='0'),
        sa.Column('total_value_traded', sa.Float(), server_default='0.0'),
        sa.Column('realized_pnl', sa.Float(), server_default='0.0'),
        sa.Column('commissions', sa.Float(), server_default='0.0'),
        sa.Column('safety_checks_passed', sa.Boolean(), server_default='true'),
        sa.Column('kill_switch_triggered', sa.Boolean(), server_default='false'),
        sa.Column('details', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_id'),
    )
    op.create_index('idx_trading_sessions_status', 'trading_sessions', ['status'])
    op.create_index('idx_trading_sessions_started', 'trading_sessions', ['started_at'])
    op.create_index('idx_trading_sessions_created', 'trading_sessions', ['created_at'])

    # Broker orders table
    op.create_table(
        'broker_orders',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('execution_order_id', sa.Integer(), nullable=True),
        sa.Column('trading_session_id', sa.Integer(), nullable=True),
        sa.Column('broker_order_id', sa.String(100), nullable=False),
        sa.Column('client_order_id', sa.String(100), nullable=True),
        sa.Column('broker', sa.String(50), server_default='alpaca'),
        sa.Column('symbol', sa.String(20), nullable=False),
        sa.Column('side', sa.String(20), nullable=False),
        sa.Column('order_type', sa.String(20), nullable=False),
        sa.Column('quantity', sa.Float(), nullable=False),
        sa.Column('limit_price', sa.Float(), nullable=True),
        sa.Column('stop_price', sa.Float(), nullable=True),
        sa.Column('time_in_force', sa.String(20), server_default='day'),
        sa.Column('extended_hours', sa.Boolean(), server_default='false'),
        sa.Column('status', sa.String(30), nullable=False, server_default='pending'),
        sa.Column('filled_quantity', sa.Float(), server_default='0.0'),
        sa.Column('filled_avg_price', sa.Float(), nullable=True),
        sa.Column('commission', sa.Float(), server_default='0.0'),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('accepted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('filled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('canceled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expired_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('rejected_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reject_reason', sa.Text(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('safety_check_passed', sa.Boolean(), server_default='true'),
        sa.Column('safety_check_details', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['execution_order_id'], ['execution_orders.id']),
        sa.ForeignKeyConstraint(['trading_session_id'], ['trading_sessions.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('broker_order_id'),
        sa.UniqueConstraint('client_order_id'),
    )
    op.create_index('idx_broker_orders_broker_order_id', 'broker_orders', ['broker_order_id'])
    op.create_index('idx_broker_orders_client_order_id', 'broker_orders', ['client_order_id'])
    op.create_index('idx_broker_orders_symbol', 'broker_orders', ['symbol'])
    op.create_index('idx_broker_orders_status', 'broker_orders', ['status'])
    op.create_index('idx_broker_orders_created', 'broker_orders', ['created_at'])
    op.create_index('idx_broker_orders_symbol_created', 'broker_orders', ['symbol', 'created_at'])

    # Daily trading stats table
    op.create_table(
        'daily_trading_stats',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('total_trades', sa.Integer(), server_default='0'),
        sa.Column('buy_trades', sa.Integer(), server_default='0'),
        sa.Column('sell_trades', sa.Integer(), server_default='0'),
        sa.Column('orders_submitted', sa.Integer(), server_default='0'),
        sa.Column('orders_filled', sa.Integer(), server_default='0'),
        sa.Column('orders_canceled', sa.Integer(), server_default='0'),
        sa.Column('orders_rejected', sa.Integer(), server_default='0'),
        sa.Column('total_value_traded', sa.Float(), server_default='0.0'),
        sa.Column('realized_pnl', sa.Float(), server_default='0.0'),
        sa.Column('unrealized_pnl', sa.Float(), server_default='0.0'),
        sa.Column('total_commissions', sa.Float(), server_default='0.0'),
        sa.Column('starting_equity', sa.Float(), nullable=True),
        sa.Column('ending_equity', sa.Float(), nullable=True),
        sa.Column('high_water_mark', sa.Float(), nullable=True),
        sa.Column('max_drawdown', sa.Float(), nullable=True),
        sa.Column('daily_return_pct', sa.Float(), nullable=True),
        sa.Column('trade_limit_used', sa.Integer(), server_default='0'),
        sa.Column('trade_limit_max', sa.Integer(), nullable=True),
        sa.Column('loss_limit_used', sa.Float(), server_default='0.0'),
        sa.Column('loss_limit_max', sa.Float(), nullable=True),
        sa.Column('position_value_max_used', sa.Float(), server_default='0.0'),
        sa.Column('kill_switch_triggered', sa.Boolean(), server_default='false'),
        sa.Column('kill_switch_trigger_reason', sa.String(200), nullable=True),
        sa.Column('kill_switch_triggered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('sessions_count', sa.Integer(), server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('date'),
    )
    op.create_index('idx_daily_trading_stats_date', 'daily_trading_stats', ['date'])

    # Alternative data signals
    op.create_table(
        'alternative_data_signals',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('symbol', sa.String(20), nullable=False),
        sa.Column('signal_type', sa.String(50), nullable=False),
        sa.Column('strength', sa.String(20), nullable=True),
        sa.Column('confidence', sa.Float(), nullable=True),
        sa.Column('data_points', sa.JSON(), nullable=True),
        sa.Column('reasoning', sa.Text(), nullable=True),
        sa.Column('source', sa.String(50), nullable=True),
        sa.Column('source_timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_alt_data_symbol', 'alternative_data_signals', ['symbol'])
    op.create_index('idx_alt_data_type_symbol', 'alternative_data_signals', ['signal_type', 'symbol'])
    op.create_index('idx_alt_data_created', 'alternative_data_signals', ['created_at'])

    # Market regimes
    op.create_table(
        'market_regimes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('regime', sa.String(30), nullable=False),
        sa.Column('confidence', sa.Float(), nullable=True),
        sa.Column('start_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('indicators', sa.JSON(), nullable=True),
        sa.Column('spy_return', sa.Float(), nullable=True),
        sa.Column('best_performing_agents', sa.JSON(), nullable=True),
        sa.Column('worst_performing_agents', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_market_regimes_start', 'market_regimes', ['start_date'])

    # Event calendar
    op.create_table(
        'event_calendar',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_type', sa.String(50), nullable=False),
        sa.Column('symbol', sa.String(20), nullable=True),
        sa.Column('event_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('description', sa.String(200), nullable=True),
        sa.Column('expected_impact', sa.String(20), nullable=True),
        sa.Column('historical_avg_move', sa.Float(), nullable=True),
        sa.Column('historical_win_rate', sa.Float(), nullable=True),
        sa.Column('actual_move', sa.Float(), nullable=True),
        sa.Column('actual_direction', sa.String(20), nullable=True),
        sa.Column('strategy_used', sa.String(50), nullable=True),
        sa.Column('strategy_return', sa.Float(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_event_calendar_type', 'event_calendar', ['event_type'])
    op.create_index('idx_event_calendar_symbol', 'event_calendar', ['symbol'])
    op.create_index('idx_event_calendar_date', 'event_calendar', ['event_date'])
    op.create_index('idx_event_calendar_date_type', 'event_calendar', ['event_date', 'event_type'])

    # Correlation snapshots
    op.create_table(
        'correlation_snapshots',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('snapshot_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('asset_pair', sa.String(50), nullable=False),
        sa.Column('correlation', sa.Float(), nullable=False),
        sa.Column('baseline_correlation', sa.Float(), nullable=True),
        sa.Column('deviation', sa.Float(), nullable=True),
        sa.Column('is_break', sa.Boolean(), server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('snapshot_date', 'asset_pair', name='uq_correlation_snapshot'),
    )
    op.create_index('idx_correlation_date', 'correlation_snapshots', ['snapshot_date'])
    op.create_index('idx_correlation_date_pair', 'correlation_snapshots', ['snapshot_date', 'asset_pair'])

    # Learning metrics
    op.create_table(
        'learning_metrics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('agent_id', sa.String(50), nullable=False),
        sa.Column('metric_date', sa.DateTime(timezone=True), nullable=False),
        sa.Column('period', sa.String(20), nullable=True),
        sa.Column('total_predictions', sa.Integer(), nullable=True),
        sa.Column('correct_predictions', sa.Integer(), nullable=True),
        sa.Column('accuracy', sa.Float(), nullable=True),
        sa.Column('brier_score', sa.Float(), nullable=True),
        sa.Column('avg_confidence_correct', sa.Float(), nullable=True),
        sa.Column('avg_confidence_wrong', sa.Float(), nullable=True),
        sa.Column('calibration_status', sa.String(20), nullable=True),
        sa.Column('total_attribution', sa.Float(), nullable=True),
        sa.Column('sharpe_contribution', sa.Float(), nullable=True),
        sa.Column('current_weight', sa.Float(), nullable=True),
        sa.Column('recommended_weight', sa.Float(), nullable=True),
        sa.Column('weight_change_applied', sa.Boolean(), server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('agent_id', 'metric_date', 'period', name='uq_learning_metric'),
    )
    op.create_index('idx_learning_metrics_agent', 'learning_metrics', ['agent_id'])
    op.create_index('idx_learning_metrics_date', 'learning_metrics', ['metric_date'])


def downgrade() -> None:
    op.drop_table('learning_metrics')
    op.drop_table('correlation_snapshots')
    op.drop_table('event_calendar')
    op.drop_table('market_regimes')
    op.drop_table('alternative_data_signals')
    op.drop_table('daily_trading_stats')
    op.drop_table('broker_orders')
    op.drop_table('trading_sessions')
    op.drop_table('trade_outcomes')
    op.drop_table('execution_orders')
    op.drop_table('trade_signals')
