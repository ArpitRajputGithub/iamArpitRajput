/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Inlined at build time for the footer's deploy line. Vercel sets the commit; local builds have none.
  env: {
    BUILT_AT: new Date().toISOString(),
    BUILT_FROM: process.env.VERCEL_GIT_COMMIT_SHA ?? '',
  },
  // Pages that were removed: old links (shared posts, bookmarks) land on the home page instead of a 404
  async redirects() {
    return ['/activity', '/fun', '/philosophy'].map((source) => ({ source, destination: '/', permanent: true }));
  },
  experimental: {
    viewTransition: true, // animated page changes via React's <ViewTransition> (see app/layout.jsx)
  },
};

module.exports = nextConfig;
