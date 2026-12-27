import type { NextConfig } from "next";

// Demo publik: situs statis yang selalu memakai simulasi (lihat .github/workflows/demo.yml)
const demo = process.env.NEXT_PUBLIC_DEMO === "1";

const nextConfig: NextConfig = {
  ...(demo && { output: "export", basePath: process.env.DEMO_BASE_PATH }),
  // Belum didukung oleh ekspor statis
  cacheComponents: !demo,
  partialPrefetching: !demo,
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
