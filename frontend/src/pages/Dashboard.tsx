import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { cn } from '../lib/utils';

// ============================================
// ANIMATION VARIANTS
// ============================================

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.2, 0, 0, 1],
    },
  },
};

// ============================================
// COLOR PALETTE - Refined & Cohesive
// ============================================

const colors = {
  ink: 'rgb(20,20,20)',
  graphite: 'rgb(45,45,45)',
  slate: 'rgb(120,120,120)',
  silver: 'rgb(180,180,180)',
  ash: 'rgb(230,230,230)',
  cream: 'rgb(249,246,241)',
  white: 'rgb(255,255,255)',
  // Semantic - Vibrant & Bold
  bull: 'rgb(16,185,129)',       // Vibrant emerald green
  bullLight: 'rgb(236,253,245)',
  bear: 'rgb(239,68,68)',        // Vibrant red
  bearLight: 'rgb(254,242,242)',
  neutral: 'rgb(99,102,241)',    // Vibrant indigo
  neutralLight: 'rgb(238,242,255)',
  // Accent
  accent: 'rgb(6,182,212)',      // Vibrant cyan
};

// ============================================
// TYPES & DATA
// ============================================

interface AgentStatus {
  agent_id: string;
  outlook: 'bearish' | 'neutral' | 'bullish';
  confidence: number;
  timestamp: string;
}

const mockAgentStatuses: AgentStatus[] = [
  { agent_id: 'macro_economics', outlook: 'bullish', confidence: 0.72, timestamp: new Date().toISOString() },
  { agent_id: 'geopolitical', outlook: 'neutral', confidence: 0.55, timestamp: new Date().toISOString() },
  { agent_id: 'commodities', outlook: 'bearish', confidence: 0.61, timestamp: new Date().toISOString() },
  { agent_id: 'sentiment', outlook: 'bullish', confidence: 0.68, timestamp: new Date().toISOString() },
  { agent_id: 'fundamentals', outlook: 'bullish', confidence: 0.75, timestamp: new Date().toISOString() },
  { agent_id: 'technical', outlook: 'neutral', confidence: 0.52, timestamp: new Date().toISOString() },
  { agent_id: 'risk', outlook: 'neutral', confidence: 0.65, timestamp: new Date().toISOString() },
];

