import { defineConfig } from 'vite';
import pwa from './pwa-plugin.js';

// Relative asset paths work both locally and under /lights-out/ on GitHub Pages.
export default defineConfig({ plugins: [pwa()], base: './' });
