/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@deriv/core'],
  // Sandbox preview only: the dev server is reached through the platform's
  // public host, whose Origin Next must allow for dev assets and HMR.
  // Unset BASE44_PREVIEW_MODE keeps the default (no extra origins).
  ...(process.env.BASE44_PREVIEW_MODE === '1' && process.env.BASE44_PUBLIC_HOST_SUFFIX
    ? { allowedDevOrigins: [`3000-${process.env.BASE44_PUBLIC_HOST_SUFFIX}`] }
    : {}),
}

module.exports = nextConfig
