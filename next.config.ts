import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { goRoutes: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
