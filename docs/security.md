# Security notes

Security stage: public.

## Ignored audit advisories

`pnpm audit` runs in CI and fails on any advisory, so each ignore is a single ID in `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`. Remove the entry once a patched version exists.

| Advisory            | Package         | Severity | Reached through                | Why it is ignored                                                                                                                                       |
| ------------------- | --------------- | -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GHSA-gcqx-w48m-w2h4 | deepmerge 4.3.1 | low      | `@sveltejs/vite-plugin-svelte` | No patched version exists. Build-time tool only; deepmerge is not in the built site players load. Recheck when deepmerge or the plugin publishes a fix. |

## Overrides

- `cross-spawn` is forced to 7.1.2 (`overrides` in `pnpm-workspace.yaml`) to clear GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, and GHSA-w3gc-668g-rf8f (all Windows-only), because `eslint` pulls in an unpatched 7.0.x version. Drop the override when `eslint` requires a patched `cross-spawn`.
- `minimatch` is forced to 11.0.10 (`overrides` in `pnpm-workspace.yaml`) to clear GHSA-g3hv-75wg-m249, GHSA-cf2h-pxjq-68xw, GHSA-c859-jr93-m5j4, and GHSA-hqmv-qgp3-jx75, because `eslint` still depends on an unpatched `minimatch`. Drop the override when `eslint` requires a patched `minimatch`.
