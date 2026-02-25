# LGM Faucet (TanStack Start + Cloudflare Workers)

Public faucet app with a clean card-based UI (Uniswap-inspired), built using TanStack Start, shadcn/ui, and viem.

This project sends native `LGM` directly from a faucet wallet through RPC.

## Preview

![LGM Faucet UI](public/Screenshot_faucet.png)

## Features

- Centered faucet card UI with shadcn/ui components
- Mobile-first responsive design with animated dotted background
- Server-side faucet execution via `createServerFn`
- Configurable drip amount using `FAUCET_AMOUNT`
- Cloudflare Workers deployment support via Nitro preset

## Tech Stack

- React + TypeScript
- TanStack Start / TanStack Router
- shadcn/ui + Tailwind CSS v4
- viem (wallet + RPC transaction)
- Nitro (Cloudflare Workers preset)

## Project Structure

- `src/routes/index.tsx` - main faucet page + server functions
- `src/styles.css` - theme, typography, background animation
- `.env.example` - public env template

## Environment Variables

Copy `.env.example` to `.env` for local development.

```bash
cp .env.example .env
```

Required variables:

- `FAUCET_PRIVATE_KEY` - private key of faucet wallet (secret, never commit)
- `FAUCET_RPC_URL` - RPC endpoint used to send transactions
- `FAUCET_AMOUNT` - drip amount in native token unit (supports decimals, up to 18)

Example:

```env
FAUCET_PRIVATE_KEY=0xYOUR_PRIVATE_KEY
FAUCET_RPC_URL=https://rpc-mainnet.livingmission.app
FAUCET_AMOUNT=20000
```

## Local Development

Install dependencies:

```bash
bun install
```

Run dev server:

```bash
bun run dev
```

Build production:

```bash
bun run build
```

## Deploy to Cloudflare Workers

Build with Cloudflare preset:

```bash
NITRO_PRESET=cloudflare_module bun run build
```

Deploy (example with account id):

```bash
CLOUDFLARE_ACCOUNT_ID=<your_account_id> npx wrangler --cwd .output deploy --var "FAUCET_RPC_URL:https://rpc-mainnet.livingmission.app" --var "FAUCET_AMOUNT:20000"
```

Set secret private key:

```bash
CLOUDFLARE_ACCOUNT_ID=<your_account_id> npx wrangler --cwd .output secret put FAUCET_PRIVATE_KEY --name faucet-dev
```

## Cloudflare Access (Optional)

If Cloudflare Access is enabled on the Worker domain, users must pass Access policy checks first.

For strict security, validate Access JWT in your Worker using:

- Access `aud` value
- JWKs endpoint (`/cdn-cgi/access/certs`)

## Security Notes

- Keep `.env` private. Only commit `.env.example`.
- Use a dedicated faucet wallet with limited balance.
- Add rate limiting, CAPTCHA, and abuse prevention before mainnet/public launch.

## Open Source Notes

This repository is ready to be public. Before publishing, make sure:

- No secrets are committed
- `FAUCET_PRIVATE_KEY` is stored as secret in deployment platform
- You add a `LICENSE` file that matches your open source policy
