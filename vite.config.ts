import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/advent-of-cve-hackweek-2026/' : '/',
}));
