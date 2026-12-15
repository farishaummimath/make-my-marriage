# Make My Marriage development instructions

- Read [PROJECT_STATUS.md](PROJECT_STATUS.md) before starting work. When progress, blockers, verification results or next steps change, update the tracker before handoff. Date the snapshot, distinguish local work from committed changes and record any failed or skipped checks. Keep feature decisions in DECISIONS.md and the design docs.
- Read DECISIONS.md and the four docs/ design files before changing feature behaviour. Preserve confirmed V1 decisions and update affected contracts when behaviour changes.
- Use Node.js 24 LTS and npm. Commit the lockfile with dependency changes. Add dependencies when their feature needs them.
- Use src/app for routes and layouts, src/modules for feature logic, src/components/ui for shared primitives, and src/lib for server infrastructure and shared utilities. Use Server Components by default and client boundaries where interaction requires them.
- Keep route handlers thin. Validate input with Zod and use explicit DTOs. Apply session or capability, role, lifecycle and tenant ownership in shared server services. Scope wedding-owned queries and relationship checks by weddingId. Route groups organise pages and provide layouts.
- Keep database, auth and provider secrets server-side. Keep production and non-production integrations separate. Exclude tokens, private media URLs and guest PII from logs. Store amounts in integer INR paise, event instants in UTC and wedding dates as local calendar dates.
- Prefer small feature-local modules. Add shared code when there is demonstrated reuse. Use strict TypeScript, the @/ alias, ESLint flat config and Prettier.
- Run npm run lint, npm run format:check, npm run typecheck and npm run build before handoff. Add focused tests when implementing tenant, lifecycle, RSVP, visibility, upload or concurrency rules. Use a replica set for transaction tests and mock external providers in CI.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
