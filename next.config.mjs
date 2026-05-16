/** @type {import('next').NextConfig} */
const nextConfig = {
  // Turbopack is the default in Next.js 16 — empty config silences the warning
  turbopack: {},
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'unpkg.com' },
    ],
  },
};

export default nextConfig;
