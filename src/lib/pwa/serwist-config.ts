import { withSerwist } from '@serwist/next';

export const withPWA = withSerwist({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  cacheOnNavigation: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === 'development',
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/.*\/api\//,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 300, // 5 min
        },
        networkTimeoutSeconds: 10,
      },
    },
    {
      urlPattern: /\.(?:js|css|woff2?|ttf|png|jpg|jpeg|webp|avif|svg|ico)$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'static-assets',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 31536000, // 1 year
        },
      },
    },
    {
      urlPattern: /^https:\/\/tiles\./,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'map-tiles',
        expiration: {
          maxEntries: 1000,
          maxAgeSeconds: 86400, // 24 hours
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\./,
      handler: 'CacheFirst',
      options: {
        cacheName: 'fonts-cache',
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 31536000, // 1 year
        },
      },
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/api/v1/tomtom/'),
      handler: 'NetworkFirst',
      options: {
        cacheName: 'tomtom-api',
        expiration: {
          maxEntries: 50,
          maxAgeSeconds: 600, // 10 min
        },
        networkTimeoutSeconds: 15,
      },
    },
    {
      urlPattern: /^https:\/\/.*\/api\/world-pulse/,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'world-pulse',
        expiration: {
          maxEntries: 20,
          maxAgeSeconds: 180, // 3 min
        },
      },
    },
  ],
});