/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_BUILD_DIR || '.next',
  output: 'standalone',
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    '/api/**': ['./database/deployment/**/*', './database/seed/**/*'],
  },
};

export default nextConfig;
