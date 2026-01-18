/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Core palette - Obsidian scale
        // Using CSS custom properties with RGB values for opacity support
        void: 'rgb(var(--void) / <alpha-value>)',
        obsidian: 'rgb(var(--obsidian) / <alpha-value>)',
        graphite: 'rgb(var(--graphite) / <alpha-value>)',
        slate: 'rgb(var(--slate) / <alpha-value>)',
        ash: 'rgb(var(--ash) / <alpha-value>)',
        smoke: 'rgb(var(--smoke) / <alpha-value>)',
        fog: 'rgb(var(--fog) / <alpha-value>)',
        mist: 'rgb(var(--mist) / <alpha-value>)',
        cloud: 'rgb(var(--cloud) / <alpha-value>)',
        pearl: 'rgb(var(--pearl) / <alpha-value>)',

        // Accent colors
        amber: {
          400: 'rgb(var(--amber-400) / <alpha-value>)',
          500: 'rgb(var(--amber-500) / <alpha-value>)',
          600: 'rgb(var(--amber-600) / <alpha-value>)',
          DEFAULT: 'rgb(var(--amber-500) / <alpha-value>)',
        },

        // Semantic colors
        bull: {
          400: 'rgb(var(--bull-400) / <alpha-value>)',
          500: 'rgb(var(--bull-500) / <alpha-value>)',
          600: 'rgb(var(--bull-600) / <alpha-value>)',
          DEFAULT: 'rgb(var(--bull-500) / <alpha-value>)',
        },
        bear: {
          400: 'rgb(var(--bear-400) / <alpha-value>)',
          500: 'rgb(var(--bear-500) / <alpha-value>)',
          600: 'rgb(var(--bear-600) / <alpha-value>)',
          DEFAULT: 'rgb(var(--bear-500) / <alpha-value>)',
        },
        neutral: {
          400: 'rgb(var(--neutral-400) / <alpha-value>)',
          500: 'rgb(var(--neutral-500) / <alpha-value>)',
          600: 'rgb(var(--neutral-600) / <alpha-value>)',
          DEFAULT: 'rgb(var(--neutral-500) / <alpha-value>)',
        },

        // Agent colors
        agent: {
          macro: 'rgb(var(--agent-macro) / <alpha-value>)',
          geo: 'rgb(var(--agent-geo) / <alpha-value>)',
          commodities: 'rgb(var(--agent-commodities) / <alpha-value>)',
          sentiment: 'rgb(var(--agent-sentiment) / <alpha-value>)',
          fundamentals: 'rgb(var(--agent-fundamentals) / <alpha-value>)',
          technical: 'rgb(var(--agent-technical) / <alpha-value>)',
          risk: 'rgb(var(--agent-risk) / <alpha-value>)',
        },
      },

      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'Monaco', 'monospace'],
      },

      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
        'display': ['4rem', { lineHeight: '1.1', letterSpacing: '-0.04em' }],
      },

      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },

      borderRadius: {
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'lg': 'var(--radius-lg)',
        'xl': 'var(--radius-xl)',
        DEFAULT: 'var(--radius-md)',
      },

      boxShadow: {
        'xs': 'var(--shadow-xs)',
        'sm': 'var(--shadow-sm)',
        'md': 'var(--shadow-md)',
        'lg': 'var(--shadow-lg)',
        'xl': 'var(--shadow-xl)',
        'glow-amber': 'var(--shadow-glow-amber)',
        'glow-bull': 'var(--shadow-glow-bull)',
        'glow-bear': 'var(--shadow-glow-bear)',
        'glass': '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      },

      animation: {
        'fade-in': 'fade-in 0.3s var(--ease-smooth)',
        'slide-up': 'slide-up 0.4s var(--ease-smooth)',
        'slide-down': 'slide-down 0.4s var(--ease-smooth)',
        'scale-in': 'scale-in 0.3s var(--ease-bounce)',
        'shimmer': 'shimmer 1.5s ease-in-out infinite',
        'pulse-status': 'pulse-status 2s ease-in-out infinite',
        'spin-slow': 'spin 3s linear infinite',
      },

      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        'pulse-status': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(0.9)' },
        },
      },

      transitionTimingFunction: {
        'smooth': 'var(--ease-smooth)',
        'bounce': 'var(--ease-bounce)',
        'in-out': 'var(--ease-in-out)',
      },

      backdropBlur: {
        'xs': '4px',
        'glass': '20px',
      },

      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-card': 'linear-gradient(145deg, rgb(var(--graphite)) 0%, rgb(var(--obsidian)) 100%)',
        'gradient-glass': 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 30%)',
      },
    },
  },
  plugins: [],
}
