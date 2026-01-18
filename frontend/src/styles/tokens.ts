/**
 * Equities AI Design Tokens
 * "Obsidian Glass" Design System
 *
 * A sophisticated dark interface with glass morphism,
 * layered depth, and fluid animations.
 */

// ============================================
// SPACING SCALE (4px base unit)
// ============================================
export const spacing = {
  0: '0px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  7: '28px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
  20: '80px',
  24: '96px',
  32: '128px',
} as const;

// ============================================
// COLOR PALETTE
// ============================================
export const colors = {
  // Base dark scale (deep blacks to soft whites)
  void: '#09090b',      // Deepest black - page background
  obsidian: '#111114',  // Card backgrounds
  graphite: '#18181c',  // Elevated surfaces
  slate: '#1f1f24',     // Hover states
  ash: '#27272d',       // Borders, dividers
  smoke: '#3f3f47',     // Muted text, disabled
  fog: '#71717b',       // Secondary text
  mist: '#a1a1ab',      // Tertiary text
  cloud: '#d4d4dc',     // Primary text (softer)
  pearl: '#fafafa',     // Headings, emphasis

  // Accent colors
  amber: {
    50: '#fffbeb',
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',   // Primary amber
    600: '#d97706',
    700: '#b45309',
    800: '#92400e',
    900: '#78350f',
  },

  // Semantic colors
  bull: {
    50: '#ecfdf5',
    100: '#d1fae5',
    200: '#a7f3d0',
    300: '#6ee7b7',
    400: '#34d399',
    500: '#10b981',   // Primary green
    600: '#059669',
    700: '#047857',
    800: '#065f46',
    900: '#064e3b',
  },
  bear: {
    50: '#fef2f2',
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',   // Primary red
    600: '#dc2626',
    700: '#b91c1c',
    800: '#991b1b',
    900: '#7f1d1d',
  },
  neutral: {
    50: '#fafaf9',
    100: '#f5f5f4',
    200: '#e7e5e4',
    300: '#d6d3d1',
    400: '#a8a29e',
    500: '#78716c',   // Primary neutral
    600: '#57534e',
    700: '#44403c',
    800: '#292524',
    900: '#1c1917',
  },

  // Agent-specific colors
  agents: {
    macro: {
      base: '#f59e0b',
      light: '#fbbf24',
      dark: '#d97706',
      bg: 'rgba(245, 158, 11, 0.08)',
      glow: 'rgba(245, 158, 11, 0.25)',
    },
    geopolitical: {
      base: '#3b82f6',
      light: '#60a5fa',
      dark: '#2563eb',
      bg: 'rgba(59, 130, 246, 0.08)',
      glow: 'rgba(59, 130, 246, 0.25)',
    },
    commodities: {
      base: '#10b981',
      light: '#34d399',
      dark: '#059669',
      bg: 'rgba(16, 185, 129, 0.08)',
      glow: 'rgba(16, 185, 129, 0.25)',
    },
    sentiment: {
      base: '#8b5cf6',
      light: '#a78bfa',
      dark: '#7c3aed',
      bg: 'rgba(139, 92, 246, 0.08)',
      glow: 'rgba(139, 92, 246, 0.25)',
    },
    fundamentals: {
      base: '#06b6d4',
      light: '#22d3ee',
      dark: '#0891b2',
      bg: 'rgba(6, 182, 212, 0.08)',
      glow: 'rgba(6, 182, 212, 0.25)',
    },
    technical: {
      base: '#ec4899',
      light: '#f472b6',
      dark: '#db2777',
      bg: 'rgba(236, 72, 153, 0.08)',
      glow: 'rgba(236, 72, 153, 0.25)',
    },
    risk: {
      base: '#ef4444',
      light: '#f87171',
      dark: '#dc2626',
      bg: 'rgba(239, 68, 68, 0.08)',
      glow: 'rgba(239, 68, 68, 0.25)',
    },
  },
} as const;

