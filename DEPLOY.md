# Deploy on Cloudflare Workers (free)

One Worker on the free plan, from [`services/app/web/wrangler.toml`](services/app/web/wrangler.toml). No database, no keys, and it
never sleeps. Why not a server: [ADR-0001](docs/adr/0001-run-on-a-cloudflare-worker.md).

## 1. Put it online

Run `bun run rename` first ([README](README.md#make-it-yours)): it puts your name and domain in `wrangler.toml`. Then:

```bash
cd services/app/web
bunx wrangler@4 login
bunx wrangler@4 deploy
```

- **Your domain is in the same Cloudflare account:** Cloudflare creates the DNS record and the certificate.
- **No domain there yet:** delete `routes` and `PUBLIC_URL` from `wrangler.toml` first. The Worker gets a `workers.dev` address.

The free plan allows 100,000 requests a day for all Workers in the account.

## 2. A container instead (optional)

The root [`Dockerfile`](Dockerfile) runs on any container host. Set `PUBLIC_URL` to your address, and `TRUST_PROXY` to
`last-forwarded` when one trusted proxy sits in front.

## 3. Check it

```bash
curl -s https://your-tool.example.com/ready
curl -s https://your-tool.example.com/robots.txt
curl -s 'https://your-tool.example.com/api/contrast?fg=767676&bg=ffffff'
curl -s -X POST https://your-tool.example.com/mcp -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## 4. Tell search engines

- Google Search Console and Bing Webmaster Tools: add the domain, submit `/sitemap.xml`.
- Paste a result address into https://www.opengraph.xyz and the Rich Results Test to see the card and the JSON-LD.
