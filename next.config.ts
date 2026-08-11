import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  /**
   * Proxy all /api/* requests to the Node backend so the frontend
   * and backend are same-origin. This lets httpOnly auth cookies
   * work without any CORS ceremony.
   */
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