// ============================================
// TYPOGRAPHY
// ============================================
export const typography = {
  fonts: {
    sans: '"Inter Variable", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: '"JetBrains Mono", "SF Mono", "Fira Code", Consolas, monospace',
    display: '"Cal Sans", "Inter Variable", sans-serif',
  },
  sizes: {
    '2xs': ['0.625rem', { lineHeight: '0.875rem', letterSpacing: '0.02em' }],    // 10px
    'xs': ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.01em' }],          // 12px
    'sm': ['0.875rem', { lineHeight: '1.25rem', letterSpacing: '0' }],           // 14px
    'base': ['1rem', { lineHeight: '1.5rem', letterSpacing: '-0.01em' }],        // 16px
    'lg': ['1.125rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em' }],     // 18px
    'xl': ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.02em' }],      // 20px
    '2xl': ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.02em' }],         // 24px
    '3xl': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '-0.02em' }],    // 30px
    '4xl': ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '-0.03em' }],      // 36px
    '5xl': ['3rem', { lineHeight: '3.25rem', letterSpacing: '-0.03em' }],        // 48px
    'display': ['4rem', { lineHeight: '4.25rem', letterSpacing: '-0.04em' }],    // 64px
  },
  weights: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

// ============================================
// SHADOWS & ELEVATION
// ============================================
export const shadows = {
  // Structural shadows
  subtle: '0 1px 2px rgba(0, 0, 0, 0.4)',
  sm: '0 2px 4px rgba(0, 0, 0, 0.3)',
  md: '0 4px 12px rgba(0, 0, 0, 0.35)',
  lg: '0 8px 24px rgba(0, 0, 0, 0.4)',
  xl: '0 16px 48px rgba(0, 0, 0, 0.5)',

  // Inner shadows for depth
  inner: 'inset 0 1px 0 rgba(255, 255, 255, 0.05)',
  innerDeep: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)',

  // Glows for emphasis
  glow: {
    amber: '0 0 32px rgba(245, 158, 11, 0.15)',
    bull: '0 0 24px rgba(16, 185, 129, 0.2)',
    bear: '0 0 24px rgba(239, 68, 68, 0.2)',
    blue: '0 0 24px rgba(59, 130, 246, 0.2)',
    purple: '0 0 24px rgba(139, 92, 246, 0.2)',
  },

  // Glass morphism shadow
  glass: '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
} as const;

// ============================================
// BORDERS & RADII
// ============================================
export const borders = {
  width: {
    thin: '1px',
    medium: '2px',
    thick: '3px',
  },
  radius: {
    none: '0',
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    '2xl': '24px',
    full: '9999px',
  },
  colors: {
    subtle: 'rgba(255, 255, 255, 0.04)',
    default: 'rgba(255, 255, 255, 0.06)',
    emphasis: 'rgba(255, 255, 255, 0.1)',
    strong: 'rgba(255, 255, 255, 0.15)',
  },
} as const;

// ============================================
// GLASS MORPHISM PRESETS
// ============================================
export const glass = {
  // Light glass effect
  light: {
    background: 'rgba(255, 255, 255, 0.03)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
  },
  // Medium glass effect
  medium: {
    background: 'rgba(17, 17, 20, 0.7)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
  },
  // Heavy glass effect
  heavy: {
    background: 'rgba(17, 17, 20, 0.85)',
    backdropFilter: 'blur(32px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
  },
} as const;

// ============================================
// Z-INDEX SCALE
// ============================================
export const zIndex = {
  base: 0,
  card: 10,
  dropdown: 100,
  sticky: 200,
  overlay: 300,
  modal: 400,
  tooltip: 500,
  toast: 600,
} as const;

// ============================================
// BREAKPOINTS
// ============================================
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

// ============================================
// TRANSITIONS
// ============================================
export const transitions = {
  duration: {
    instant: '0ms',
    fast: '100ms',
    normal: '200ms',
    slow: '300ms',
    slower: '500ms',
  },
  easing: {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    // Custom easings
    smooth: 'cubic-bezier(0.16, 1, 0.3, 1)',
    bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    spring: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
} as const;

// Export all tokens as a single object for convenience
export const tokens = {
  spacing,
  colors,
  typography,
  shadows,
  borders,
  glass,
  zIndex,
  breakpoints,
  transitions,
} as const;

export default tokens;
