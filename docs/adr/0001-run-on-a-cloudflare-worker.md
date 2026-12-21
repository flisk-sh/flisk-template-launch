# ADR-0001: The template runs on a Cloudflare Worker, not Render

- Status: Proposed
- Date: 2026-12-21

## Context

This repository is a template: people copy it and put their own tool online. It shipped with a Render setup (`render.yaml`), and our
own demo ran at `flisk-template-launch.onrender.com`.

- The demo is gone. On 2026-12-21 the address answers 404 with `x-render-routing: no-server`; GitHub's last deployment is from
  2026-10-28. Nobody was told.
- Render's free plan sleeps after 15 minutes and takes about a minute to wake, which is bad on a launch day.
- readme-score, flisk-tools and run-my-agents started from this template and all run as Workers. Each had to write the same entry file.
- The app is Hono with no database. Only `src/index.ts`, the start file, reads server settings.

Two questions: where should copies run by default, and does the template need a site of its own?

## Decision

1. **The default is a Cloudflare Worker**: `services/app/web/src/worker.ts` and `services/app/web/wrangler.toml`.
   `render.yaml` is removed.
2. **The `Dockerfile` stays**, for people who want a container host. CI keeps building it.
3. **One small demo at `template-launch.flisk.si`**, so people see what they get before they copy it, and GEL can check the MCP server.
4. **The demo deploys through the shared pipeline** (`flisk-sh/.github` `deploy-worker.yml`): tests, deploy, live check, rollback.
   The job runs only in `flisk-sh/flisk-template-launch`, so a copy never gets a red deploy it did not ask for.

## Options

ICE is impact, confidence and ease from 1 to 10, averaged.

| Option | I | C | E | ICE | Why |
| --- | --- | --- | --- | --- | --- |
| **Worker, with a demo** | 8 | 9 | 8 | **8.3** | Free, never sleeps, no server to keep. Three copies already run this way |
| Worker setup, no demo | 6 | 9 | 9 | 8.0 | Nothing of ours to run, but the deploy path is then never tried and can rot, as Render's did |
| Flisk Ship | 5 | 4 | 5 | 4.7 | Ship stops an app 30 minutes after its deploy (`PODS_STOP_AFTER_MINUTES`), so the demo would be down most of the time |
| Stay on Render | 3 | 5 | 6 | 4.7 | Sleeps, needs a second account, and already died unnoticed |

Ship is still right for trying a repository quickly. It is not a host for a page that has to stay up.

## Consequences

Good: a copy goes online with one command and stays awake. The demo deploys with every merge, so a broken deploy path shows at once.

Bad:

- All Workers in the account share the free plan's 100,000 requests a day, this demo included.
- The rate limits in `src/guard.ts` count per Worker isolate, so a client can get more than `CALLS_PER_MINUTE` in total.
- A custom domain must be in the same Cloudflare account. Without one, the Worker gets a `workers.dev` address.
- Someone who copied the old `render.yaml` keeps a working file, but it is no longer maintained here.
