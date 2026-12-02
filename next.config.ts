import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")

const isDev = process.env.NODE_ENV !== "production"
// Vercel preview deployments load the Vercel toolbar (comments, feedback).
const isPreview = process.env.VERCEL_ENV === "preview"
const toolbar = isPreview ? " https://vercel.live" : ""

// Where the site may load things from. Scripts, data and fonts come from
// this origin only. Images may come from any https host because articles
// embed them. 'unsafe-inline' scripts are still needed for Next's inline
// bootstrapping (a nonce would make every page dynamic).
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${toolbar}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  // The brand promo videos stream from the site's Vercel Blob store (src/lib/brand/videos.ts).
  "media-src 'self' blob: https://r3djfhutjr8af8rp.public.blob.vercel-storage.com",
  "font-src 'self' data:",
  `connect-src 'self'${toolbar}`,
  "worker-src 'self' blob:",
  `frame-src ${isPreview ? "https://vercel.live" : "'none'"}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ")

const securityHeaders = [
  // Development needs eval and websockets for hot reload: no CSP there.
  ...(isDev
    ? []
    : [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]),
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  async redirects() {
    return [
      // The Thumbnail page became Brand Studio (blog covers are a Studio size).
      { source: "/admin/thumbnail", destination: "/admin/studio?size=blog-cover", permanent: false },
      { source: "/admin/thumbnail/new", destination: "/admin/studio?size=blog-cover", permanent: false },
      { source: "/admin/thumbnail/:id", destination: "/admin/studio/old-covers", permanent: false },
      {
        source: "/linkedin",
        destination: "https://www.linkedin.com/company/rantai-dev/home/",
        permanent: false,
      },
      {
        source: "/github",
        destination: "https://github.com/RantAI-dev",
        permanent: false,
      },
      {
        source: "/instagram",
        destination: "https://www.instagram.com/rantaidev",
        permanent: false,
      },
      {
        source: "/youtube",
        destination: "https://www.youtube.com/@RantAI-dev",
        permanent: false,
      },
    ]
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default withNextIntl(nextConfig)
