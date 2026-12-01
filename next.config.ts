import type { NextConfig } from "next";

// socket.io talks to the API host directly (not via the /api rewrite), so the
// CSP must allow that origin - as both its http(s) and ws(s) scheme variants,
// because CSP source matching includes the scheme.
const isDev = process.env.NODE_ENV !== "production";
const apiOrigin = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
const connectSrc = new Set<string>(["'self'"]);
if (apiOrigin) {
  connectSrc.add(apiOrigin);
  try {
    const u = new URL(apiOrigin);
    // websocket scheme: ws for http origins, wss for https origins
    const wsOrigin = `${u.protocol === "https:" ? "wss:" : "ws:"}//${u.host}`;
    connectSrc.add(wsOrigin);
  } catch {
    // unparseable API URL - leave as-is; the origin itself is still allowed
  }
}

const securityHeaders = [
  // CSP: no inline styles are used in practice beyond Next's injected ones,
  // so 'unsafe-inline' for styles only; scripts stay default-src 'self'
  // (Next's hydration scripts are all bundled files).
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js requires inline scripts for hydration bootstrapping.
      // Development additionally needs eval() for Turbopack/React dev
      // debugging (reconstructing callstacks); production never uses it.
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      // OAuth providers (GitHub today, others later) import profile
      // pictures as remote https URLs. Images can't execute script, so
      // allowing https: image hosts is the pragmatic tradeoff.
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      `connect-src ${[...connectSrc].join(" ")}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  rewrites: async () => {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.API_URL}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${process.env.API_URL}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
