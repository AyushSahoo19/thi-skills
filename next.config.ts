import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/**": ["./prisma/seed.db"],
  },
  ...(process.platform === "win32"
    ? {
        experimental: {
          workerThreads: false,
          cpus: 1,
        },
      }
    : {}),
};

export default nextConfig;
