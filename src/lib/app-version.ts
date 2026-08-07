import packageJson from "../../package.json";

/**
 * Single source of truth for "what build is this" — read by Sentry release
 * tagging (sentry.server.config.ts / sentry.edge.config.ts /
 * instrumentation-client.ts) and by the health check (/api/health) so they
 * never report two different answers to the same question. Prefers an
 * explicit build-time value (set by CI/Docker to the deployed git commit
 * SHA) and falls back to package.json's version for local/dev runs where
 * that isn't set.
 */
export const APP_VERSION: string =
  process.env.APP_VERSION || process.env.GIT_COMMIT_SHA || packageJson.version;
