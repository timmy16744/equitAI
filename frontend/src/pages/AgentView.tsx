import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { clsx } from 'clsx'

const agentInfo: Record<string, { name: string; description: string }> = {
  macro_economics: {
    name: 'Macro Economics Agent',
    description: 'Analyzes GDP, inflation, unemployment, and Fed policy',
  },
  geopolitical: {
    name: 'Geopolitical Agent',
    description: 'Processes global news, political events, and trade relations',
  },
  commodities: {
    name: 'Commodities Agent',
    description: 'Tracks oil, metals, and agricultural commodity prices',
  },
  sentiment: {
    name: 'Sentiment Agent',
    description: 'Analyzes market sentiment from news and social media',
  },
  fundamentals: {
    name: 'Fundamentals Agent',
    description: 'Evaluates company financials and sector valuations',
  },
  technical: {
    name: 'Technical Agent',
    description: 'Pattern recognition and momentum indicators',
  },
  risk: {
    name: 'Risk Management Agent',
    description: 'Portfolio risk assessment with veto power',
  },
}

export default function AgentView() {
  const { agentId } = useParams<{ agentId: string }>()
  const info = agentInfo[agentId || ''] || { name: 'Unknown Agent', description: '' }

  const { data, isLoading, error } = useQuery({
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-terminal-muted">Loading agent data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card p-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-lg font-medium mb-1">{info.name}</h1>
            <p className="text-sm text-terminal-muted">{info.description}</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => fetch(`/api/agents/${agentId}/run`, { method: 'POST' })}
          >
            Run Analysis
          </button>
        </div>
      </div>

      {!data ? (
        <div className="card p-8 text-center">
          <p className="text-terminal-muted mb-4">No analysis data available yet.</p>
          <button
            className="btn btn-primary"
            onClick={() => fetch(`/api/agents/${agentId}/run`, { method: 'POST' })}
          >
            Run First Analysis
          </button>
        </div>
      ) : (
        <>
          {/* Forecast Summary */}
          <div className="card p-4">
            <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-4">
              Latest Forecast
            </h2>
            <div className="grid grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-terminal-muted mb-1">Outlook</div>
                <div
                  className={clsx(
                    'text-xl font-mono font-bold',
                    data.outlook === 'bullish' && 'text-accent-green',
                    data.outlook === 'bearish' && 'text-accent-red',
                    data.outlook === 'neutral' && 'text-terminal-text'
                  )}
                >
                  {data.outlook?.toUpperCase() || 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-xs text-terminal-muted mb-1">Confidence</div>
                <div className="text-xl font-mono">
                  {data.confidence ? `${(data.confidence * 100).toFixed(0)}%` : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-xs text-terminal-muted mb-1">Timeframe</div>
                <div className="text-xl font-mono">{data.timeframe || 'N/A'}</div>
              </div>
              <div>
                <div className="text-xs text-terminal-muted mb-1">Updated</div>
                <div className="text-sm font-mono">
                  {data.timestamp
                    ? new Date(data.timestamp).toLocaleString()
                    : 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Reasoning */}
          <div className="card p-4">
            <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-3">
              Analysis Reasoning
            </h2>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {data.reasoning || 'No reasoning provided.'}
            </p>
          </div>

          {/* Key Factors & Uncertainties */}
          <div className="grid grid-cols-2 gap-4">
            <div className="card p-4">
              <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-3">
                Key Factors
              </h2>
              <ul className="space-y-2">
                {(data.key_factors || []).map((factor: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-accent-green">+</span>
                    <span>{factor}</span>
                  </li>
                ))}
                {(!data.key_factors || data.key_factors.length === 0) && (
                  <li className="text-terminal-muted text-sm">No factors listed</li>
                )}
              </ul>
            </div>
            <div className="card p-4">
              <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-3">
                Uncertainties
              </h2>
              <ul className="space-y-2">
                {(data.uncertainties || []).map((unc: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-accent-yellow">!</span>
                    <span>{unc}</span>
                  </li>
                ))}
                {(!data.uncertainties || data.uncertainties.length === 0) && (
                  <li className="text-terminal-muted text-sm">No uncertainties listed</li>
                )}
              </ul>
            </div>
          </div>

          {/* Data Sources */}
          <div className="card p-4">
            <h2 className="text-xs text-terminal-muted uppercase tracking-wider mb-3">
              Data Sources
            </h2>
            <div className="flex gap-2 flex-wrap">
              {(data.data_sources || []).map((source: string, i: number) => (
                <span
                  key={i}
                  className="px-2 py-1 bg-terminal-border text-xs font-mono rounded-sm"
                >
                  {source}
                </span>
              ))}
              {(!data.data_sources || data.data_sources.length === 0) && (
                <span className="text-terminal-muted text-sm">No sources listed</span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
