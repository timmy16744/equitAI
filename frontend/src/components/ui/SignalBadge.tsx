import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

// ============================================
// NEO-BRUTALIST SIGNAL BADGE
// ============================================

type SignalType = 'bullish' | 'bearish' | 'neutral';
type BadgeSize = 'sm' | 'md' | 'lg';

interface SignalBadgeProps {
  signal: SignalType;
  size?: BadgeSize;
  showIcon?: boolean;
  animate?: boolean;
  className?: string;
}

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[9px] gap-1',
  md: 'px-3 py-1 text-[10px] gap-1.5',
  lg: 'px-4 py-1.5 text-xs gap-2',
};

const iconSizes: Record<BadgeSize, string> = {
  sm: 'w-2.5 h-2.5',
  md: 'w-3 h-3',
  lg: 'w-4 h-4',
};

const signalConfig: Record<SignalType, { bg: string; text: string; icon: JSX.Element }> = {
  bullish: {
    bg: 'bg-[rgb(236,253,245)]',
    text: 'text-[rgb(16,185,129)]',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
      </svg>
    ),
  },
  bearish: {
    bg: 'bg-[rgb(254,242,242)]',
    text: 'text-[rgb(239,68,68)]',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    ),
  },
  neutral: {
    bg: 'bg-[rgb(238,242,255)]',
    text: 'text-[rgb(99,102,241)]',
    icon: (
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
      </svg>
    ),
  },
};

export const SignalBadge: React.FC<SignalBadgeProps> = ({
  signal,
  size = 'md',
  showIcon = true,
  animate = true,
  className,
}) => {
  const config = signalConfig[signal];

  const content = (
    <>
      {showIcon && <span className={iconSizes[size]}>{config.icon}</span>}
      <span className="font-bold uppercase tracking-wider">{signal}</span>
    </>
  );

  const baseClasses = cn(
    'inline-flex items-center font-mono border-[2px] border-[rgb(15,15,15)]',
    config.bg,
    config.text,
    sizeClasses[size],
    className
  );

  if (animate) {
    return (
      <motion.span
        className={baseClasses}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
      >
        {content}
      </motion.span>
    );
  }

  return <span className={baseClasses}>{content}</span>;
};

// ============================================
// STATUS BADGE
// ============================================

type StatusType = 'active' | 'idle' | 'error' | 'warning' | 'success';

interface StatusBadgeProps {
  status: StatusType;
  label?: string;
  size?: BadgeSize;
  pulse?: boolean;
  className?: string;
}

const statusConfig: Record<StatusType, { bg: string; text: string; dot: string; label: string }> = {
  active: { bg: 'bg-[rgb(236,253,245)]', text: 'text-[rgb(16,185,129)]', dot: 'bg-[rgb(16,185,129)]', label: 'Active' },
  idle: { bg: 'bg-[rgb(241,245,249)]', text: 'text-[rgb(100,116,139)]', dot: 'bg-[rgb(100,116,139)]', label: 'Idle' },
  error: { bg: 'bg-[rgb(254,242,242)]', text: 'text-[rgb(239,68,68)]', dot: 'bg-[rgb(239,68,68)]', label: 'Error' },
  warning: { bg: 'bg-[rgb(255,251,235)]', text: 'text-[rgb(245,158,11)]', dot: 'bg-[rgb(245,158,11)]', label: 'Warning' },
  success: { bg: 'bg-[rgb(236,253,245)]', text: 'text-[rgb(16,185,129)]', dot: 'bg-[rgb(16,185,129)]', label: 'Success' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  size = 'sm',
  pulse = false,
  className,
}) => {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono border-[2px] border-[rgb(15,15,15)]',
        sizeClasses[size],
        config.bg,
        config.text,
        className
      )}
    >
      <span
        className={cn(
          'w-2 h-2 border border-[rgb(15,15,15)]',
          config.dot,
          pulse && (status === 'active' || status === 'error') && 'animate-pulse'
        )}
      />
      <span className="font-bold uppercase tracking-wider">{label || config.label}</span>
    </span>
  );
};

// ============================================
// AGENT BADGE
// ============================================

type AgentType = 'macro' | 'geo' | 'commodities' | 'sentiment' | 'fundamentals' | 'technical' | 'risk';

interface AgentBadgeProps {
  agent: AgentType;
  size?: BadgeSize;
  showDot?: boolean;
  className?: string;
}

const agentConfig: Record<AgentType, { bg: string; text: string; dot: string; label: string }> = {
  macro: { bg: 'bg-[rgb(255,251,235)]', text: 'text-[rgb(180,83,9)]', dot: 'bg-[rgb(245,158,11)]', label: 'Macro' },
  geo: { bg: 'bg-[rgb(239,246,255)]', text: 'text-[rgb(29,78,216)]', dot: 'bg-[rgb(59,130,246)]', label: 'Geo' },
  commodities: { bg: 'bg-[rgb(236,253,245)]', text: 'text-[rgb(4,120,87)]', dot: 'bg-[rgb(16,185,129)]', label: 'Cmdty' },
  sentiment: { bg: 'bg-[rgb(250,245,255)]', text: 'text-[rgb(126,34,206)]', dot: 'bg-[rgb(168,85,247)]', label: 'Sent' },
  fundamentals: { bg: 'bg-[rgb(236,254,255)]', text: 'text-[rgb(14,116,144)]', dot: 'bg-[rgb(6,182,212)]', label: 'Fund' },
  technical: { bg: 'bg-[rgb(253,242,248)]', text: 'text-[rgb(190,24,93)]', dot: 'bg-[rgb(236,72,153)]', label: 'Tech' },
  risk: { bg: 'bg-[rgb(254,242,242)]', text: 'text-[rgb(185,28,28)]', dot: 'bg-[rgb(239,68,68)]', label: 'Risk' },
};

export const AgentBadge: React.FC<AgentBadgeProps> = ({
  agent,
  size = 'sm',
  showDot = true,
  className,
}) => {
  const config = agentConfig[agent];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono border-[2px] border-[rgb(15,15,15)]',
        sizeClasses[size],
        config.bg,
        config.text,
        className
      )}
    >
      {showDot && <span className={cn('w-2 h-2 border border-[rgb(15,15,15)]', config.dot)} />}
      <span className="font-bold uppercase tracking-wider">{config.label}</span>
    </span>
  );
};

export default SignalBadge;
