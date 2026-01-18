import { motion } from 'framer-motion'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { Card, GlassCard } from '../components/ui/Card'
import { MiniProgressRing } from '../components/ui/ProgressRing'
import { AnimatedNumber } from '../components/ui/MetricDisplay'
import { staggerContainerVariants, slideUpVariants, springs } from '../lib/motion'
import { cn } from '../lib/utils'

// Mock performance data
const mockAccuracyData = Array.from({ length: 12 }, (_, i) => ({
  month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
  macro: 0.65 + Math.random() * 0.2,
  technical: 0.55 + Math.random() * 0.2,
  sentiment: 0.60 + Math.random() * 0.2,
  overall: 0.62 + Math.random() * 0.15,
}))

const mockAgentComparison = [
  { agent: 'Risk', shortName: 'RISK', accuracy: 0.78, predictions: 198, weight: 1.15, color: '#ef4444' },
  { agent: 'Macro', shortName: 'MACRO', accuracy: 0.72, predictions: 156, weight: 1.08, color: '#f59e0b' },
  { agent: 'Fund', shortName: 'FUND', accuracy: 0.70, predictions: 52, weight: 1.05, color: '#10b981' },
  { agent: 'Cmdty', shortName: 'CMDTY', accuracy: 0.65, predictions: 134, weight: 0.98, color: '#8b5cf6' },
  { agent: 'Sent', shortName: 'SENT', accuracy: 0.61, predictions: 245, weight: 0.92, color: '#ec4899' },
  { agent: 'Geo', shortName: 'GEO', accuracy: 0.58, predictions: 89, weight: 0.88, color: '#3b82f6' },
  { agent: 'Tech', shortName: 'TECH', accuracy: 0.55, predictions: 312, weight: 0.82, color: '#06b6d4' },
]

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <GlassCard className="px-3 py-2">
      <p className="text-xs text-fog mb-1">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-mono-sm text-pearl">{(entry.value * 100).toFixed(1)}%</span>
          <span className="text-2xs text-fog">{entry.name}</span>
        </div>
      ))}
    </GlassCard>
  )
}

function StatCard({
  label,
  value,
  subtext,
  trend,
  animate = true,
  decimals = 1,
  suffix = '',
}: {
  label: string
  value: number | string
  subtext?: string
  trend?: 'up' | 'down' | 'neutral'
  animate?: boolean
  decimals?: number
  suffix?: string
}) {
  const trendColor = trend === 'up' ? 'text-bull-400' : trend === 'down' ? 'text-bear-400' : 'text-pearl'

  return (
    <Card variant="default" padding="lg">
      <span className="text-label mb-3 block">{label}</span>
      <div className="flex items-baseline gap-2">
        {typeof value === 'number' && animate ? (
          <AnimatedNumber
            value={value}
            decimals={decimals}
            suffix={suffix}
            className={cn('text-mono-xl', trendColor)}
          />
        ) : (
          <span className={cn('text-mono-xl', trendColor)}>
            {value}{suffix}
          </span>
        )}
        {trend && (
          <motion.svg
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className={cn('w-4 h-4', trend === 'up' ? 'text-bull-400' : 'text-bear-400')}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            {trend === 'up' ? (
              <path d="M5 10l7-7m0 0l7 7m-7-7v18" />
            ) : (
              <path d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            )}
          </motion.svg>
        )}
      </div>
      {subtext && <span className="text-body-sm mt-2 block">{subtext}</span>}
    </Card>
  )
}

