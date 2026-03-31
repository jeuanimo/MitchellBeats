/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "8000",
      },
    ],
  },

  // NEXT_PUBLIC_* variables are automatically exposed to the browser bundle by Next.js.
  // Set NEXT_PUBLIC_API_URL in .env.local to point at your Django backend.
  // Example: NEXT_PUBLIC_API_URL=http://localhost:8000/api
  //
  // For production, set the variable in your hosting environment (Vercel, etc.)
  // and it will override the default used in frontend/lib/api.ts.
};

module.exports = nextConfig;
