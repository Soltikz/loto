import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permet un build de production à côté du serveur de dev (NEXT_DIST_DIR=.next-prod).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Le site ne peut pas être affiché dans un cadre sur un autre site (détournement de clics).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
        ],
      },
    ];
  },
  experimental: {
    // N'importe que les icônes réellement utilisées.
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
