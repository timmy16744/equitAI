import { motion } from 'framer-motion'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { Card, GlassCard, MetricCard } from '../components/ui/Card'
import { ProgressRing, ProgressBar } from '../components/ui/ProgressRing'
import { staggerContainerVariants, slideUpVariants, springs } from '../lib/motion'
import { cn } from '../lib/utils'

// Mock portfolio data
const mockPositions = [
  { symbol: 'SPY', name: 'S&P 500 ETF', allocation: 30, value: 30000, change: 1.2, sector: 'Broad Market' },
  { symbol: 'QQQ', name: 'Nasdaq 100 ETF', allocation: 20, value: 20000, change: -0.5, sector: 'Technology' },
  { symbol: 'XLF', name: 'Financials ETF', allocation: 10, value: 10000, change: 0.8, sector: 'Financials' },
  { symbol: 'XLE', name: 'Energy ETF', allocation: 8, value: 8000, change: 2.1, sector: 'Energy' },
  { symbol: 'XLV', name: 'Healthcare ETF', allocation: 7, value: 7000, change: -0.2, sector: 'Healthcare' },
  { symbol: 'GLD', name: 'Gold ETF', allocation: 5, value: 5000, change: 0.4, sector: 'Commodities' },
]

const mockRiskMetrics = {
  portfolio_value: 120000,
  cash: 40000,
  current_drawdown: 2.5,
  max_drawdown_limit: 15,
  leverage: 1.0,
  max_leverage: 1.5,
  sector_concentration: 30,
  max_sector_exposure: 25,
  var_95: 3200,
  sharpe_ratio: 1.42,
  beta: 0.95,
}

const sectorColors: Record<string, string> = {
  'Broad Market': '#f59e0b',
  'Technology': '#3b82f6',
  'Financials': '#10b981',
  'Energy': '#8b5cf6',
  'Healthcare': '#ec4899',
  'Commodities': '#f97316',
}

function RiskGauge({
  label,
  current,
  limit,
  format = 'percent',
}: {
  label: string
  current: number
  limit: number
  format?: 'percent' | 'number' | 'multiplier'
}) {
  const percentage = Math.min((current / limit) * 100, 100)
  const isOverLimit = current > limit
  const isWarning = percentage > 80

  const formatValue = (val: number) => {
    if (format === 'percent') return `${val}%`
    if (format === 'multiplier') return `${val}x`
    return val.toLocaleString()
  }

  return (
    <Card variant="default" padding="lg" className="flex flex-col items-center">
      <span className="text-label mb-4">{label}</span>

      <ProgressRing
        value={current}
        max={limit}
        size="lg"
        color={isOverLimit ? 'bear' : isWarning ? 'amber' : 'bull'}
        showValue={false}
        animate
      />

      <div className="mt-4 text-center">
        <span className={cn(
          'text-mono-lg',
          isOverLimit ? 'text-bear-400' : isWarning ? 'text-amber-400' : 'text-pearl'
        )}>
          {formatValue(current)}
        </span>
        <span className="text-body-sm block mt-1">
          / {formatValue(limit)} limit
        </span>
      </div>

      {isOverLimit && (
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 px-2 py-1 rounded text-2xs font-medium bg-bear-500/10 text-bear-400 border border-bear-500/20"
        >
          OVER LIMIT
        </motion.span>
      )}
    </Card>
  )
}

function StatCard({ label, value, subtext, color = 'pearl' }: {
  label: string
  value: string
  subtext?: string
  color?: 'pearl' | 'bull' | 'bear' | 'amber'
}) {
  const textColor = {
    pearl: 'text-pearl',
    bull: 'text-bull-400',
    bear: 'text-bear-400',
    amber: 'text-amber-400',
  }[color]

  return (
    <div className="flex flex-col">
      <span className="text-label mb-2">{label}</span>
      <span className={cn('text-mono-lg', textColor)}>{value}</span>
      {subtext && <span className="text-body-sm mt-1">{subtext}</span>}
    </div>
  )
}

