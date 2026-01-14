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
  Legend,
} from 'recharts'

// Mock performance data
const mockAccuracyData = Array.from({ length: 12 }, (_, i) => ({
  month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
  macro: 0.65 + Math.random() * 0.2,
  technical: 0.55 + Math.random() * 0.2,
  sentiment: 0.60 + Math.random() * 0.2,
  overall: 0.62 + Math.random() * 0.15,
}))

const mockAgentComparison = [
  { agent: 'Macro', accuracy: 0.72, predictions: 156 },
  { agent: 'Geo', accuracy: 0.58, predictions: 89 },
  { agent: 'Cmdty', accuracy: 0.65, predictions: 134 },
  { agent: 'Sent', accuracy: 0.61, predictions: 245 },
  { agent: 'Fund', accuracy: 0.70, predictions: 52 },
  { agent: 'Tech', accuracy: 0.55, predictions: 312 },
  { agent: 'Risk', accuracy: 0.78, predictions: 198 },
]

export default function Performance() {
  return (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Performance Summary
        </h2>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-terminal-muted mb-1">Overall Accuracy</div>
            <div className="text-2xl font-mono text-accent-green">68.5%</div>
          </div>
          <div>
            <div className="text-xs text-terminal-muted mb-1">Total Predictions</div>
            <div className="text-2xl font-mono">1,186</div>
          </div>
          <div>
            <div className="text-xs text-terminal-muted mb-1">Best Agent</div>
            <div className="text-2xl font-mono">Risk</div>
          </div>
          <div>
            <div className="text-xs text-terminal-muted mb-1">Avg Confidence</div>
            <div className="text-2xl font-mono">72%</div>
          </div>
        </div>
      </div>

      {/* Accuracy Over Time */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Accuracy Trend (12M)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mockAccuracyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fill: '#808080' }}
                tickLine={false}
              />
              <YAxis
                domain={[0.4, 1]}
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
                formatter={(value: number) => [`${(value * 100).toFixed(1)}%`]}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="overall"
                stroke="#ff6b00"
                strokeWidth={2}
                dot={false}
                name="Overall"
              />
              <Line
                type="monotone"
                dataKey="macro"
                stroke="#0066ff"
                strokeWidth={1}
                dot={false}
                name="Macro"
              />
              <Line
                type="monotone"
                dataKey="technical"
                stroke="#00c853"
                strokeWidth={1}
                dot={false}
                name="Technical"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Agent Comparison */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Agent Accuracy Comparison
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mockAgentComparison} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis
                type="number"
                domain={[0, 1]}
                tick={{ fontSize: 10, fill: '#808080' }}
                tickLine={false}
                tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              />
              <YAxis
                type="category"
                dataKey="agent"
                tick={{ fontSize: 10, fill: '#808080' }}
                tickLine={false}
                width={50}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#141414',
                  border: '1px solid #2a2a2a',
                  borderRadius: '2px',
                  fontSize: '12px',
                }}
                formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, 'Accuracy']}
              />
              <Bar dataKey="accuracy" fill="#ff6b00" radius={[0, 2, 2, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Prediction Breakdown Table */}
      <div className="card p-4">
        <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
          Agent Statistics
        </h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Agent</th>
              <th>Accuracy</th>
              <th>Predictions</th>
              <th>Correct</th>
              <th>Weight</th>
            </tr>
          </thead>
          <tbody>
            {mockAgentComparison.map((agent) => (
              <tr key={agent.agent}>
                <td className="font-medium">{agent.agent}</td>
                <td className={agent.accuracy >= 0.65 ? 'data-positive' : 'data-neutral'}>
                  {(agent.accuracy * 100).toFixed(1)}%
                </td>
                <td>{agent.predictions}</td>
                <td>{Math.round(agent.predictions * agent.accuracy)}</td>
                <td>{(0.8 + agent.accuracy * 0.4).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
