import type { NextConfig } from "next";
const config: NextConfig = { output: "export", trailingSlash: true, reactStrictMode: true, images: { unoptimized: true }, poweredByHeader: false };
export default config;