function AllocationChart() {
  const pieData = mockPositions.map(p => ({
    name: p.symbol,
    value: p.allocation,
    color: sectorColors[p.sector] || '#6b6b78',
  }))

  const cashAllocation = (mockRiskMetrics.cash / mockRiskMetrics.portfolio_value) * 100
  pieData.push({ name: 'Cash', value: cashAllocation, color: 'rgb(var(--ash))' })

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            dataKey="value"
          >
            {pieData.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const data = payload[0].payload
              return (
                <GlassCard className="px-3 py-2">
                  <p className="text-sm font-medium text-pearl">{data.name}</p>
                  <p className="text-mono-sm text-amber-400">{data.value.toFixed(1)}%</p>
                </GlassCard>
              )
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Portfolio() {
  const investedValue = mockRiskMetrics.portfolio_value - mockRiskMetrics.cash
  const investedPercent = ((investedValue / mockRiskMetrics.portfolio_value) * 100).toFixed(0)
  const dailyPnL = mockPositions.reduce((sum, p) => sum + (p.value * p.change / 100), 0)
  const dailyPnLPercent = (dailyPnL / investedValue * 100).toFixed(2)

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Portfolio Overview Hero */}
      <motion.div variants={slideUpVariants}>
        <GlassCard className="p-6 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at top right, rgba(245, 158, 11, 0.15) 0%, transparent 60%)'
            }}
          />

          <div className="relative z-10">
            <span className="text-label mb-6 block">Portfolio Overview</span>
            <div className="grid grid-cols-5 gap-8">
              <StatCard
                label="Total Value"
                value={`$${mockRiskMetrics.portfolio_value.toLocaleString()}`}
              />
              <StatCard
                label="Invested"
                value={`$${investedValue.toLocaleString()}`}
                subtext={`${investedPercent}% deployed`}
              />
              <StatCard
                label="Cash"
                value={`$${mockRiskMetrics.cash.toLocaleString()}`}
                subtext="Available"
              />
              <StatCard
                label="Today's P&L"
                value={`${dailyPnL >= 0 ? '+' : ''}$${dailyPnL.toFixed(0)}`}
                subtext={`${dailyPnL >= 0 ? '+' : ''}${dailyPnLPercent}%`}
                color={dailyPnL >= 0 ? 'bull' : 'bear'}
              />
              <StatCard
                label="Sharpe Ratio"
                value={mockRiskMetrics.sharpe_ratio.toFixed(2)}
                subtext="Risk-adjusted"
              />
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Risk Gauges */}
      <motion.div variants={slideUpVariants}>
        <span className="text-label mb-4 block">Risk Metrics</span>
        <div className="grid grid-cols-4 gap-4">
          <RiskGauge
            label="Current Drawdown"
            current={mockRiskMetrics.current_drawdown}
            limit={mockRiskMetrics.max_drawdown_limit}
            format="percent"
          />
          <RiskGauge
            label="Leverage"
            current={mockRiskMetrics.leverage}
            limit={mockRiskMetrics.max_leverage}
            format="multiplier"
          />
          <RiskGauge
            label="Sector Concentration"
            current={mockRiskMetrics.sector_concentration}
            limit={mockRiskMetrics.max_sector_exposure}
            format="percent"
          />
          <Card variant="default" padding="lg" className="flex flex-col items-center">
            <span className="text-label mb-4">Value at Risk (95%)</span>
            <div className="flex-1 flex items-center">
              <span className="text-mono-xl text-amber-400">${mockRiskMetrics.var_95.toLocaleString()}</span>
            </div>
            <p className="text-body-sm text-center mt-4">
              Max expected daily loss
            </p>
          </Card>
        </div>
      </motion.div>

      {/* Allocation & Positions */}
      <div className="grid grid-cols-3 gap-6">
        {/* Allocation Chart */}
        <motion.div variants={slideUpVariants}>
          <Card variant="default" padding="lg">
            <span className="text-label mb-4 block">Allocation</span>
            <AllocationChart />
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-ash">
              {mockPositions.map(pos => (
                <div key={pos.symbol} className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: sectorColors[pos.sector] }}
                  />
                  <span className="text-sm text-mist truncate">{pos.symbol}</span>
                  <span className="text-mono-sm text-fog ml-auto">{pos.allocation}%</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        {/* Positions Table */}
        <motion.div variants={slideUpVariants} className="col-span-2">
          <Card variant="default" padding="lg">
            <span className="text-label mb-4 block">Current Positions</span>
            <div className="overflow-hidden rounded-lg border border-ash">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Name</th>
                    <th>Sector</th>
                    <th className="text-right">Value</th>
                    <th className="text-right">Weight</th>
                    <th className="text-right">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {mockPositions.map((pos, i) => (
                    <motion.tr
                      key={pos.symbol}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.05, ...springs.gentle }}
                      className="group"
                    >
                      <td className="font-semibold text-pearl">{pos.symbol}</td>
                      <td className="text-mist">{pos.name}</td>
                      <td>
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: sectorColors[pos.sector] }}
                          />
                          <span className="text-mist">{pos.sector}</span>
                        </span>
                      </td>
                      <td className="text-right font-mono">${pos.value.toLocaleString()}</td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <ProgressBar
                            value={pos.allocation}
                            max={35}
                            size="sm"
                            color="amber"
                            className="w-16"
                          />
                          <span className="font-mono text-sm w-10 text-right">{pos.allocation}%</span>
                        </div>
                      </td>
                      <td className={cn(
                        'text-right font-mono',
                        pos.change >= 0 ? 'text-bull-400' : 'text-bear-400'
                      )}>
                        {pos.change >= 0 ? '+' : ''}{pos.change}%
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Risk Alert */}
      {mockRiskMetrics.sector_concentration > mockRiskMetrics.max_sector_exposure && (
        <motion.div
          variants={slideUpVariants}
          initial="hidden"
          animate="visible"
        >
          <Card variant="default" padding="md" className="border-bear-500/30 bg-bear-500/5">
            <div className="flex items-start gap-4">
              <span className="w-10 h-10 rounded-xl bg-bear-500/10 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-bear-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </span>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-bear-400 mb-1">Sector Concentration Alert</h3>
                <p className="text-body-sm">
                  Your Technology sector exposure ({mockRiskMetrics.sector_concentration}%) exceeds the configured limit
                  of {mockRiskMetrics.max_sector_exposure}%. Consider rebalancing to reduce concentration risk.
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn btn-secondary"
              >
                Review
              </motion.button>
            </div>
          </Card>
        </motion.div>
      )}

      {/* Quick Stats */}
      <motion.div variants={slideUpVariants} className="grid grid-cols-4 gap-4">
        <MetricCard
          label="Portfolio Beta"
          value={mockRiskMetrics.beta.toString()}
          accentColor="amber"
        >
          <span className="text-body-sm mt-2 block">vs. S&P 500</span>
        </MetricCard>

        <MetricCard
          label="Active Positions"
          value={mockPositions.length.toString()}
          accentColor="neutral"
        >
          <span className="text-body-sm mt-2 block">securities held</span>
        </MetricCard>

        <MetricCard
          label="Largest Position"
          value="SPY"
          accentColor="amber"
        >
          <span className="text-body-sm mt-2 block">30% of portfolio</span>
        </MetricCard>

        <Card variant="default" padding="md">
          <span className="text-label mb-2 block">Risk Agent Status</span>
          <div className="flex items-center gap-2 mt-3">
            <span className="status-dot status-active" />
            <span className="text-sm text-bull-400 font-medium">Active</span>
          </div>
          <span className="text-body-sm mt-2 block">Monitoring limits</span>
        </Card>
      </motion.div>
    </motion.div>
  )
}
