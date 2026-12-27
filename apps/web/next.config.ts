import type { NextConfig } from "next";
import { withEve } from "eve/next";

const nextConfig: NextConfig = {};

// Runs the agent in agent/ beside Next.js and routes /eve/v1/* to it.
export default withEve(nextConfig);
