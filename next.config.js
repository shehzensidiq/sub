/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'standalone',
    async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "ALLOWALL",
          },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *;",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "*",
          },
        ],
      },
    ];
  },
    serverExternalPackages: ['mongodb'],
    // Custom environment variables can be added here if needed
    env: {
      // Environment variables that will be exposed to the browser
      // NODE_ENV is managed internally by Next.js and should not be set here
    }
  }
  
  module.exports = nextConfig