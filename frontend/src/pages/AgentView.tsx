import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card, GlassCard } from '../components/ui/Card'
import { ProgressRing } from '../components/ui/ProgressRing'
import { SignalBadge } from '../components/ui/SignalBadge'
import { staggerContainerVariants, slideUpVariants, springs } from '../lib/motion'
import { cn } from '../lib/utils'

const agentMeta: Record<string, { name: string; shortName: string; color: string; icon: React.ReactNode; description: string }> = {
  macro_economics: {
    name: 'Macro Economics Agent',
    shortName: 'MACRO',
    color: '#f59e0b',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
      </svg>
    ),
    description: 'Analyzes GDP, inflation, unemployment, Fed policy, and treasury yields to forecast market direction.',
  },
  geopolitical: {
    name: 'Geopolitical Agent',
    shortName: 'GEO',
    color: '#3b82f6',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
      </svg>
    ),
    description: 'Monitors global news, political events, trade relations, and international conflicts affecting markets.',
  },
  commodities: {
    name: 'Commodities Agent',
    shortName: 'CMDTY',
    color: '#8b5cf6',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
      </svg>
    ),
    description: 'Tracks oil, natural gas, metals, and agricultural commodities for supply chain and pricing insights.',
  },
  sentiment: {
    name: 'Sentiment Agent',
    shortName: 'SENT',
    color: '#ec4899',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" />
      </svg>
    ),
    description: 'Analyzes news sentiment, earnings call tone, and social media signals for market mood assessment.',
  },
  fundamentals: {
    name: 'Fundamentals Agent',
    shortName: 'FUND',
    color: '#10b981',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
      </svg>
    ),
    description: 'Evaluates company financials, earnings quality, and sector valuations for investment decisions.',
  },
  technical: {
    name: 'Technical Agent',
    shortName: 'TECH',
    color: '#06b6d4',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
      </svg>
    ),
    description: 'Identifies price patterns, momentum indicators, and support/resistance levels for timing signals.',
  },
  risk: {
    name: 'Risk Management Agent',
    shortName: 'RISK',
    color: '#ef4444',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
      </svg>
    ),
    description: 'Monitors portfolio risk, position sizing, and has veto power over trades exceeding risk limits.',
  },
}

// Mock historical data
const mockHistoryData = Array.from({ length: 14 }, (_, i) => ({
  date: new Date(Date.now() - (13 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  confidence: 0.5 + Math.random() * 0.35,
  accuracy: 0.55 + Math.random() * 0.3,
}))

function LoadingState() {
  return (
    <div className="space-y-6">
      <Card variant="default" padding="lg">
        <div className="skeleton h-8 w-64 mb-2" />
        <div className="skeleton h-4 w-96" />
      </Card>
      <Card variant="default" padding="lg">
        <div className="skeleton h-6 w-32 mb-4" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i}>
              <div className="skeleton h-4 w-20 mb-2" />
              <div className="skeleton h-8 w-16" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function EmptyState({ agentId, meta }: { agentId: string; meta: typeof agentMeta[string] }) {
  return (
    <motion.div variants={slideUpVariants}>
      <Card variant="default" padding="xl" className="text-center relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at center, ${meta.color}20 0%, transparent 70%)`
          }}
        />
        <div className="relative z-10">
          <div
            className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: `${meta.color}15` }}
          >
            <span className="text-mist">{meta.icon}</span>
          </div>
          <h2 className="text-h3 mb-2">No Analysis Data</h2>
          <p className="text-body-sm max-w-md mx-auto mb-6">
            The {meta.name} hasn't run any analysis yet. Trigger an analysis to see forecasts and reasoning.
          </p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="btn btn-primary"
            onClick={() => fetch(`/api/agents/${agentId}/run`, { method: 'POST' })}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
            Run First Analysis
          </motion.button>
        </div>
      </Card>
    </motion.div>
  )
}

