import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#141112',
        paper: '#ffffff',
        sand: '#efe8e1',
        clay: '#d8cbbf',
        wine: '#6b1322',
        mute: '#6f6662',
      },
      fontFamily: {
        display: ['"Bodoni Moda"', 'Didot', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      maxWidth: { site: '1440px' },
      transitionTimingFunction: { lux: 'cubic-bezier(.2,.8,.2,1)' },
    },
  },
  // a raw entry in `screens` would disable Tailwind's min-*/max-* variants, so `short:` is a plugin variant
  plugins: [plugin(({ addVariant }) => addVariant('short', '@media (max-height: 520px)'))],
};
export default config;
