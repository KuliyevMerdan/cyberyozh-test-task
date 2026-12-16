/*
 * Runs after `next build` (npm "postbuild"). With `output: "standalone"` Next.js leaves static
 * assets out of .next/standalone, expecting a CDN to serve them. Copy them in, so `npm start`
 * and the Docker image serve the complete app from that one directory.
 */
import { cpSync, existsSync } from "node:fs";

const target = ".next/standalone";

if (!existsSync(target)) {
  console.error(`${target} not found: is output: "standalone" set in next.config.ts?`);
  process.exit(1);
}

cpSync(".next/static", `${target}/.next/static`, { recursive: true });
if (existsSync("public")) cpSync("public", `${target}/public`, { recursive: true });
