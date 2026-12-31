import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@vayu/engine'],
  reactStrictMode: true,
};

export default nextConfig;
