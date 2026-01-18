import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { cn } from '../../lib/utils';
import { springs, pageVariants } from '../../lib/motion';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: DashboardIcon },
  { path: '/portfolio', label: 'Portfolio', icon: PortfolioIcon },
  { path: '/performance', label: 'Performance', icon: PerformanceIcon },
  { path: '/settings', label: 'Settings', icon: SettingsIcon },
];

const agentItems = [
  { id: 'macro_economics', label: 'MACRO', color: 'bg-[rgb(245,158,11)]' },
  { id: 'geopolitical', label: 'GEO', color: 'bg-[rgb(59,130,246)]' },
  { id: 'commodities', label: 'CMDTY', color: 'bg-[rgb(16,185,129)]' },
  { id: 'sentiment', label: 'SENT', color: 'bg-[rgb(168,85,247)]' },
  { id: 'fundamentals', label: 'FUND', color: 'bg-[rgb(6,182,212)]' },
  { id: 'technical', label: 'TECH', color: 'bg-[rgb(236,72,153)]' },
  { id: 'risk', label: 'RISK', color: 'bg-[rgb(239,68,68)]' },
];

// Icons - Bold stroke for brutalist style
function DashboardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function PortfolioIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v9l6.5 3.5" />
    </svg>
  );
}

function PerformanceIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" />
      <path d="M7 14l4-4 4 4 6-6" />
    </svg>
  );
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
    </svg>
  );
}

function LiveIndicator() {
  return (
    <span className="relative flex h-3 w-3">
      <motion.span
        className="absolute inline-flex h-full w-full rounded-full bg-[rgb(16,185,129)]"
        animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <span className="relative inline-flex rounded-full h-3 w-3 bg-[rgb(16,185,129)] border-2 border-[rgb(15,15,15)]" />
    </span>
  );
}

function Clock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="font-mono text-xs font-bold tracking-tight text-[rgb(15,15,15)] tabular-nums">
      {time.toLocaleTimeString('en-US', { hour12: false })}
    </div>
  );
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const { isConnected } = useWebSocket();

  return (
    <div className="min-h-screen flex flex-col bg-[rgb(249,246,241)]">
      {/* Header - Clean white with thick black border */}
      <header className="relative z-50 flex-shrink-0 bg-white border-b-[3px] border-[rgb(15,15,15)]">
        <div className="flex items-center justify-between px-6 h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-4 group">
            <motion.div
              className="relative"
              whileHover={{ x: -2, y: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={{ duration: 0.15 }}
            >
              <div className="w-12 h-12 bg-[rgb(6,182,212)] border-[3px] border-[rgb(15,15,15)] flex items-center justify-center shadow-[4px_4px_0_rgb(15,15,15)] group-hover:shadow-[6px_6px_0_rgb(15,15,15)] transition-shadow">
                <span className="font-['Bebas_Neue'] text-[rgb(15,15,15)] text-2xl tracking-wide">EQ</span>
              </div>
            </motion.div>
            <div className="flex flex-col">
              <span className="font-['Bebas_Neue'] text-[rgb(15,15,15)] text-2xl tracking-wider leading-none">
                EQUITIES AI
              </span>
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[rgb(120,120,120)]">
                Multi-Agent Analysis
              </span>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path}>
                  <motion.div
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider border-[2px] transition-all',
                      isActive
                        ? 'bg-[rgb(6,182,212)] border-[rgb(15,15,15)] text-[rgb(15,15,15)] shadow-[3px_3px_0_rgb(15,15,15)]'
                        : 'bg-white border-transparent text-[rgb(120,120,120)] hover:border-[rgb(15,15,15)] hover:text-[rgb(15,15,15)]'
                    )}
                    whileHover={!isActive ? { x: -1, y: -1 } : undefined}
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.1 }}
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </motion.div>
                </Link>
              );
            })}
          </nav>

          {/* Status area */}
          <div className="flex items-center gap-4">
            {/* Connection status */}
            <motion.div
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 border-[2px] border-[rgb(15,15,15)] font-mono text-[10px] font-bold uppercase tracking-wider',
                isConnected
                  ? 'bg-[rgb(236,253,245)] text-[rgb(16,185,129)]'
                  : 'bg-[rgb(254,242,242)] text-[rgb(239,68,68)]'
              )}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {isConnected ? (
                <>
                  <LiveIndicator />
                  <span>LIVE</span>
                </>
              ) : (
                <>
                  <span className="w-3 h-3 rounded-full bg-[rgb(239,68,68)] border-2 border-[rgb(15,15,15)]" />
                  <span>OFFLINE</span>
                </>
              )}
            </motion.div>

            {/* Clock */}
            <div className="px-3 py-1.5 bg-[rgb(15,15,15)] text-white">
              <Clock />
            </div>
          </div>
        </div>

        {/* Agent quick access bar */}
        <div className="flex items-center justify-between px-6 py-2 bg-[rgb(230,230,230)] border-t-[2px] border-[rgb(15,15,15)]">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
            Quick Access
          </span>
          <div className="flex items-center gap-2">
            {agentItems.map((agent) => {
              const isActive = location.pathname === `/agents/${agent.id}`;
              return (
                <Link key={agent.id} to={`/agents/${agent.id}`}>
                  <motion.div
                    className={cn(
                      'relative px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider border-[2px] transition-all',
                      isActive
                        ? 'bg-[rgb(20,20,20)] border-[rgb(15,15,15)] text-white shadow-[2px_2px_0_rgb(100,100,100)]'
                        : 'bg-white border-[rgb(15,15,15)] text-[rgb(120,120,120)] hover:text-[rgb(15,15,15)]'
                    )}
                    whileHover={!isActive ? { x: -1, y: -1, boxShadow: '2px 2px 0 rgb(15,15,15)' } : undefined}
                    whileTap={{ scale: 0.95 }}
                    transition={{ duration: 0.1 }}
                  >
                    {/* Color indicator */}
                    <span className={cn(
                      'absolute -top-1 -right-1 w-2 h-2 border border-[rgb(15,15,15)]',
                      agent.color
                    )} />
                    {agent.label}
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            className="min-h-full"
          >
            <div className="px-6 py-8 max-w-[1600px] mx-auto">
              {children}
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer - Minimal status bar */}
      <footer className="relative z-50 flex-shrink-0 flex items-center justify-between px-6 h-10 bg-white border-t-[3px] border-[rgb(15,15,15)]">
        <div className="flex items-center gap-4 font-mono text-[10px] font-bold uppercase tracking-wider text-[rgb(120,120,120)]">
          <span className="text-[rgb(15,15,15)]">v1.0.0</span>
          <span className="text-[rgb(200,200,200)]">|</span>
          <span>API: localhost:8001</span>
          <span className="text-[rgb(200,200,200)]">|</span>
          <span className="flex items-center gap-1.5">
            <span className={cn(
              'w-2 h-2 border border-[rgb(15,15,15)]',
              isConnected ? 'bg-[rgb(16,185,129)]' : 'bg-[rgb(239,68,68)]'
            )} />
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] font-bold text-[rgb(120,120,120)]">
          <span className="flex items-center gap-2">
            <kbd className="px-2 py-0.5 bg-[rgb(15,15,15)] text-white text-[9px]">?</kbd>
            <span>HELP</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
