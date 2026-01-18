import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '../../lib/utils';
import { springs, hoverEffects } from '../../lib/motion';

// ============================================
// CARD VARIANTS
// ============================================

type CardVariant = 'default' | 'glass' | 'elevated' | 'interactive' | 'data' | 'agent';

type AgentType = 'macro' | 'geo' | 'commodities' | 'sentiment' | 'fundamentals' | 'technical' | 'risk';

interface CardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  variant?: CardVariant;
  agent?: AgentType;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  hover?: boolean;
  children: React.ReactNode;
}

const paddingClasses = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
  xl: 'p-8',
};

const agentColorMap: Record<AgentType, string> = {
  macro: 'card-agent-macro',
  geo: 'card-agent-geo',
  commodities: 'card-agent-commodities',
  sentiment: 'card-agent-sentiment',
  fundamentals: 'card-agent-fundamentals',
  technical: 'card-agent-technical',
  risk: 'card-agent-risk',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'default', agent, padding = 'md', hover = false, className, children, ...props }, ref) => {
    const variantClass = variant === 'agent' && agent
      ? `card-agent ${agentColorMap[agent]}`
      : {
          default: 'card',
          glass: 'card-glass',
          elevated: 'card-elevated',
          interactive: 'card-interactive',
          data: 'card-data',
          agent: 'card-agent',
        }[variant];

    const isInteractive = variant === 'interactive' || variant === 'agent' || hover;

    return (
      <motion.div
        ref={ref}
        className={cn(variantClass, paddingClasses[padding], className)}
        whileHover={isInteractive ? hoverEffects.lift : undefined}
        whileTap={isInteractive ? { scale: 0.99 } : undefined}
        transition={springs.snappy}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

Card.displayName = 'Card';

// ============================================
// GLASS CARD
// ============================================

interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  blur?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ blur = 'md', className, children, ...props }, ref) => {
    const blurClass = {
      sm: 'backdrop-blur-sm',
      md: 'backdrop-blur-glass',
      lg: 'backdrop-blur-xl',
    }[blur];

    return (
      <motion.div
        ref={ref}
        className={cn(
          'bg-obsidian/75',
          blurClass,
          'saturate-150',
          'border border-white/5',
          'rounded-lg',
          'shadow-glass',
          className
        )}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

GlassCard.displayName = 'GlassCard';

// ============================================
// METRIC CARD - For KPIs and stats
// ============================================

interface MetricCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  label: string;
  value: string | number;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  accentColor?: 'amber' | 'bull' | 'bear' | 'neutral';
  children?: React.ReactNode;
}

export const MetricCard = React.forwardRef<HTMLDivElement, MetricCardProps>(
  ({ label, value, trend, trendValue, accentColor = 'amber', className, children, ...props }, ref) => {
    const accentBorderColor = {
      amber: 'border-l-amber-500',
      bull: 'border-l-bull-500',
      bear: 'border-l-bear-500',
      neutral: 'border-l-neutral-500',
    }[accentColor];

    const trendColor = {
      up: 'text-bull-400',
      down: 'text-bear-400',
      neutral: 'text-fog',
    }[trend || 'neutral'];

    const TrendIcon = {
      up: () => (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      ),
      down: () => (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      ),
      neutral: () => (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
        </svg>
      ),
    };

    const CurrentTrendIcon = trend ? TrendIcon[trend] : null;

    return (
      <motion.div
        ref={ref}
        className={cn(
          'card-data',
          accentBorderColor,
          'p-4',
          className
        )}
        whileHover={hoverEffects.lift}
        transition={springs.snappy}
        {...props}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-label mb-1">{label}</p>
            <p className="text-mono-lg text-pearl">{value}</p>
          </div>
          {trend && trendValue && (
            <div className={cn('flex items-center gap-1', trendColor)}>
              {CurrentTrendIcon && <CurrentTrendIcon />}
              <span className="text-mono-xs">{trendValue}</span>
            </div>
          )}
        </div>
        {children}
      </motion.div>
    );
  }
);

MetricCard.displayName = 'MetricCard';

// ============================================
// STATUS CARD - For agent status
// ============================================

interface StatusCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  agent: AgentType;
  name: string;
  signal: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  status?: 'active' | 'idle' | 'error';
  onClick?: () => void;
}

const agentIcons: Record<AgentType, React.ReactNode> = {
  macro: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
    </svg>
  ),
  geo: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
    </svg>
  ),
  commodities: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
    </svg>
  ),
  sentiment: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" />
    </svg>
  ),
  fundamentals: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  ),
  technical: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
    </svg>
  ),
  risk: (
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  ),
};

const agentNames: Record<AgentType, string> = {
  macro: 'Macro Economics',
  geo: 'Geopolitical',
  commodities: 'Commodities',
  sentiment: 'Market Sentiment',
  fundamentals: 'Fundamentals',
  technical: 'Technical Analysis',
  risk: 'Risk Assessment',
};

export const StatusCard = React.forwardRef<HTMLDivElement, StatusCardProps>(
  ({ agent, name, signal, confidence, status = 'active', onClick, className, ...props }, ref) => {
    const signalClass = {
      bullish: 'signal-bullish',
      bearish: 'signal-bearish',
      neutral: 'signal-neutral',
    }[signal];

    const statusClass = {
      active: 'status-active',
      idle: 'status-idle',
      error: 'status-error',
    }[status];

    const confidenceColor =
      confidence >= 70 ? 'text-bull-400' :
      confidence >= 40 ? 'text-amber-400' :
      'text-bear-400';

    return (
      <motion.div
        ref={ref}
        className={cn(
          'card-agent',
          agentColorMap[agent],
          'p-5 cursor-pointer',
          className
        )}
        onClick={onClick}
        whileHover={{ y: -6, transition: springs.snappy }}
        whileTap={{ scale: 0.98 }}
        {...props}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-mist">{agentIcons[agent]}</div>
            <div>
              <h3 className="text-sm font-medium text-pearl">{name || agentNames[agent]}</h3>
              <p className="text-2xs uppercase tracking-wider text-fog mt-0.5">
                {agent.toUpperCase()}
              </p>
            </div>
          </div>
          <span className={cn('status-dot', statusClass)} />
        </div>

        {/* Signal & Confidence */}
        <div className="flex items-center justify-between">
          <span className={cn('signal', signalClass)}>
            {signal}
          </span>
          <div className="text-right">
            <span className={cn('text-mono-lg', confidenceColor)}>
              {confidence}%
            </span>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="mt-4">
          <div className="progress-bar">
            <motion.div
              className={cn(
                'progress-fill',
                signal === 'bullish' ? 'progress-fill-bull' :
                signal === 'bearish' ? 'progress-fill-bear' :
                'progress-fill-neutral'
              )}
              initial={{ width: 0 }}
              animate={{ width: `${confidence}%` }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>
      </motion.div>
    );
  }
);

StatusCard.displayName = 'StatusCard';

export default Card;
