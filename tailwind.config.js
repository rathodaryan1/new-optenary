/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        optenary: {
          bg: '#080810',
          secondary: '#10101A',
          card: '#141421',
          accent: '#8B5CF6',
          accent2: '#A855F7',
          lavender: '#C4B5FD',
          text: '#F8F7FC',
          muted: '#A5A3B5',
          lightBg: '#F4F2FA',
          lightText: '#151320',
        },
        brand: {
          orange: '#8B5CF6',
          orangeDark: '#7C3AED',
          orangeLight: '#C4B5FD',
          
          emerald: '#10b981', // Preserved for admin/portal compatibility
          emeraldDark: '#059669',
          cyan: '#06b6d4',
          cyanGlow: '#22d3ee',
          purple: '#A855F7',
          violet: '#8B5CF6',
          blue: '#6366F1',
          blueElectric: '#4F46E5',
        },
        navy: {
          base: '#080810',
          deep: '#080810',
          card: '#141421',
          cardHover: '#1B1B2E',
          border: '#1F1E33',
          borderLight: '#2E2B4B',
          muted: '#A5A3B5',
        },
        dark: {
          bg: '#080810',
          card: '#141421',
          border: '#1E1D30',
          muted: '#A5A3B5',
          light: '#1B1B2E',
        }
      },
      fontFamily: {
        sans: ['Inter', '"Funnel Sans"', 'system-ui', 'sans-serif'],
        heading: ['"Space Grotesk"', '"Funnel Display"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Funnel Display"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      animation: {
        'marquee-forward': 'marqueeForward 25s linear infinite',
        'marquee-reverse': 'marqueeReverse 25s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
        'spin-slow': 'spin 12s linear infinite',
        'radar-sweep': 'radarSweep 4s linear infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
      },
      keyframes: {
        marqueeForward: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        marqueeReverse: {
          '0%': { transform: 'translateX(-50%)' },
          '100%': { transform: 'translateX(0%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(0.98)' },
        },
        radarSweep: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.4', filter: 'blur(30px)' },
          '50%': { opacity: '0.8', filter: 'blur(45px)' },
        }
      }
    },
  },
  plugins: [],
}