const mockChartData = Array.from({ length: 14 }, (_, i) => ({
  date: new Date(Date.now() - (13 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  confidence: 0.5 + Math.random() * 0.35,
  bullish: Math.floor(2 + Math.random() * 4),
  bearish: Math.floor(1 + Math.random() * 3),
  neutral: Math.floor(1 + Math.random() * 3),
}));

// Activity data for the grid (last 52 weeks)
const activityData = Array.from({ length: 52 }, () =>
  Array.from({ length: 7 }, () => Math.floor(Math.random() * 5))
);

interface AgentMeta {
  name: string;
  shortName: string;
  description: string;
}

const agentMeta: Record<string, AgentMeta> = {
  macro_economics: { name: 'Macro Economics', shortName: 'MACRO', description: 'GDP, inflation, interest rates' },
  geopolitical: { name: 'Geopolitical', shortName: 'GEO', description: 'Global events & politics' },
  commodities: { name: 'Commodities', shortName: 'CMDTY', description: 'Oil, gold, materials' },
  sentiment: { name: 'Market Sentiment', shortName: 'SENT', description: 'News & social analysis' },
  fundamentals: { name: 'Fundamentals', shortName: 'FUND', description: 'Earnings & valuations' },
  technical: { name: 'Technical Analysis', shortName: 'TECH', description: 'Charts & indicators' },
  risk: { name: 'Risk Assessment', shortName: 'RISK', description: 'Volatility & drawdown' },
};

// ============================================
// HERO SECTION - Market Outlook
// ============================================

function MarketOutlookHero() {
  const { data: insight } = useQuery({
    queryKey: ['insights', 'latest'],
    queryFn: async () => {
      try {
        const res = await fetch('/api/insights/latest');
        if (!res.ok) return null;
        return res.json();
      } catch {
        return null;
      }
    },
    staleTime: 30000,
  });

  const outlook = (insight?.overall_outlook || 'bullish') as 'bullish' | 'bearish' | 'neutral';
  const confidence = insight?.confidence || 0.68;
  const confidencePercent = Math.round(confidence * 100);

  const bullishCount = mockAgentStatuses.filter(a => a.outlook === 'bullish').length;
  const bearishCount = mockAgentStatuses.filter(a => a.outlook === 'bearish').length;
  const neutralCount = mockAgentStatuses.filter(a => a.outlook === 'neutral').length;

  const outlookConfig = {
    bullish: { label: 'BULLISH', color: colors.bull },
    bearish: { label: 'BEARISH', color: colors.bear },
    neutral: { label: 'NEUTRAL', color: colors.neutral },
  };

  const current = outlookConfig[outlook];

  return (
    <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Outlook Card - Black background */}
      <div className="lg:col-span-5 p-8 bg-[rgb(20,20,20)] border-[4px] border-[rgb(20,20,20)]">
        <div className="flex flex-col h-full justify-between">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
              Market Outlook
            </span>
            <h1 className="font-['Bebas_Neue'] text-[4.5rem] lg:text-[6rem] leading-[0.85] text-white mt-2">
              {current.label}
            </h1>
          </div>
          <div className="flex items-end justify-between mt-8">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
                Confidence
              </span>
              <div className="font-mono text-4xl font-bold text-white">
                {confidencePercent}%
              </div>
            </div>
            <div className="w-32 h-3 bg-[rgb(60,60,60)] border border-[rgb(80,80,80)]">
              <motion.div
                className="h-full bg-white"
                initial={{ width: 0 }}
                animate={{ width: `${confidencePercent}%` }}
                transition={{ duration: 1, ease: [0.2, 0, 0, 1], delay: 0.3 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Agent Consensus */}
      <div className="lg:col-span-7 bg-white border-[3px] border-[rgb(20,20,20)] p-6">
        <div className="flex items-center justify-between mb-6">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
            Agent Consensus
          </span>
          <span className="font-mono text-[10px] font-bold text-[rgb(120,120,120)]">
            {mockAgentStatuses.length} AGENTS
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {/* Bullish */}
          <motion.div
            className="p-4 border-[2px] border-[rgb(20,20,20)]"
            style={{ backgroundColor: colors.bullLight }}
            whileHover={{ x: -2, y: -2, boxShadow: '4px 4px 0 rgb(20,20,20)' }}
            transition={{ duration: 0.15 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4" style={{ color: colors.bull }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              <span className="font-mono text-[10px] font-bold uppercase" style={{ color: colors.bull }}>Bullish</span>
            </div>
            <div className="font-['Bebas_Neue'] text-5xl" style={{ color: colors.bull }}>{bullishCount}</div>
          </motion.div>

          {/* Neutral */}
          <motion.div
            className="p-4 border-[2px] border-[rgb(20,20,20)]"
            style={{ backgroundColor: colors.neutralLight }}
            whileHover={{ x: -2, y: -2, boxShadow: '4px 4px 0 rgb(20,20,20)' }}
            transition={{ duration: 0.15 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4" style={{ color: colors.neutral }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
              </svg>
              <span className="font-mono text-[10px] font-bold uppercase" style={{ color: colors.neutral }}>Neutral</span>
            </div>
            <div className="font-['Bebas_Neue'] text-5xl" style={{ color: colors.neutral }}>{neutralCount}</div>
          </motion.div>

          {/* Bearish */}
          <motion.div
            className="p-4 border-[2px] border-[rgb(20,20,20)]"
            style={{ backgroundColor: colors.bearLight }}
            whileHover={{ x: -2, y: -2, boxShadow: '4px 4px 0 rgb(20,20,20)' }}
            transition={{ duration: 0.15 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-4 h-4" style={{ color: colors.bear }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
              <span className="font-mono text-[10px] font-bold uppercase" style={{ color: colors.bear }}>Bearish</span>
            </div>
            <div className="font-['Bebas_Neue'] text-5xl" style={{ color: colors.bear }}>{bearishCount}</div>
          </motion.div>
        </div>

        {/* Consensus bar */}
        <div className="h-5 flex border-[2px] border-[rgb(20,20,20)] overflow-hidden">
          <motion.div
            className="h-full"
            style={{ backgroundColor: colors.bull }}
            initial={{ width: 0 }}
            animate={{ width: `${(bullishCount / 7) * 100}%` }}
            transition={{ duration: 0.8, ease: [0.2, 0, 0, 1] }}
          />
          <motion.div
            className="h-full"
            style={{ backgroundColor: colors.neutral }}
            initial={{ width: 0 }}
            animate={{ width: `${(neutralCount / 7) * 100}%` }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.2, 0, 0, 1] }}
          />
          <motion.div
            className="h-full"
            style={{ backgroundColor: colors.bear }}
            initial={{ width: 0 }}
            animate={{ width: `${(bearishCount / 7) * 100}%` }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.2, 0, 0, 1] }}
          />
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// AGENT CARDS
// ============================================

function AgentCard({ status, index }: { status: AgentStatus; index: number }) {
  const meta = agentMeta[status.agent_id];
  const confidencePercent = Math.round(status.confidence * 100);

  const signalConfig = {
    bullish: { bg: colors.bullLight, text: colors.bull },
    bearish: { bg: colors.bearLight, text: colors.bear },
    neutral: { bg: colors.neutralLight, text: colors.neutral },
  };

  const signal = signalConfig[status.outlook];

  return (
    <Link to={`/agents/${status.agent_id}`}>
      <motion.div
        variants={itemVariants}
        whileHover={{ x: -3, y: -3 }}
        whileTap={{ scale: 0.98 }}
        className="bg-white border-[3px] border-[rgb(20,20,20)] p-5 cursor-pointer transition-shadow hover:shadow-[6px_6px_0_rgb(20,20,20)] relative"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
              {meta.shortName}
            </span>
            <h3 className="font-['Bebas_Neue'] text-xl text-[rgb(20,20,20)] leading-tight">
              {meta.name}
            </h3>
          </div>
          <span className="w-2 h-2 bg-[rgb(16,185,129)] border border-[rgb(20,20,20)]" />
        </div>

        {/* Signal Badge */}
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 border-[2px] border-[rgb(20,20,20)] mb-4"
          style={{ backgroundColor: signal.bg }}
        >
          <span className="font-mono text-[10px] font-bold uppercase" style={{ color: signal.text }}>
            {status.outlook}
          </span>
        </div>

        {/* Confidence */}
        <div className="flex items-end justify-between">
          <div>
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[rgb(120,120,120)]">
              Confidence
            </span>
            <div className="font-mono text-2xl font-bold" style={{ color: signal.text }}>
              {confidencePercent}%
            </div>
          </div>
          <div className="w-20 h-2 bg-[rgb(230,230,230)] border border-[rgb(20,20,20)]">
            <motion.div
              className="h-full bg-[rgb(20,20,20)]"
              initial={{ width: 0 }}
              animate={{ width: `${confidencePercent}%` }}
              transition={{ duration: 0.8, delay: index * 0.05, ease: [0.2, 0, 0, 1] }}
            />
          </div>
        </div>

        {/* Description */}
        <p className="font-mono text-[10px] text-[rgb(120,120,120)] mt-3 line-clamp-1">
          {meta.description}
        </p>
      </motion.div>
    </Link>
  );
}

// ============================================
// CHARTS
// ============================================

function ConfidenceChart() {
  return (
    <motion.div variants={itemVariants} className="bg-white border-[3px] border-[rgb(20,20,20)] p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
            Confidence Trend
          </span>
          <h3 className="font-['Bebas_Neue'] text-2xl text-[rgb(20,20,20)]">14 Day History</h3>
        </div>
        <div className="px-3 py-1 bg-[rgb(20,20,20)] text-white font-mono text-[10px] font-bold">
          LIVE
        </div>
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={mockChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="confidenceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(20,20,20)" stopOpacity={0.15} />
                <stop offset="100%" stopColor="rgb(20,20,20)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgb(230,230,230)" strokeWidth={1} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'rgb(120,120,120)', fontFamily: 'Space Mono' }}
              tickLine={false}
              axisLine={{ stroke: 'rgb(20,20,20)', strokeWidth: 2 }}
              dy={10}
            />
            <YAxis
              domain={[0.3, 1]}
              tick={{ fontSize: 10, fill: 'rgb(120,120,120)', fontFamily: 'Space Mono' }}
              tickLine={false}
              axisLine={{ stroke: 'rgb(20,20,20)', strokeWidth: 2 }}
              tickFormatter={(v) => `${Math.round(v * 100)}%`}
              dx={-10}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '3px solid rgb(20,20,20)',
                boxShadow: '4px 4px 0 rgb(20,20,20)',
                fontFamily: 'Space Mono',
                fontSize: 12,
              }}
              formatter={(value: number) => [`${Math.round(value * 100)}%`, 'Confidence']}
            />
            <Area
              type="monotone"
              dataKey="confidence"
              stroke="rgb(20,20,20)"
              strokeWidth={2}
              fill="url(#confidenceGradient)"
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

function ConsensusChart() {
  return (
    <motion.div variants={itemVariants} className="bg-white border-[3px] border-[rgb(20,20,20)] p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
            Signal Distribution
          </span>
          <h3 className="font-['Bebas_Neue'] text-2xl text-[rgb(20,20,20)]">Agent History</h3>
        </div>
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={mockChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="rgb(230,230,230)" strokeWidth={1} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'rgb(120,120,120)', fontFamily: 'Space Mono' }}
              tickLine={false}
              axisLine={{ stroke: 'rgb(20,20,20)', strokeWidth: 2 }}
              dy={10}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'rgb(120,120,120)', fontFamily: 'Space Mono' }}
              tickLine={false}
              axisLine={{ stroke: 'rgb(20,20,20)', strokeWidth: 2 }}
              dx={-10}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '3px solid rgb(20,20,20)',
                boxShadow: '4px 4px 0 rgb(20,20,20)',
                fontFamily: 'Space Mono',
                fontSize: 12,
              }}
            />
            <Bar dataKey="bullish" stackId="a" fill={colors.bull} />
            <Bar dataKey="neutral" stackId="a" fill={colors.neutral} />
            <Bar dataKey="bearish" stackId="a" fill={colors.bear} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t-[2px] border-[rgb(230,230,230)]">
        {[
          { color: colors.bull, label: 'Bullish' },
          { color: colors.neutral, label: 'Neutral' },
          { color: colors.bear, label: 'Bearish' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <span className="w-4 h-4 border-[2px] border-[rgb(20,20,20)]" style={{ backgroundColor: item.color }} />
            <span className="font-mono text-[10px] font-bold uppercase text-[rgb(120,120,120)]">{item.label}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ============================================
// ACTIVITY GRID - Monochromatic
// ============================================

function ActivityGrid() {
  const levels = [
    'bg-[rgb(230,230,230)]',
    'bg-[rgb(167,243,208)]',  // Light emerald
    'bg-[rgb(52,211,153)]',   // Medium emerald
    'bg-[rgb(16,185,129)]',   // Vibrant emerald
    'bg-[rgb(5,150,105)]',    // Deep emerald
  ];

  return (
    <motion.div variants={itemVariants} className="bg-white border-[3px] border-[rgb(20,20,20)] p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
            Analysis Activity
          </span>
          <h3 className="font-['Bebas_Neue'] text-2xl text-[rgb(20,20,20)]">52 Week Overview</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] text-[rgb(120,120,120)]">Less</span>
          {levels.map((level, i) => (
            <span key={i} className={cn('w-3 h-3 border border-[rgb(20,20,20)] border-opacity-30', level)} />
          ))}
          <span className="font-mono text-[9px] text-[rgb(120,120,120)]">More</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="flex gap-[3px] min-w-max">
          {activityData.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-[3px]">
              {week.map((level, dayIndex) => (
                <motion.div
                  key={dayIndex}
                  className={cn('w-3 h-3 border border-[rgb(20,20,20)] border-opacity-10', levels[level])}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.15, delay: weekIndex * 0.008 + dayIndex * 0.003 }}
                  whileHover={{ scale: 1.4 }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// QUICK ACTIONS - Black accent
// ============================================

function QuickActions() {
  return (
    <motion.div variants={itemVariants} className="bg-[rgb(20,20,20)] border-[3px] border-[rgb(20,20,20)] p-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
            Quick Actions
          </span>
          <h3 className="font-['Bebas_Neue'] text-2xl text-white">Run Analysis</h3>
        </div>
        <div className="flex gap-3">
          <motion.button
            whileHover={{ x: -2, y: -2 }}
            whileTap={{ scale: 0.95 }}
            className="px-6 py-3 bg-white border-[3px] border-white font-mono text-xs font-bold uppercase tracking-wider text-[rgb(20,20,20)] shadow-[4px_4px_0_rgb(80,80,80)] hover:shadow-[6px_6px_0_rgb(80,80,80)] transition-shadow"
            onClick={() => fetch('/api/analyze', { method: 'POST' })}
          >
            Start Analysis
          </motion.button>
          <motion.button
            whileHover={{ x: -2, y: -2 }}
            whileTap={{ scale: 0.95 }}
            className="px-6 py-3 bg-transparent border-[3px] border-[rgb(80,80,80)] font-mono text-xs font-bold uppercase tracking-wider text-[rgb(180,180,180)] hover:border-white hover:text-white transition-colors"
          >
            Export Report
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// MAIN DASHBOARD
// ============================================

export default function Dashboard() {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Hero - Market Outlook */}
      <MarketOutlookHero />

      {/* Agent Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[rgb(120,120,120)]">
              Agent Status
            </span>
            <h2 className="font-['Bebas_Neue'] text-3xl text-[rgb(20,20,20)]">
              {mockAgentStatuses.length} Active Agents
            </h2>
          </div>
          <Link
            to="/settings"
            className="flex items-center gap-2 px-4 py-2 bg-white border-[2px] border-[rgb(20,20,20)] font-mono text-[10px] font-bold uppercase tracking-wider text-[rgb(20,20,20)] hover:shadow-[3px_3px_0_rgb(20,20,20)] transition-shadow"
          >
            Configure
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {/* Responsive grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {mockAgentStatuses.map((status, index) => (
            <AgentCard key={status.agent_id} status={status} index={index} />
          ))}
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ConfidenceChart />
        <ConsensusChart />
      </section>

      {/* Activity Grid */}
      <ActivityGrid />

      {/* Quick Actions */}
      <QuickActions />
    </motion.div>
  );
}
