# Deployed function snapshots

This folder is an audit/recovery archive only.

- Runtime deployment sources live exclusively under `supabase/functions/<function-name>/index.ts`.
- Snapshot files are preserved as historical evidence of earlier deployed versions.
- Do not edit snapshots as a way to change production.
- Do not deploy from this folder.
- When taking a new snapshot, record the function name, deployed version, source hash and capture date in the release audit.
