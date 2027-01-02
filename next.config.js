/**
 * @type {import('next').NextConfig}
 *
 * `allowedDevOrigins` is a sandbox-only concern: the preview reaches the dev
 * server through https://3000-<sandbox suffix>, and Next refuses dev assets and
 * HMR from origins it does not know. The origin is environment-specific, so it
 * is read from the platform variables and only added when the preview flag is
 * on — a normal `next dev` / `next build` keeps its previous behaviour.
 */
const previewHostSuffix =
  process.env.BASE44_PREVIEW_MODE === '1' ? process.env.BASE44_PUBLIC_HOST_SUFFIX : undefined;

const nextConfig = {
  transpilePackages: ['@deriv/core'],
  ...(previewHostSuffix ? { allowedDevOrigins: [`3000-${previewHostSuffix}`] } : {}),
};

module.exports = nextConfig;
