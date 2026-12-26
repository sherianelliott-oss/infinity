/** @type {import('next').NextConfig} */
const previewOrigins = [];
if (process.env.BASE44_PREVIEW_MODE === '1') {
  if (process.env.BASE44_PUBLIC_HOST_SUFFIX) {
    previewOrigins.push(`3000-${process.env.BASE44_PUBLIC_HOST_SUFFIX}`);
  }
  if (process.env.BASE44_SANDBOX_HOST_DOMAIN) {
    previewOrigins.push(`*.${process.env.BASE44_SANDBOX_HOST_DOMAIN}`);
  }
}

const nextConfig = {
  transpilePackages: ['@deriv/core'],
  ...(previewOrigins.length > 0 ? { allowedDevOrigins: previewOrigins } : {}),
}

module.exports = nextConfig
