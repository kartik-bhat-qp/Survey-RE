import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1', 'prabals-mac-mini.tail5e17c3.ts.net'],
  outputFileTracingRoot: process.cwd(),
  // Nested clone / export trees — keep them out of deploy tracing and watchers.
  outputFileTracingExcludes: {
    '*': ['./Survey-RE/**/*', './deepdive-code-export/**/*'],
  },
  turbopack: {
    root: process.cwd(),
  },
  webpack: (config) => {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ['**/node_modules/**', '**/Survey-RE/**', '**/deepdive-code-export/**'],
    };
    return config;
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'logo.clearbit.com', pathname: '/**' },
      { protocol: 'https', hostname: 'cdn.simpleicons.org', pathname: '/**' },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/surveys/preview/:id',
        destination: '/preview/:id',
      },
    ];
  },
};

export default nextConfig;