export default function AgentView() {
  const { agentId } = useParams<{ agentId: string }>()
  const meta = agentMeta[agentId || ''] || {
    name: 'Unknown Agent',
    shortName: '???',
    color: '#6b6b78',
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
      </svg>
    ),
    description: '',
  }

  const { data, isLoading } = useQuery({
    queryKey: ['agent', agentId, 'latest'],
    queryFn: async () => {
      const res = await fetch(`/api/agents/${agentId}/latest`)
      if (!res.ok) {
        if (res.status === 404) return null
        throw new Error('Failed to fetch agent data')
      }
      return res.json()
    },
    enabled: !!agentId,
  })

  if (isLoading) return <LoadingState />

  // Mock data if no real data
  const mockData = {
    outlook: 'bullish',
    confidence: 0.72,
    timeframe: '1-3 months',
    timestamp: new Date().toISOString(),
    reasoning: `Based on current analysis, the ${meta.name.toLowerCase()} indicates a positive market outlook. Key indicators suggest improving conditions with moderate uncertainty in the near term. The analysis incorporates multiple data sources and weighted factors to arrive at this assessment.`,
    key_factors: [
      'Strong economic fundamentals support continued growth',
      'Favorable policy environment expected to persist',
      'Technical indicators showing bullish momentum',
      'Improving sector rotation patterns',
    ],
    uncertainties: [
      'Potential volatility from geopolitical tensions',
      'Interest rate trajectory remains uncertain',
      'Earnings season outcomes pending',
    ],
    data_sources: ['FRED', 'Alpha Vantage', 'News API', 'Internal Models'],
  }

  const displayData = data || mockData
  const confidencePercent = Math.round(displayData.confidence * 100)

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Hero Header */}
      <motion.div variants={slideUpVariants}>
        <GlassCard className="p-6 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              background: `radial-gradient(ellipse at top right, ${meta.color}40 0%, transparent 60%)`
            }}
          />

          <div className="relative z-10 flex items-start justify-between">
            <div className="flex items-start gap-5">
              <motion.div
                className="w-16 h-16 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${meta.color}20` }}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={springs.bouncy}
              >
                <span style={{ color: meta.color }}>{meta.icon}</span>
              </motion.div>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-h2">{meta.name}</h1>
                  <span className="px-2 py-0.5 rounded text-2xs font-mono bg-ash text-mist border border-white/5">
                    {meta.shortName}
                  </span>
                </div>
                <p className="text-body-sm max-w-xl">{meta.description}</p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="btn btn-primary"
              onClick={() => fetch(`/api/agents/${agentId}/run`, { method: 'POST' })}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Run Analysis
            </motion.button>
          </div>
        </GlassCard>
      </motion.div>

      {!data && !mockData ? (
        <EmptyState agentId={agentId || ''} meta={meta} />
      ) : (
        <>
          {/* Forecast Summary */}
          <motion.div variants={slideUpVariants}>
            <Card variant="default" padding="lg">
              <span className="text-label mb-6 block">Latest Forecast</span>
              <div className="grid grid-cols-4 gap-8">
                <div className="flex flex-col">
                  <span className="text-label mb-3">Outlook</span>
                  <SignalBadge
                    signal={displayData.outlook as 'bullish' | 'bearish' | 'neutral'}
                    size="lg"
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-label mb-3">Confidence</span>
                  <ProgressRing
                    value={confidencePercent}
                    size="lg"
                    showValue
                    color="auto"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-label mb-3">Timeframe</span>
                  <span className="text-mono-lg text-pearl">{displayData.timeframe}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-label mb-3">Last Updated</span>
                  <span className="text-sm text-pearl font-mono">
                    {new Date(displayData.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Historical Performance Chart */}
          <motion.div variants={slideUpVariants}>
            <Card variant="default" padding="lg">
              <div className="flex items-center justify-between mb-6">
                <span className="text-label">Performance History</span>
                <span className="text-body-sm">14 Days</span>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mockHistoryData}>
                    <defs>
                      <linearGradient id={`gradient-${agentId}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={meta.color} stopOpacity={0.3} />
                        <stop offset="100%" stopColor={meta.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ash))" strokeOpacity={0.5} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: 'rgb(var(--fog))' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={[0.3, 1]}
                      tick={{ fontSize: 10, fill: 'rgb(var(--fog))' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${Math.round(v * 100)}%`}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null
                        return (
                          <GlassCard className="px-3 py-2">
                            <p className="text-xs text-fog mb-1">{label}</p>
                            {payload.map((entry, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                <span className="text-mono-sm text-pearl">{Math.round((entry.value as number) * 100)}%</span>
                                <span className="text-2xs text-fog">{entry.name === 'confidence' ? 'Confidence' : 'Accuracy'}</span>
                              </div>
                            ))}
                          </GlassCard>
                        )
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="confidence"
                      stroke={meta.color}
                      strokeWidth={2}
                      fill={`url(#gradient-${agentId})`}
                      name="confidence"
                    />
                    <Area
                      type="monotone"
                      dataKey="accuracy"
                      stroke="#10b981"
                      strokeWidth={2}
                      fillOpacity={0}
                      name="accuracy"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-ash">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-0.5 rounded" style={{ backgroundColor: meta.color }} />
                  <span className="text-sm text-mist">Confidence</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-0.5 bg-bull-500 rounded" />
                  <span className="text-sm text-mist">Accuracy</span>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Reasoning */}
          <motion.div variants={slideUpVariants}>
            <Card variant="default" padding="lg">
              <span className="text-label mb-4 block">Analysis Reasoning</span>
              <p className="text-cloud leading-relaxed">{displayData.reasoning}</p>
            </Card>
          </motion.div>

          {/* Key Factors & Uncertainties */}
          <div className="grid grid-cols-2 gap-6">
            <motion.div variants={slideUpVariants}>
              <Card variant="default" padding="lg">
                <div className="flex items-center gap-3 mb-5">
                  <span className="w-8 h-8 rounded-lg bg-bull-500/10 flex items-center justify-center">
                    <svg className="w-4 h-4 text-bull-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className="text-label">Key Factors</span>
                </div>
                <ul className="space-y-3">
                  {displayData.key_factors.map((factor: string, i: number) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.1, ...springs.gentle }}
                      className="flex items-start gap-3 text-body-sm"
                    >
                      <span className="text-bull-400 mt-0.5 font-bold">+</span>
                      <span className="text-cloud">{factor}</span>
                    </motion.li>
                  ))}
                </ul>
              </Card>
            </motion.div>

            <motion.div variants={slideUpVariants}>
              <Card variant="default" padding="lg">
                <div className="flex items-center gap-3 mb-5">
                  <span className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <svg className="w-4 h-4 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </span>
                  <span className="text-label">Uncertainties</span>
                </div>
                <ul className="space-y-3">
                  {displayData.uncertainties.map((unc: string, i: number) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.1, ...springs.gentle }}
                      className="flex items-start gap-3 text-body-sm"
                    >
                      <span className="text-amber-400 mt-0.5 font-bold">!</span>
                      <span className="text-cloud">{unc}</span>
                    </motion.li>
                  ))}
                </ul>
              </Card>
            </motion.div>
          </div>

          {/* Data Sources */}
          <motion.div variants={slideUpVariants}>
            <Card variant="default" padding="lg">
              <span className="text-label mb-5 block">Data Sources</span>
              <div className="flex gap-3 flex-wrap">
                {displayData.data_sources.map((source: string, i: number) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 + i * 0.05, ...springs.bouncy }}
                    className={cn(
                      'px-4 py-2 rounded-lg text-sm font-mono',
                      'bg-obsidian border border-ash text-mist',
                      'hover:border-amber-500/30 hover:text-pearl transition-colors'
                    )}
                  >
                    {source}
                  </motion.span>
                ))}
              </div>
            </Card>
          </motion.div>

          {/* Navigation */}
          <motion.div variants={slideUpVariants} className="flex justify-between pt-4">
            <Link to="/" className="btn btn-ghost">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Dashboard
            </Link>
            <Link to="/performance" className="btn btn-ghost">
              View All Performance
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          </motion.div>
        </>
      )}
    </motion.div>
  )
}
