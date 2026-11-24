import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site is fully static: `next build` writes plain HTML/JS/CSS to `out/`,
  // which a small nginx container serves (see Dockerfile).
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // One root layout per language means there is no single layout for a 404 page.
    globalNotFound: true,
  },
};

export default nextConfig;
