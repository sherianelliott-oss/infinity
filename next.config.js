/** @type {import('next').NextConfig} */
const devOrigins =
  process.env.BASE44_PREVIEW_MODE === '1' && process.env.BASE44_PUBLIC_HOST_SUFFIX
    ? [`3000-${process.env.BASE44_PUBLIC_HOST_SUFFIX}`]
    : []

const nextConfig = {
  transpilePackages: ['@deriv/core'],
  // Sandbox preview only: the proxy serves the dev server on a different origin,
  // which Next blocks for dev assets/HMR unless it is explicitly allowed.
  ...(devOrigins.length ? { allowedDevOrigins: devOrigins } : {}),
}

module.exports = nextConfig
