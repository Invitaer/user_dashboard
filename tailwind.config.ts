import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      keyframes: {
        'drop-slot': {
          '0%': { height: '0', opacity: '0' },
          '100%': { height: '2.75rem', opacity: '1' },
        },
      },
      animation: {
        'drop-slot': 'drop-slot 150ms ease-out forwards',
      },
    },
  },
  plugins: [],
};

export default config;
