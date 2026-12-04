// Synthetic fixture only; neither value is a credential or session.
export const previewKvProbeKey = (id: string) => `vellora:preview-runtime-probe:${id}`;
export const previewKvProbeValue = (id: string) => `vellora-preview-runtime-probe-v1:${id}`;
const probeIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type ProbeEnvironment = {
  APP_ENV?: unknown;
  SESSION?: Pick<KVNamespace, "get">;
};

/** A build opt-in and runtime environment are both necessary; Access is external. */
export async function previewKvProbe(
  env: ProbeEnvironment | undefined,
  buildEnabled: boolean,
  expiresAt: number,
  id: string,
): Promise<"disabled" | "ready" | "unavailable"> {
  if (
    !buildEnabled ||
    env?.APP_ENV !== "preview" ||
    !probeIdPattern.test(id) ||
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= Date.now()
  )
    return "disabled";
  if (!env.SESSION) return "unavailable";
  try {
    const value = await env.SESSION.get(previewKvProbeKey(id), { type: "text", cacheTtl: 30 });
    if (Date.now() >= expiresAt) return "disabled";
    return value === previewKvProbeValue(id) ? "ready" : "unavailable";
  } catch {
    return Date.now() >= expiresAt ? "disabled" : "unavailable";
  }
}
