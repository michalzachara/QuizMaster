import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_LIVE_TRANSPORT:
      process.env.VERCEL === "1" || process.env.QUIZMASTER_HTTP_LIVE === "1" ? "http" : "socket",
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
