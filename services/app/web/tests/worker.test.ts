import { describe, expect, it } from "bun:test";
import worker from "../src/worker";

const env = {
	PUBLIC_URL: "https://tool.example.test/",
	TRUST_PROXY: "cloudflare",
	CALLS_PER_MINUTE: "2",
};
const get = (url: string, headers: Record<string, string> = {}) =>
	worker.fetch(new Request(url, { headers }), env);

describe("the Cloudflare Worker entry", () => {
	it("serves the app with the address from its settings", async () => {
		const res = await get("https://tool.example.test/");
		expect(res.status).toBe(200);
		expect(await res.text()).toContain(
			'<link rel="canonical" href="https://tool.example.test/"',
		);
		expect((await get("https://tool.example.test/og.png")).status).toBe(200);
	});

	it("sends http to https, but not under wrangler dev", async () => {
		const res = await get("http://tool.example.test/about?a=1");
		expect(res.status).toBe(301);
		expect(res.headers.get("location")).toBe(
			"https://tool.example.test/about?a=1",
		);
		expect((await get("http://localhost:8787/ready")).status).toBe(200);
	});

	it("limits each client by the address Cloudflare reports", async () => {
		const call = (ip: string) =>
			get("https://tool.example.test/api/contrast?fg=000&bg=fff", {
				"cf-connecting-ip": ip,
			});
		expect((await call("192.0.2.1")).status).toBe(200);
		expect((await call("192.0.2.1")).status).toBe(200);
		expect((await call("192.0.2.1")).status).toBe(429);
		expect((await call("192.0.2.2")).status).toBe(200);
	});
});