function AccuracyTrendChart() {
  return (
    <motion.div variants={slideUpVariants}>
      <Card variant="default" padding="lg">
        <div className="flex items-center justify-between mb-6">
          <span className="text-label">Accuracy Trend</span>
          <span className="text-body-sm">12 Months</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mockAccuracyData}>
              <defs>
                <linearGradient id="overallGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ash))" strokeOpacity={0.5} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fill: 'rgb(var(--fog))' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0.4, 1]}
                tick={{ fontSize: 10, fill: 'rgb(var(--fog))' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${Math.round(v * 100)}%`}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="overall"
                stroke="#f59e0b"
                strokeWidth={3}
                dot={false}
                name="Overall"
              />
              <Line
                type="monotone"
                dataKey="macro"
                stroke="#3b82f6"
                strokeWidth={1.5}
                dot={false}
                name="Macro"
                strokeDasharray="4 4"
              />
              <Line
                type="monotone"
                dataKey="technical"
                stroke="#06b6d4"
                strokeWidth={1.5}
                dot={false}
                name="Technical"
                strokeDasharray="4 4"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-ash">
          <div className="flex items-center gap-2">
            <span className="w-6 h-0.5 bg-amber-500 rounded" />
            <span className="text-sm text-mist">Overall</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-0.5 bg-[#3b82f6] rounded opacity-50 border-dashed" />
            <span className="text-sm text-mist">Macro</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-0.5 bg-[#06b6d4] rounded opacity-50 border-dashed" />
            <span className="text-sm text-mist">Technical</span>
          </div>
        </div>
      </Card>
    </motion.div>
  )
}

function AgentComparisonChart() {
  return (
    <motion.div variants={slideUpVariants}>
      <Card variant="default" padding="lg">
        <div className="flex items-center justify-between mb-6">
          <span className="text-label">Agent Accuracy Comparison</span>
          <span className="text-body-sm">Sorted by accuracy</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mockAgentComparison} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ash))" strokeOpacity={0.5} horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 1]}
                tick={{ fontSize: 10, fill: 'rgb(var(--fog))' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${Math.round(v * 100)}%`}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                tick={{ fontSize: 11, fill: 'rgb(var(--mist))', fontFamily: 'var(--font-mono)' }}
                tickLine={false}
                axisLine={false}
                width={55}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const data = payload[0].payload
                  return (
                    <GlassCard className="px-3 py-2">
                      <p className="text-sm font-medium text-pearl">{data.agent}</p>
                      <p className="text-mono-sm text-amber-400">{(data.accuracy * 100).toFixed(1)}% accuracy</p>
                      <p className="text-2xs text-fog mt-1">{data.predictions} predictions</p>
                    </GlassCard>
                  )
                }}
              />
              <Bar dataKey="accuracy" radius={[0, 4, 4, 0]}>
                {mockAgentComparison.map((entry, index) => (
                  <Cell key={index} fill={entry.color} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </motion.div>
  )
}

function AgentStatsTable() {
  const totalPredictions = mockAgentComparison.reduce((sum, a) => sum + a.predictions, 0)
  const avgAccuracy = mockAgentComparison.reduce((sum, a) => sum + a.accuracy, 0) / mockAgentComparison.length

  return (
    <motion.div variants={slideUpVariants}>
      <Card variant="default" padding="lg">
        <div className="flex items-center justify-between mb-6">
          <span className="text-label">Agent Statistics</span>
          <div className="flex items-center gap-6 text-body-sm">
            <span>Total: <span className="text-pearl font-medium">{totalPredictions.toLocaleString()}</span> predictions</span>
            <span>Avg: <span className="text-amber-400 font-medium">{(avgAccuracy * 100).toFixed(1)}%</span></span>
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border border-ash">
          <table className="data-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th className="text-center">Accuracy</th>
                <th className="text-right">Predictions</th>
                <th className="text-right">Correct</th>
                <th className="text-right">Weight</th>
                <th className="text-center">Trend</th>
              </tr>
            </thead>
            <tbody>
              {mockAgentComparison.map((agent, i) => {
                const correct = Math.round(agent.predictions * agent.accuracy)
                const trend = Math.random() > 0.5 ? 'up' : 'down'
                return (
                  <motion.tr
                    key={agent.agent}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.05, ...springs.gentle }}
                    className="group"
                  >
                    <td>
                      <span className="flex items-center gap-3">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: agent.color }}
                        />
                        <span className="font-medium text-pearl">{agent.agent}</span>
                        <span className="text-2xs text-fog font-mono">{agent.shortName}</span>
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <MiniProgressRing value={agent.accuracy * 100} size={22} />
                        <span className={cn(
                          'font-mono text-sm',
                          agent.accuracy >= 0.65 ? 'text-bull-400' : agent.accuracy >= 0.55 ? 'text-amber-400' : 'text-bear-400'
                        )}>
                          {(agent.accuracy * 100).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="text-right font-mono">{agent.predictions}</td>
                    <td className="text-right text-mist font-mono">{correct}</td>
                    <td className="text-right">
                      <span className={cn(
                        'font-mono',
                        agent.weight >= 1 ? 'text-bull-400' : 'text-bear-400'
                      )}>
                        {agent.weight.toFixed(2)}x
                      </span>
                    </td>
                    <td className="text-center">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded',
                        trend === 'up' ? 'bg-bull-500/10 text-bull-400' : 'bg-bear-500/10 text-bear-400'
                      )}>
                        <svg
                          className="w-3 h-3"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        >
                          {trend === 'up' ? (
                            <path d="M5 10l7-7m0 0l7 7m-7-7v18" />
                          ) : (
                            <path d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                          )}
                        </svg>
                      </span>
                    </td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </motion.div>
  )
}

