import path from 'node:path';
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**', '.next/**'],
    restoreMocks: true,
    clearMocks: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), 'src'),
      '@/lib': path.resolve(process.cwd(), 'src/lib'),
      '@/lib/observability': path.resolve(process.cwd(), 'src/lib/observability'),
      '@/components': path.resolve(process.cwd(), 'src/components'),
      '@/app': path.resolve(process.cwd(), 'src/app'),
      '@/hooks': path.resolve(process.cwd(), 'src/hooks'),
      '@/stores': path.resolve(process.cwd(), 'src/stores'),
    },
  },
});
