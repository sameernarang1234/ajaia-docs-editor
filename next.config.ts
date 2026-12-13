import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The whole app is per-user/auth-gated (cookies-based), so there's nothing
  // worth prerendering — disable Cache Components rather than annotate every page.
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
