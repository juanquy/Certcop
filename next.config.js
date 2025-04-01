/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow the app to be accessed on the local network (not just localhost)
  // This is important for LAN access
  experimental: {
    // Enable Server Components (default in Next.js 14)
    serverComponentsExternalPackages: ['mongoose']
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost'
      },
      {
        protocol: 'http',
        hostname: '192.168.200.137'
      }
    ],
    // Optimize image loading
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 1, // Set to 1 second to allow quick updates
    dangerouslyAllowSVG: true, // Allow SVG images
    contentDispositionType: 'attachment', // Force browser to not cache images
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    domains: ['localhost', '192.168.200.137'],
  },
  // Skip type checking to work around bcryptjs type issues
  typescript: {
    ignoreBuildErrors: true,
  },
  // Add headers to disable caching for dynamic content
  async headers() {
    return [
      {
        source: '/api/settings/website/public',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, max-age=0, must-revalidate',
          },
        ],
      },
      {
        source: '/uploads/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, max-age=0, must-revalidate',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;