import type { NextConfig } from "next";

const beveiliging = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // De AI-assistent (offerte.bartmooi.nl) mag de microfoon gebruiken voor de spraakofferte.
  { key: "Permissions-Policy", value: 'camera=(), geolocation=(), microphone=(self "https://offerte.bartmooi.nl")' },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@resvg/resvg-js"],
  trailingSlash: true,
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  experimental: { globalNotFound: true },
  poweredByHeader: false,
  compress: true,
  images: { formats: ["image/avif", "image/webp"], minimumCacheTTL: 31536000, qualities: [10, 45, 60, 75] },
  async headers() {
    return [
      // De website mag nergens in een frame; de calculator wel, maar alleen in bartmooi.nl (de AI-assistent in de hero).
      { source: "/:path*", missing: [{ type: "host", value: "offerte.bartmooi.nl" }], headers: beveiliging },
      {
        source: "/:path*",
        has: [{ type: "host", value: "offerte.bartmooi.nl" }],
        headers: [
          ...beveiliging.filter((h) => h.key !== "X-Frame-Options"),
          { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://bartmooi.nl https://www.bartmooi.nl" },
        ],
      },
      { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  // Oude WordPress-adressen blijven werken (en houden hun plek in Google).
  async redirects() {
    return [
      { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/wp-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/post-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/page-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/category-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/author-sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/category/:path*", destination: "/blog/", permanent: true },
      { source: "/author/:path*", destination: "/over-ons/", permanent: true },
      { source: "/feed", destination: "/feed.xml", permanent: true },
      { source: "/feed/", destination: "/feed.xml", permanent: true },
      // De monteurs loggen in via bartmooi.nl/team (de kantoor-app).
      { source: "/team", destination: "https://kantoor.bartmooi.nl/", permanent: false },
      { source: "/team/", destination: "https://kantoor.bartmooi.nl/", permanent: false },
    ];
  },
};

export default nextConfig;
