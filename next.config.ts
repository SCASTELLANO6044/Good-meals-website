import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/meals/:slug.html", destination: "/meals/:slug", permanent: true },
    ];
  },
  async rewrites() {
    return [{ source: "/api/contact.php", destination: "/api/contact" }];
  },
};

export default nextConfig;
