import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	/* config options here */
	reactStrictMode: false,
	// Enable standalone output for Electron packaging
	output: "standalone",
};

export default nextConfig;
