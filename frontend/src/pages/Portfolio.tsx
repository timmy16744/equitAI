import { clsx } from 'clsx'

// Mock portfolio data
const mockPositions = [
  { symbol: 'SPY', name: 'S&P 500 ETF', allocation: 30, value: 30000, change: 1.2 },
  { symbol: 'QQQ', name: 'Nasdaq 100 ETF', allocation: 20, value: 20000, change: -0.5 },
  { symbol: 'XLF', name: 'Financials ETF', allocation: 10, value: 10000, change: 0.8 },
]

const mockRiskMetrics = {
  portfolio_value: 100000,
  cash: 40000,
  current_drawdown: 2.5,
  max_drawdown_limit: 15,
  leverage: 1.0,
  max_leverage: 1.5,
  sector_concentration: 30,
  max_sector_exposure: 20,
}

export default function Portfolio() {
  const isOverLimit = mockRiskMetrics.sector_concentration > mockRiskMetrics.max_sector_exposure

  return (
    <div className="space-y-4">
      {/* Portfolio Summary */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Portfolio Overview
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-terminal-muted mb-1">Total Value</div>
            <div className="text-2xl font-mono">
              ${mockRiskMetrics.portfolio_value.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-terminal-muted mb-1">Cash</div>
            <div className="text-2xl font-mono">
              ${mockRiskMetrics.cash.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-terminal-muted mb-1">Invested</div>
            <div className="text-2xl font-mono">
              ${(mockRiskMetrics.portfolio_value - mockRiskMetrics.cash).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-terminal-muted mb-1">Allocation</div>
            <div className="text-2xl font-mono">
              {((1 - mockRiskMetrics.cash / mockRiskMetrics.portfolio_value) * 100).toFixed(0)}%
            </div>
          </div>
        </div>
      </div>

      {/* Risk Metrics */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Risk Metrics
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="p-3 bg-terminal-bg rounded">
            <div className="text-xs text-terminal-muted mb-2">Current Drawdown</div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-mono text-accent-green">
                {mockRiskMetrics.current_drawdown}%
              </span>
              <span className="text-xs text-terminal-muted">
                / {mockRiskMetrics.max_drawdown_limit}% limit
              </span>
            </div>
            <div className="mt-2 h-1 bg-terminal-border rounded">
              <div
                className="h-full bg-accent-green rounded"
                style={{
                  width: `${(mockRiskMetrics.current_drawdown / mockRiskMetrics.max_drawdown_limit) * 100}%`,
                }}
              />
            </div>
          </div>
          <div className="p-3 bg-terminal-bg rounded">
            <div className="text-xs text-terminal-muted mb-2">Leverage</div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-mono">
                {mockRiskMetrics.leverage}x
              </span>
              <span className="text-xs text-terminal-muted">
                / {mockRiskMetrics.max_leverage}x limit
              </span>
            </div>
            <div className="mt-2 h-1 bg-terminal-border rounded">
              <div
                className="h-full bg-accent-blue rounded"
                style={{
                  width: `${(mockRiskMetrics.leverage / mockRiskMetrics.max_leverage) * 100}%`,
                }}
              />
            </div>
          </div>
          <div className="p-3 bg-terminal-bg rounded">
            <div className="text-xs text-terminal-muted mb-2">Sector Concentration</div>
            <div className="flex items-baseline gap-2">
              <span
                className={clsx(
                  'text-xl font-mono',
                  isOverLimit ? 'text-accent-red' : 'text-accent-green'
                )}
              >
                {mockRiskMetrics.sector_concentration}%
              </span>
              <span className="text-xs text-terminal-muted">
                / {mockRiskMetrics.max_sector_exposure}% limit
              </span>
            </div>
            <div className="mt-2 h-1 bg-terminal-border rounded">
              <div
                className={clsx(
                  'h-full rounded',
                  isOverLimit ? 'bg-accent-red' : 'bg-accent-green'
                )}
                style={{
                  width: `${Math.min((mockRiskMetrics.sector_concentration / mockRiskMetrics.max_sector_exposure) * 100, 100)}%`,
                }}
              />
            </div>
            {isOverLimit && (
              <div className="mt-2 text-xs text-accent-red">
                Warning: Sector limit exceeded
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Positions Table */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Current Positions
        </h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Name</th>
              <th>Allocation</th>
              <th>Value</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {mockPositions.map((pos) => (
              <tr key={pos.symbol}>
                <td className="font-bold">{pos.symbol}</td>
                <td className="text-terminal-muted">{pos.name}</td>
                <td>{pos.allocation}%</td>
                <td>${pos.value.toLocaleString()}</td>
                <td
                  className={clsx(
                    pos.change >= 0 ? 'data-positive' : 'data-negative'
                  )}
                >
                  {pos.change >= 0 ? '+' : ''}{pos.change}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
