/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
  reactStrictMode: true,
  // Don't advertise the framework in every response.
  poweredByHeader: false,

  // Security headers on every page. No Content-Security-Policy yet: the site
  // loads Cloudinary, Supabase and EmailJS, and a wrong policy would break
  // them — frame-ancestors covers the main risk (clickjacking).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Nobody can show the site (e.g. the admin panel) inside their own page
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          // Other sites only learn the domain a visitor came from, not the full address
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // The site never needs camera, microphone or location
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]
  },
}

export default nextConfig
