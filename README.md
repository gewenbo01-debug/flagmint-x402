# FlagMint x402 · Zero-DB Signed Feature Flags & Sticky Rollout Engine

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-flagmint-x402-fb3a6be2/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-flagmint-x402-fb3a6be2)

Replace $120/mo LaunchDarkly & $45-$99/mo Flagsmith plans with sub-0.2ms SHA-256 sticky bucketing, Ed25519-signed `FM1` flag bundles, and a 10-rule CI stale-flag hygiene gate. Zero external dependencies.

## Links
- **Live:** [flagmint.psyverse.fun](https://flagmint.psyverse.fun)
- **Bundle Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Payment Portal:** [psyverse.fun/payment](https://psyverse.fun/payment)
- **GitHub:** [github.com/gewenbo01-debug/flagmint-x402](https://github.com/gewenbo01-debug/flagmint-x402)

## Quick Start (Zero-Network CLI & MCP)
```bash
npx -y github:gewenbo01-debug/flagmint-x402 --stdio
npx -y github:gewenbo01-debug/flagmint-x402 --scan-dir .
npx -y github:gewenbo01-debug/flagmint-x402 --mint --sample
npx -y github:gewenbo01-debug/flagmint-x402 --tco --seats 5 --mau 50000
```

## x402 Base USDC Endpoints
- `POST /api/flag/audit` ($0.002 USDC) — 10-rule flag hygiene & stale rollout audit (`FLG-01`..`FLG-10`)
- `POST /api/flag/mint-signed` ($0.003 USDC) — Ed25519 signed `FM1` flag manifest + `<0.2ms` evaluator
- `POST /api/flag/evaluate` ($0.002 USDC) — Verify `FM1` signature + deterministic SHA-256 cohorts
- `GET /api/flag/fixtures` ($0.002 USDC) — Calibrated fixtures & LaunchDarkly TCO benchmark

## Part of Psyverse
Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun) (`gewenbo.eth`).
