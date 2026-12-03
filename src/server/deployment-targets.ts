/**
 * Reviewed, non-secret deployment trust anchors.
 *
 * A caller-supplied origin or repository must never replace these values:
 * the Access smoke sends credentials and deployment policies authorize targets.
 * Update this file together with provider configuration and deployment tests.
 */
export const deploymentTargets = {
  github: {
    repository: "GaXxO-dev/vellora",
    owner: "GaXxO-dev",
  },
  workers: {
    production: "vellora",
    staging: "vellora-staging",
    proposedPreview: "vellora-preview",
  },
  stagingOrigin: "https://vellora-staging.alvarourenacarrillo11.workers.dev",
} as const;
