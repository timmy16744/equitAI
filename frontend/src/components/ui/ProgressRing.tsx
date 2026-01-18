import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

// ============================================
// NEO-BRUTALIST PROGRESS RING
// ============================================

type RingSize = 'sm' | 'md' | 'lg' | 'xl';
type RingColor = 'default' | 'bull' | 'bear' | 'cyan' | 'pink' | 'neutral' | 'auto';

interface ProgressRingProps {
  value: number;
  max?: number;
  size?: RingSize;
  color?: RingColor;
  thickness?: number;
  showValue?: boolean;
  showLabel?: boolean;
  label?: string;
  animate?: boolean;
  className?: string;
}

const sizeConfig: Record<RingSize, { size: number; fontSize: string; labelSize: string }> = {
  sm: { size: 40, fontSize: 'text-xs', labelSize: 'text-[8px]' },
  md: { size: 56, fontSize: 'text-sm', labelSize: 'text-[9px]' },
  lg: { size: 80, fontSize: 'text-xl', labelSize: 'text-[10px]' },
  xl: { size: 120, fontSize: 'text-3xl', labelSize: 'text-xs' },
};

const colorMap: Record<Exclude<RingColor, 'auto'>, { stroke: string; text: string }> = {
  default: { stroke: 'rgb(6,182,212)', text: 'text-[rgb(6,182,212)]' },
  bull: { stroke: 'rgb(16,185,129)', text: 'text-[rgb(16,185,129)]' },
  bear: { stroke: 'rgb(239,68,68)', text: 'text-[rgb(239,68,68)]' },
  cyan: { stroke: 'rgb(6,182,212)', text: 'text-[rgb(6,182,212)]' },
  pink: { stroke: 'rgb(236,72,153)', text: 'text-[rgb(236,72,153)]' },
  neutral: { stroke: 'rgb(99,102,241)', text: 'text-[rgb(99,102,241)]' },
};

function getAutoColor(percentage: number): { stroke: string; text: string } {
  if (percentage >= 70) return colorMap.bull;
  if (percentage >= 40) return colorMap.neutral;
  return colorMap.bear;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  max = 100,
  size = 'md',
  color = 'auto',
  thickness,
  showValue = true,
  showLabel = false,
  label,
  animate = true,
  className,
}) => {
  const config = sizeConfig[size];
  const defaultThickness = { sm: 4, md: 5, lg: 6, xl: 8 }[size];
  const strokeWidth = thickness || defaultThickness;

  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const radius = (config.size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  const colors = color === 'auto' ? getAutoColor(percentage) : colorMap[color];

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg
        width={config.size}
        height={config.size}
        viewBox={`0 0 ${config.size} ${config.size}`}
        className="-rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          stroke="rgb(230,230,230)"
          strokeWidth={strokeWidth}
        />

        {/* Border ring */}
        <circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          stroke="rgb(15,15,15)"
          strokeWidth={2}
          opacity={0.2}
        />

        {/* Progress circle */}
        <motion.circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="square"
          stroke={colors.stroke}
          strokeDasharray={circumference}
          initial={animate ? { strokeDashoffset: circumference } : { strokeDashoffset: offset }}
          animate={{ strokeDashoffset: offset }}
          transition={{
            duration: 1,
            ease: [0.2, 0, 0, 1],
          }}
        />
      </svg>

      {/* Center content */}
      {(showValue || showLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {showValue && (
            <motion.span
              className={cn(config.fontSize, 'font-mono font-bold', colors.text)}
              initial={animate ? { opacity: 0, scale: 0.8 } : undefined}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            >
              {Math.round(percentage)}%
            </motion.span>
          )}
          {showLabel && label && (
            <span className={cn(config.labelSize, 'font-mono font-bold uppercase tracking-wider text-[rgb(120,120,120)] mt-0.5')}>
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================
// MINI PROGRESS RING
// ============================================

interface MiniProgressRingProps {
  value: number;
  color?: RingColor;
  size?: number;
  className?: string;
}

export const MiniProgressRing: React.FC<MiniProgressRingProps> = ({
  value,
  color = 'auto',
  size = 20,
  className,
}) => {
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min(Math.max(value, 0), 100);
  const offset = circumference - (percentage / 100) * circumference;

  const colors = color === 'auto' ? getAutoColor(percentage) : colorMap[color];

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn('-rotate-90', className)}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgb(230,230,230)"
        strokeWidth={strokeWidth}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="square"
        stroke={colors.stroke}
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.8, ease: [0.2, 0, 0, 1] }}
      />
    </svg>
  );
};

// ============================================
// NEO-BRUTALIST PROGRESS BAR
// ============================================

interface ProgressBarProps {
  value: number;
  max?: number;
  color?: RingColor;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  animate?: boolean;
  className?: string;
}

const barSizeClasses = {
  sm: 'h-2',
  md: 'h-3',
  lg: 'h-4',
};

function getAutoBarColor(percentage: number): string {
  if (percentage >= 70) return 'rgb(16,185,129)';
  if (percentage >= 40) return 'rgb(99,102,241)';
  return 'rgb(239,68,68)';
}

const barColorMap: Record<Exclude<RingColor, 'auto'>, string> = {
  default: 'rgb(6,182,212)',
  bull: 'rgb(16,185,129)',
  bear: 'rgb(239,68,68)',
  cyan: 'rgb(6,182,212)',
  pink: 'rgb(236,72,153)',
  neutral: 'rgb(99,102,241)',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  color = 'auto',
  size = 'md',
  showValue = false,
  animate = true,
  className,
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const fillColor = color === 'auto' ? getAutoBarColor(percentage) : barColorMap[color];

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className={cn(
        'flex-1 bg-[rgb(230,230,230)] border-[2px] border-[rgb(15,15,15)]',
        barSizeClasses[size]
      )}>
        <motion.div
          className="h-full"
          style={{ backgroundColor: fillColor }}
          initial={animate ? { width: 0 } : undefined}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: [0.2, 0, 0, 1] }}
        />
      </div>
      {showValue && (
        <span className="font-mono text-[10px] font-bold text-[rgb(120,120,120)] w-10 text-right">
          {Math.round(percentage)}%
        </span>
      )}
    </div>
  );
};

export default ProgressRing;