function InsightCard({
  icon,
  title,
  description,
  color
}: {
  icon: React.ReactNode
  title: string
  description: React.ReactNode
  color: 'bull' | 'amber' | 'neutral'
}) {
  const bgColor = {
    bull: 'bg-bull-500/10',
    amber: 'bg-amber-500/10',
    neutral: 'bg-neutral-500/10',
  }[color]

  const textColor = {
    bull: 'text-bull-400',
    amber: 'text-amber-400',
    neutral: 'text-neutral-400',
  }[color]

  return (
    <div className="p-5 bg-obsidian rounded-xl">
      <div className="flex items-center gap-3 mb-3">
        <span className={cn('w-9 h-9 rounded-lg flex items-center justify-center', bgColor)}>
          <span className={textColor}>{icon}</span>
        </span>
        <span className="text-sm font-medium text-pearl">{title}</span>
      </div>
      <p className="text-body-sm leading-relaxed">{description}</p>
    </div>
  )
}

export default function Performance() {
  const totalPredictions = mockAgentComparison.reduce((sum, a) => sum + a.predictions, 0)
  const totalCorrect = mockAgentComparison.reduce((sum, a) => sum + Math.round(a.predictions * a.accuracy), 0)
  const overallAccuracy = (totalCorrect / totalPredictions) * 100
  const bestAgent = mockAgentComparison[0]

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Summary Stats */}
      <motion.div variants={slideUpVariants}>
        <span className="text-label mb-4 block">Performance Summary</span>
        <div className="grid grid-cols-5 gap-4">
          <StatCard
            label="Overall Accuracy"
            value={overallAccuracy}
            decimals={1}
            suffix="%"
            subtext="+2.3% from last month"
            trend="up"
          />
          <StatCard
            label="Total Predictions"
            value={totalPredictions}
            decimals={0}
            subtext="Last 30 days"
          />
          <StatCard
            label="Correct Predictions"
            value={totalCorrect}
            decimals={0}
            subtext={`${((totalCorrect / totalPredictions) * 100).toFixed(0)}% success rate`}
            trend="up"
          />
          <StatCard
            label="Best Performer"
            value={bestAgent.shortName}
            animate={false}
            subtext={`${(bestAgent.accuracy * 100).toFixed(1)}% accuracy`}
          />
          <StatCard
            label="Average Confidence"
            value={72}
            decimals={0}
            suffix="%"
            subtext="Across all agents"
          />
        </div>
      </motion.div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        <AccuracyTrendChart />
        <AgentComparisonChart />
      </div>

      {/* Agent Stats Table */}
      <AgentStatsTable />

      {/* Insights */}
      <motion.div variants={slideUpVariants}>
        <Card variant="default" padding="lg">
          <span className="text-label mb-6 block">Performance Insights</span>
          <div className="grid grid-cols-3 gap-4">
            <InsightCard
              color="bull"
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              }
              title="Top Performer"
              description={
                <>
                  <span className="text-bull-400 font-medium">Risk Agent</span> achieved the highest accuracy
                  at 78%, consistently identifying high-risk scenarios before they materialized.
                </>
              }
            />

            <InsightCard
              color="amber"
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              }
              title="Needs Attention"
              description={
                <>
                  <span className="text-amber-400 font-medium">Technical Agent</span> accuracy dropped to 55%.
                  Consider reviewing signal parameters or reducing its weight in consensus calculations.
                </>
              }
            />

            <InsightCard
              color="neutral"
              icon={
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              }
              title="Weight Update"
              description={
                <>
                  Agent weights were automatically adjusted based on recent performance.
                  <span className="text-neutral-400 font-medium"> 3 agents</span> received weight increases.
                </>
              }
            />
          </div>
        </Card>
      </motion.div>

      {/* Actions */}
      <motion.div variants={slideUpVariants}>
        <Card variant="default" padding="lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-pearl mb-1">Performance Actions</h3>
              <p className="text-body-sm">Analyze historical data or adjust agent configurations</p>
            </div>
            <div className="flex gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn btn-secondary"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
                </svg>
                Export Report
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn btn-primary"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                Adjust Weights
              </motion.button>
            </div>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  )
}
