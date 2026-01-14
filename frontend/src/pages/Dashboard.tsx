import { useQuery } from '@tanstack/react-query'
import { clsx } from 'clsx'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface AgentStatus {
  agent_id: string
  outlook: 'bearish' | 'neutral' | 'bullish'
  confidence: number
  timestamp: string
}

interface InsightData {
  overall_outlook: string
  confidence: number
  timestamp: string
  agent_outputs: Record<string, unknown>
}

// Mock data for demo
const mockAgentStatuses: AgentStatus[] = [
  { agent_id: 'macro_economics', outlook: 'bullish', confidence: 0.72, timestamp: new Date().toISOString() },
  { agent_id: 'geopolitical', outlook: 'neutral', confidence: 0.55, timestamp: new Date().toISOString() },
  { agent_id: 'commodities', outlook: 'bearish', confidence: 0.61, timestamp: new Date().toISOString() },
  { agent_id: 'sentiment', outlook: 'bullish', confidence: 0.68, timestamp: new Date().toISOString() },
  { agent_id: 'fundamentals', outlook: 'bullish', confidence: 0.75, timestamp: new Date().toISOString() },
  { agent_id: 'technical', outlook: 'neutral', confidence: 0.52, timestamp: new Date().toISOString() },
  { agent_id: 'risk', outlook: 'neutral', confidence: 0.65, timestamp: new Date().toISOString() },
]

const mockChartData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toLocaleDateString(),
  confidence: 0.5 + Math.random() * 0.3,
  bullish: Math.floor(3 + Math.random() * 3),
  bearish: Math.floor(1 + Math.random() * 2),
}))

function OutlookBadge({ outlook }: { outlook: string }) {
  return (
    <span
      className={clsx(
        'px-2 py-0.5 text-xs font-mono font-medium rounded-sm',
        outlook === 'bullish' && 'bg-accent-green/20 text-accent-green',
        outlook === 'bearish' && 'bg-accent-red/20 text-accent-red',
        outlook === 'neutral' && 'bg-terminal-border text-terminal-muted'
      )}
    >
      {outlook.toUpperCase()}
    </span>
  )
}

function AgentCard({ status }: { status: AgentStatus }) {
  const agentNames: Record<string, string> = {
    macro_economics: 'Macro Economics',
    geopolitical: 'Geopolitical',
    commodities: 'Commodities',
    sentiment: 'Sentiment',
    fundamentals: 'Fundamentals',
    technical: 'Technical',
    risk: 'Risk Mgmt',
  }

  return (
    <div className="card p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-terminal-muted uppercase tracking-wider">
          {agentNames[status.agent_id] || status.agent_id}
        </span>
        <span className="status-dot status-active" />
      </div>
      <div className="flex items-center justify-between">
        <OutlookBadge outlook={status.outlook} />
        <span className="font-mono text-sm">
          {(status.confidence * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  // In real implementation, this would fetch from API
  const { data: insight } = useQuery({
    queryKey: ['insights', 'latest'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/insights/latest')
        if (!res.ok) return null
        return res.json()
      } catch {
        return null
      }
    },
    staleTime: 30000,
  })

  const aggregatedOutlook = insight?.overall_outlook || 'neutral'
  const aggregatedConfidence = insight?.confidence || 0.65

  return (
    <div className="space-y-4">
      {/* Main Outlook Panel */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-terminal-muted text-xs uppercase tracking-wider mb-2">
              Aggregated Market Outlook
            </h2>
            <div className="flex items-center gap-4">
              <span
                className={clsx(
                  'text-4xl font-bold font-mono',
                  aggregatedOutlook === 'bullish' && 'text-accent-green',
                  aggregatedOutlook === 'bearish' && 'text-accent-red',
                  aggregatedOutlook === 'neutral' && 'text-terminal-text'
                )}
              >
                {aggregatedOutlook.toUpperCase()}
              </span>
              <div className="text-right">
                <div className="text-2xl font-mono">
                  {(aggregatedConfidence * 100).toFixed(0)}%
                </div>
                <div className="text-xs text-terminal-muted">confidence</div>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-terminal-muted mb-1">Last Updated</div>
            <div className="font-mono text-sm">
              {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* Agent Status Grid */}
      <div>
        <h3 className="text-xs text-terminal-muted uppercase tracking-wider mb-3">
          Agent Status
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {mockAgentStatuses.map((status) => (
            <AgentCard key={status.agent_id} status={status} />
          ))}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Confidence Trend */}
        <div className="card p-4">
          <h3 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
            Confidence Trend (30D)
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: '#808080' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0.3, 1]}
                  tick={{ fontSize: 10, fill: '#808080' }}
                  tickLine={false}
                  tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141414',
                    border: '1px solid #2a2a2a',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Confidence']}
                />
                <Line
                  type="monotone"
                  dataKey="confidence"
                  stroke="#ff6b00"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Agent Agreement */}
        <div className="card p-4">
          <h3 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
            Agent Consensus (30D)
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: '#808080' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#808080' }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141414',
                    border: '1px solid #2a2a2a',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="bullish"
                  stroke="#00c853"
                  strokeWidth={2}
                  dot={false}
                  name="Bullish Agents"
                />
                <Line
                  type="monotone"
                  dataKey="bearish"
                  stroke="#ff1744"
                  strokeWidth={2}
                  dot={false}
                  name="Bearish Agents"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs text-terminal-muted uppercase tracking-wider mb-1">
              Quick Actions
            </h3>
            <p className="text-xs text-terminal-muted">
              Trigger analysis or view detailed reports
            </p>
          </div>
          <div className="flex gap-2">
            <button
              className="btn btn-primary"
              onClick={() => fetch('/api/analyze', { method: 'POST' })}
            >
              Run Full Analysis
            </button>
            <button className="btn btn-secondary">Export Report</button>
          </div>
        </div>
      </div>
    </div>
  )
}
