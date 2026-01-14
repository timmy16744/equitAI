import { Link, useLocation } from 'react-router-dom'
import { clsx } from 'clsx'
import { useWebSocket } from '../../hooks/useWebSocket'

interface LayoutProps {
  children: React.ReactNode
}

const navItems = [
  { path: '/', label: 'Dashboard', shortcut: 'D' },
  { path: '/portfolio', label: 'Portfolio', shortcut: 'P' },
  { path: '/performance', label: 'Performance', shortcut: 'F' },
  { path: '/settings', label: 'Settings', shortcut: 'S' },
]

const agentItems = [
  { id: 'macro_economics', label: 'MACRO' },
  { id: 'geopolitical', label: 'GEO' },
  { id: 'commodities', label: 'CMDTY' },
  { id: 'sentiment', label: 'SENT' },
  { id: 'fundamentals', label: 'FUND' },
  { id: 'technical', label: 'TECH' },
  { id: 'risk', label: 'RISK' },
]

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const { isConnected } = useWebSocket()

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header Bar */}
      <header className="bg-terminal-surface border-b border-terminal-border">
        <div className="flex items-center justify-between px-4 h-10">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <span className="text-accent-orange font-mono font-bold text-lg tracking-tight">
              EQAI
            </span>
            <span className="text-terminal-muted text-xs">
              Equities Analysis Platform
            </span>
          </div>

          {/* Status */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs">
              <span
                className={clsx(
                  'status-dot',
                  isConnected ? 'status-active' : 'status-error'
                )}
              />
              <span className="text-terminal-muted">
                {isConnected ? 'LIVE' : 'DISCONNECTED'}
              </span>
            </div>
            <span className="text-terminal-muted text-xs font-mono">
              {new Date().toLocaleTimeString()}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-1 px-4 h-8 border-t border-terminal-border">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={clsx(
                'px-3 py-1 text-xs font-medium transition-colors',
                location.pathname === item.path
                  ? 'bg-accent-orange text-white'
                  : 'text-terminal-muted hover:text-terminal-text hover:bg-terminal-border'
              )}
            >
              <span className="mr-1 text-2xs opacity-50">{item.shortcut}</span>
              {item.label}
            </Link>
          ))}

          <div className="w-px h-4 bg-terminal-border mx-2" />

          {/* Agent Links */}
          {agentItems.map((agent) => (
            <Link
              key={agent.id}
              to={`/agents/${agent.id}`}
              className={clsx(
                'px-2 py-1 text-2xs font-mono transition-colors',
                location.pathname === `/agents/${agent.id}`
                  ? 'bg-accent-blue text-white'
                  : 'text-terminal-muted hover:text-terminal-text hover:bg-terminal-border'
              )}
            >
              {agent.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4">
        {children}
      </main>

      {/* Footer Status Bar */}
      <footer className="bg-terminal-surface border-t border-terminal-border h-6 px-4 flex items-center justify-between text-2xs text-terminal-muted font-mono">
        <div className="flex items-center gap-4">
          <span>v1.0.0</span>
          <span>|</span>
          <span>API: localhost:8000</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Press ? for help</span>
        </div>
      </footer>
    </div>
  )
}
