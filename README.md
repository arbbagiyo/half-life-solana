# Half-Life — Solana Launch Survival Atlas

> Of the Solana pools launched N days ago, how many still have real liquidity
> and trading activity — and which launch venues produce the survivors?

Built for the Superteam Earn × CoinGecko **Long Tail** hackathon
(Analytics, Data & Media track), December 2026.

**Live demo:** https://half-life-solana.kakekzeus121.workers.dev/ · **Data by CoinGecko**

## What it does

- **Survival curve** — pool cohorts in narrow age windows (1–2d … 90–97d),
  each pool classified *thriving* (reserve ≥ $10k **and** 24h volume ≥ $1k),
  *alive* (≥ $1k reserve, ≥ $100 volume), *zombie* (≥ $1k reserve, < $100
  volume) or *dead* (< $1k reserve). Live data showed thriving is ~0–5% at
  **every** age — the typical launch never reaches healthy liquidity — so the
  product reports the full distribution: not-dead vs thriving curves, median
  and p90 reserve, and median volume per cohort.
- **By-venue breakdown** — thriving / not-dead share and median reserve per
  Solana DEX/launchpad across the sampled cohorts.
- **Survivors table** — deepest still-alive pools from the 30d+ cohorts, with
  Solscan links for pool and mint.
- **Check a mint** — paste any Solana SPL mint; its pools are fetched and the
  deepest is graded alive / zombie / dead against the same thresholds.
- **Share kit** — auto-written weekly note generated from the computed stats,
  downloadable PNG share card, CSV export of the cohort table.

## How CoinGecko API is used

CoinGecko data is the product's engine, not decoration:

| Endpoint | Use |
|---|---|
| `GET /onchain/pools/megafilter?networks=solana&pool_created_hour_min/max=…` (Analyst) | Cohort sampling by pool-age window — the core trick that makes survival-by-age measurable |
| `GET /onchain/networks/solana/tokens/{mint}/pools` | Mint checker |
| `GET /onchain/networks/solana/new_pools`, `trending_pools` | Live context panels |
| `GET /coins/markets?category=solana-ecosystem` | Solana market context strip |

All calls are made **server-side** (Next.js route handlers) with the key read
from the `COINGECKO_API_KEY` environment variable and sent as the
`x-cg-pro-api-key` header to `https://pro-api.coingecko.com/api/v3`. The key
never reaches the browser and is never committed to this repo. Cohort
responses are cached for 1h and mint checks for 60s, keeping usage far under
rate limits.

**Keyless fallback:** with no key set, the app still runs — mint check and
new/trending panels use public GeckoTerminal endpoints, the market strip uses
the public CoinGecko API, and the Analyst-only megafilter cohort panels show
**clearly-labeled sample data** (badge in UI + `mode:"sample"` in the API
payload) so the interface can be evaluated without a key.

## How Solana is used

Every pool, token and cohort is a Solana mainnet DEX pool addressed by mint
and pool address. The venue breakdown covers Solana launchpads/DEXes, every
row links to Solscan, and the mint checker works on any Solana SPL mint.
No wallet connection or signing is required.

## Methodology & honesty

- Cohorts are **samples, not a census**: first 60 pools returned per narrow
  megafilter age window, sorted newest-first. We deliberately do **not** sort
  by reserve/volume — that would cherry-pick winners and inflate survival.
  Venue mix therefore reflects launch volume (launchpads dominate).
- Medians/p90 instead of means: a few huge stablecoin pools would distort
  averages beyond recognition.
- Sample sizes (`n=`) are shown next to every percentage, in the UI, the
  share card and the CSV. Thresholds are stated on-page.
- Sample data (keyless mode) is labeled as such everywhere it appears and is
  never presented as live market data.
- No price predictions, no buy/sell signals.
- "Data by CoinGecko" attribution appears wherever data is shown.

## Run it

```bash
npm install
cp .env.example .env   # optional: paste your CoinGecko Analyst/Pro key
npm run dev            # http://localhost:3000
```

Production runs on **Cloudflare Workers** via the OpenNext adapter
(`@opennextjs/cloudflare`):

```bash
npm run preview   # build + run locally in the Workers runtime
npm run deploy    # build + deploy to Cloudflare Workers
```

Cloudflare dashboard (Workers Builds, Git integration) settings:
Build command `npx opennextjs-cloudflare build`, Deploy command
`npx wrangler deploy`. Set `COINGECKO_API_KEY` as a Worker secret /
environment variable in the Cloudflare dashboard (Settings → Variables and
Secrets) — never commit it. Without the key the app still runs in keyless
fallback mode (see above).

## Screenshots

Live production, 11 Dec 2026 (LIVE CoinGecko megafilter mode):

![Half-Life desktop — survival curve](screenshots/desktop-home.png)

![Survival by venue + mint checker (USDC mint graded THRIVING)](screenshots/desktop-mint-check.png)

![Half-Life mobile](screenshots/mobile-home.png)

## Stack

Next.js (App Router) + TypeScript on Cloudflare Workers (OpenNext adapter),
hand-rolled SVG charts, no database, no paid services.
