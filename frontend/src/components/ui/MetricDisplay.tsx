import React, { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';
import { cn } from '../../lib/utils';

// ============================================
// ANIMATED NUMBER COUNTER
// ============================================

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  duration = 1.2,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}) => {
  const spring = useSpring(0, {
    stiffness: 100,
    damping: 30,
    duration: duration * 1000,
  });

  const display = useTransform(spring, (current) =>
    `${prefix}${current.toFixed(decimals)}${suffix}`
  );

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.span className={className}>
      {display}
    </motion.span>
  );
};

// ============================================
// METRIC DISPLAY
// ============================================

type MetricSize = 'sm' | 'md' | 'lg' | 'xl';
type TrendDirection = 'up' | 'down' | 'neutral';

interface MetricDisplayProps {
  value: string | number;
  label?: string;
  sublabel?: string;
  trend?: TrendDirection;
  trendValue?: string;
  size?: MetricSize;
  animate?: boolean;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  color?: 'default' | 'bull' | 'bear' | 'amber' | 'neutral';
  className?: string;
}

const sizeClasses: Record<MetricSize, { value: string; label: string; trend: string }> = {
  sm: {
    value: 'text-xl font-semibold tracking-tight',
    label: 'text-2xs uppercase tracking-wider',
    trend: 'text-xs',
  },
  md: {
    value: 'text-2xl font-semibold tracking-tight',
    label: 'text-xs uppercase tracking-wider',
    trend: 'text-sm',
  },
  lg: {
    value: 'text-mono-lg',
    label: 'text-label',
    trend: 'text-sm',
  },
  xl: {
    value: 'text-mono-xl',
    label: 'text-label',
    trend: 'text-base',
  },
};

const colorClasses: Record<string, string> = {
  default: 'text-pearl',
  bull: 'text-bull-400',
  bear: 'text-bear-400',
  amber: 'text-amber-400',
  neutral: 'text-neutral-400',
};

const TrendIcon: Record<TrendDirection, React.FC<{ className?: string }>> = {
  up: ({ className }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
    </svg>
  ),
  down: ({ className }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
    </svg>
  ),
  neutral: ({ className }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 12h14" />
    </svg>
  ),
};

export const MetricDisplay: React.FC<MetricDisplayProps> = ({
  value,
  label,
  sublabel,
  trend,
  trendValue,
  size = 'md',
  animate = true,
  decimals = 0,
  prefix = '',
  suffix = '',
  color = 'default',
  className,
}) => {
  const { value: valueClass, label: labelClass, trend: trendClass } = sizeClasses[size];
  const valueColor = colorClasses[color];

  const trendColor = trend === 'up' ? 'text-bull-400' : trend === 'down' ? 'text-bear-400' : 'text-fog';
  const CurrentTrendIcon = trend ? TrendIcon[trend] : null;

  const isNumeric = typeof value === 'number';

  return (
    <div className={cn('flex flex-col', className)}>
      {/* Label */}
      {label && (
        <span className={cn(labelClass, 'text-fog mb-1.5')}>{label}</span>
      )}

      {/* Value Row */}
      <div className="flex items-baseline gap-3">
        {/* Main Value */}
        {isNumeric && animate ? (
          <AnimatedNumber
            value={value}
            decimals={decimals}
            prefix={prefix}
            suffix={suffix}
            className={cn(valueClass, valueColor)}
          />
        ) : (
          <span className={cn(valueClass, valueColor)}>
            {prefix}{value}{suffix}
          </span>
        )}

        {/* Trend */}
        {trend && trendValue && (
          <motion.div
            className={cn('flex items-center gap-1', trendColor)}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          >
            {CurrentTrendIcon && <CurrentTrendIcon className="w-3 h-3" />}
            <span className={cn(trendClass, 'font-medium')}>{trendValue}</span>
          </motion.div>
        )}
      </div>

      {/* Sublabel */}
      {sublabel && (
        <span className="text-body-sm mt-1">{sublabel}</span>
      )}
    </div>
  );
};

// ============================================
// COMPACT METRIC
// ============================================

interface CompactMetricProps {
  label: string;
  value: string | number;
  color?: 'default' | 'bull' | 'bear' | 'amber';
}

export const CompactMetric: React.FC<CompactMetricProps> = ({
  label,
  value,
  color = 'default',
}) => {
  const valueColor = {
    default: 'text-cloud',
    bull: 'text-bull-400',
    bear: 'text-bear-400',
    amber: 'text-amber-400',
  }[color];

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-label-sm text-smoke">{label}</span>
      <span className={cn('text-mono-sm font-medium', valueColor)}>{value}</span>
    </div>
  );
};

export default MetricDisplay;
