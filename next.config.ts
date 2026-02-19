import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  rewrites: async () => {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.NEXT_PUBLIC_BETTER_AUTH_URL}/api/:path*`,
      },
    ];
  }
};

export default nextConfig;
