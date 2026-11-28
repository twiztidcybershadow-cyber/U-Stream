import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist ships its own worker; it is loaded from a CDN at runtime,
  // so no special webpack config is needed for it.
};

export default nextConfig;
