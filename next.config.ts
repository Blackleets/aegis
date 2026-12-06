import type { NextConfig } from "next";
import withSerwist from '@serwist/next';
import withBundleAnalyzer from '@next/bundle-analyzer';

const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: false,
});

const nextConfig: NextConfig = {
  output: 'standalone',
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  // @serwist/next adds webpack config; build uses --webpack flag to avoid Turbopack conflict
  serverExternalPackages: ['ws', 'cesium', 'sharp', 'pinia', 'vue', 'vue-i18n', '@jtarrio/signals', 'h3-js', '@mapbox/vector-tile', 'pbf', 'magic-string', 'maplibre-gl'],
  transpilePackages: [],
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
  webpack: (config, { isServer: _isServer }) => {
    // Handle magic-string ESM module that @tailwindcss/node depends on
    config.module.rules.push({
      test: /magic-string/,
      type: 'javascript/auto',
      use: {
        loader: 'babel-loader',
        options: {
          presets: ['@babel/preset-env'],
          sourceType: 'unambiguous',
        },
      },
    });
    
    // Cesium support
    config.resolve.alias = {
      ...config.resolve.alias,
      cesium: 'cesium/Source/Cesium.js',
    };
    
    // Handle Cesium assets
    config.module.rules.push({
      test: /\.mjs$/,
      include: /node_modules\/cesium/,
      type: 'javascript/auto',
    });
    
    // Handle Cesium workers
    config.output.globalObject = 'self';
    
    // Handle @jtarrio/signals
    config.module.rules.push({
      test: /@jtarrio[/\\]signals/,
      type: 'javascript/auto',
    });
    
    return config;
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'self' 'unsafe-inline' 'unsafe-eval' https: wss: data: blob:;" },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=(), gyroscope=(self), accelerometer=(self)' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  },
};

export default bundleAnalyzer(withSerwist({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  cacheOnNavigation: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === 'development',
})(nextConfig));
