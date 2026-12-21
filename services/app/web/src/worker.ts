// Cloudflare Worker entry: the same app as index.ts, without a server to run (docs/adr/0001-run-on-a-cloudflare-worker.md).
// Settings come from [vars] in wrangler.toml: PUBLIC_URL, TRUST_PROXY, CALLS_PER_MINUTE.
import { createApp } from "./app";
import { parseProxyMode } from "./guard";

interface Env {
	PUBLIC_URL?: string;
	TRUST_PROXY?: string;
	CALLS_PER_MINUTE?: string;
}

// Built on the first request, because a Worker gets its settings with a request, and kept, so rate limits count across requests.
let app: ReturnType<typeof createApp> | undefined;

export default {
	fetch(request: Request, env: Env): Response | Promise<Response> {
		const url = new URL(request.url);
		// http becomes https, except under `wrangler dev`.
		if (
			url.protocol === "http:" &&
			!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
		) {
			url.protocol = "https:";
			return Response.redirect(url.href, 301);
		}
		app ??= createApp({
			publicUrl: env.PUBLIC_URL || undefined,
			proxy: parseProxyMode(env.TRUST_PROXY),
			callsPerMinute: Number(env.CALLS_PER_MINUTE) || undefined,
		});
		return app.fetch(request, env);
	},
};
