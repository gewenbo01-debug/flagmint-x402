export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/flagmint-x402";
export const SERVICE_NAME = "FlagMint x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://flagmint.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/flagmint-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/flagmint-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/flagmint-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";

export const FLAG_SIGNING_SECRET =
  process.env.FLAG_SIGNING_SECRET || "flagmint-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  auditUsd: 0.002,
  auditAtomic: "2000",
  mintUsd: 0.003,
  mintAtomic: "3000",
  evaluateUsd: 0.002,
  evaluateAtomic: "2000",
  fixturesUsd: 0.002,
  fixturesAtomic: "2000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { mode: "audit", scenario: "flicker_random_and_missing_fallback", label: "Math.random() Flicker + Missing Fallback + Expired Sunset (BLOCK)" },
  { mode: "audit", scenario: "pii_targeting_and_unbounded_pct", label: "Client PII Targeting + Unbounded >100% Rollout (BLOCK)" },
  { mode: "mint", scenario: "ed25519_canary_bundle", label: "Mint Real Ed25519 Signed FM1 Flag Bundle + Edge Evaluator" },
  { mode: "evaluate", scenario: "ed25519_canary_bundle", label: "Verify FM1 Bundle & Compute Sticky SHA-256 Cohort in <0.2ms" },
  { mode: "tco", scenario: "launchdarkly_5_seats_50k_mau", label: "LaunchDarkly / Flagsmith / ConfigCat vs FlagMint Savings" },
  { mode: "audit", scenario: "clean_sticky_ed25519", label: "Hardened SHA-256 Sticky Rollout + Ed25519 Manifest (ALLOW)" },
];

export const FLAGMINT_GUIDES = [
  {
    slug: "launchdarkly-free-self-hosted-alternative",
    title: "LaunchDarkly Self-Hosted Alternative: Zero-DB Signed Feature Flags",
    description:
      "Replace $10-$20/seat/mo LaunchDarkly and $45-$99/mo Flagsmith plans with sub-0.2ms SHA-256 sticky bucketing, Ed25519 signed flag bundles, and zero Redis dependency.",
    summary:
      "Hosted feature-flag SaaS tools charge $540-$2,400+/year per small team and introduce streaming SDK dependencies just to evaluate deterministic percentage rollouts that fit in 45 lines of node:crypto.",
    competitor: "LaunchDarkly / Flagsmith / ConfigCat ($45-$200+/mo SaaS)",
    competitorRule:
      "Choose LaunchDarkly if your enterprise needs SOC2 audit workflows across 500+ non-technical product managers; choose FlagMint FM1 bundles when you want $0/mo fixed fees, <0.2ms edge evaluation, and Git-versioned releases.",
    pitfalls: [
      "Using Math.random() < 0.1 inside request handlers so users flip between new and old UI on every refresh.",
      "Evaluating flags without a safe default fallback, throwing TypeError when a remote manifest is missing.",
      "Leaving 100%-rolled-out flags past their sunsetAt date inside billing and checkout code paths.",
    ],
    rows: [
      ["Monthly SaaS Cost", "$0/mo self-hosted (MIT kit $19 or $0.002/call)", "$45-$200+/mo per team & MAU overages"],
      ["Evaluation Latency", "< 0.2ms local SHA-256 + Ed25519 verify", "15-180ms SDK bootstrap / SSE stream dependency"],
      ["Edge & AI Agent Support", "Works offline in Cloudflare Workers, Node, CLI & MCP", "Requires API keys, polling daemons, or seat licenses"],
    ],
    faqs: [
      {
        q: "How does FlagMint keep percentage rollouts sticky without a database?",
        a: "It hashes flagKey + salt + subjectId with SHA-256 and maps the first 32 bits modulo 10000 into basis points [0..9999], guaranteeing identical cohort placement across every server and edge worker.",
      },
      {
        q: "How do edge workers trust a static flag JSON without polling a SaaS API?",
        a: "CI signs the entire flag manifest with a private Ed25519 key into an FM1.<payload>.<sig> bundle; edge runtimes embed only the public key and verify integrity in under 0.3ms.",
      },
    ],
  },
  {
    slug: "deterministic-sticky-bucketing-sha256",
    title: "Deterministic Sticky Rollout Bucketing in Node.js Without Redis",
    description:
      "Implement correlated-free SHA-256 percentage rollouts and weighted A/B variants in Node.js and Edge runtimes with zero external dependencies.",
    summary:
      "Naive modulo hashing without per-flag salts correlates every experiment so the same 10% of users receive every experimental feature at once; salted SHA-256 basis-point hashing isolates each rollout cleanly.",
    competitor: "Custom Math.random() or Unsalted User-ID Modulo",
    competitorRule:
      "Choose simple allowlists for 3 internal beta accounts; choose salted SHA-256 basis-point hashing whenever launching 1%->10%->50%->100% canary rollouts or multi-variant AI model routing.",
    pitfalls: [
      "Hashing only userId without flagKey or salt, causing all experiments to hit the exact same 10% slice.",
      "Passing undefined userId into bucketing functions so anonymous users hash to the string 'undefined'.",
      "Allocating variant weights that sum to 90 or 110 instead of 100.",
    ],
    rows: [
      ["Dependencies", "0 npm packages (built-in node:crypto)", "SDKs + Redis/Statsig client bundles"],
      ["Precision", "0.01% granularity (0..9999 basis points)", "Coarse integer % or flickering random"],
      ["Cross-Flag Independence", "Salted per flagKey:rolloutSalt", "Correlated cohorts if unsalted"],
    ],
    faqs: [
      {
        q: "Why use 0..9999 basis points instead of 0..99?",
        a: "Basis points let you safely test 0.1% or 0.5% AI model/checkout canaries on high-traffic endpoints before ramping to 5% and 25%.",
      },
      {
        q: "Can AI agents use this for model routing?",
        a: "Yes — pass tenantId or requestId to assign deterministic canary cohorts between models like claude-sonnet-4 and gpt-4.1 with an instant killSwitch.",
      },
    ],
  },
  {
    slug: "ed25519-signed-feature-flag-bundles",
    title: "Ed25519 Signed Feature Flag Manifests for Edge & Next.js Apps",
    description:
      "Prevent client-side feature flag tampering and CDN config poisoning using native node:crypto Ed25519 FM1 bundles.",
    summary:
      "Unsigned JSON flag files stored on CDNs or localStorage can be modified in transit or by client toggles, unlocking paid tiers or disabled admin routes; Ed25519 signing locks integrity end-to-end.",
    competitor: "Plain JSON Configs / NEXT_PUBLIC_ Feature Toggles",
    competitorRule:
      "Choose plain env booleans for build-time static flags; choose Ed25519-signed FM1 bundles for dynamic canary manifests, paid entitlements, and instant kill-switches served via CDN or KV.",
    pitfalls: [
      "Exposing NEXT_PUBLIC_ENABLE_ADMIN_BILLING=true or trusting query string ?beta=1 in production.",
      "Deploying unsigned JSON flag files from object storage without signature verification.",
      "Omitting exp timestamps on emergency override bundles so stale rules stay active forever.",
    ],
    rows: [
      ["Tamper Resistance", "Ed25519 signature fails instantly on 1-byte edit", "Zero integrity check on plain JSON"],
      ["Secret Exposure", "Public key only in edge/app runtime", "Symmetric secrets or env leaks"],
      ["Verification Speed", "< 0.3ms in Node 20+ and WebCrypto", "Network call or unverified JSON.parse"],
    ],
    faqs: [
      {
        q: "What happens if someone modifies rolloutPct inside an FM1 bundle?",
        a: "The Ed25519 signature verification immediately rejects the tampered payload and falls back to safe default flag values.",
      },
      {
        q: "Can I embed an expiration timestamp in a flag bundle?",
        a: "Yes — FM1 payloads support issuedAt and exp timestamps so stale cached CDN snapshots automatically fail closed.",
      },
    ],
  },
  {
    slug: "stale-feature-flag-hygiene-audit",
    title: "10-Rule Stale Feature Flag & Rollout Debt CI Gate",
    description:
      "Automatically catch Math.random() flicker, missing defaults, PII in targeting rules, and expired sunsetAt flags before they break production.",
    summary:
      "Knight Capital famously lost $440M from a single reused stale flag; running a deterministic 10-rule CI gate blocks dead branches, missing fallbacks, and PII leaks before merge.",
    competitor: "Manual Code Review / Paid Flag Debt Add-ons",
    competitorRule:
      "Choose enterprise flag platforms only if you already pay for them across 50+ engineers; choose FlagMint CI audit to enforce all 10 rollout hygiene rules in 5ms on every PR for free.",
    pitfalls: [
      "Reusing an old flag key name for a completely different feature years later.",
      "Writing raw emails or API tokens into client-side targeting rule arrays.",
      "Leaving flags at 100% past sunsetAt with no owner or cleanup ticket.",
    ],
    rows: [
      ["Audit Latency", "< 5ms deterministic rule scan", "Manual grep or $99/mo SaaS add-on"],
      ["Rules Covered", "10 concrete runtime & schema checks (FLG-01..10)", "Basic stale-date reminders only"],
      ["CI Integration", "Zero-network npx CLI & GitHub Action YAML", "Requires SaaS PAT & API token"],
    ],
    faqs: [
      {
        q: "Which flag mistakes does FlagMint catch immediately?",
        a: "It catches Math.random() non-determinism, missing fallbacks, expired sunsetAt flags, PII/secrets in targeting rules, invalid variant weights, and unsigned manifests.",
      },
      {
        q: "Does the CLI require an account or network access in CI?",
        a: "No — flagmint-x402 --scan-dir . runs 100% offline in CI with zero external network calls.",
      },
    ],
  },
  {
    slug: "ai-model-canary-rollout-without-saas",
    title: "AI Agent & LLM Canary Rollouts Without Expensive Feature Flag SaaS",
    description:
      "Route 5% of agent traffic to new LLM prompts or models deterministically with instant kill-switches and Base USDC x402 verification.",
    summary:
      "Shipping prompt changes or new model versions to 100% of production agents causes silent regressions; deterministic sticky cohorts plus instant kill-switches keep rollouts safe at $0/mo.",
    competitor: "Hosted Prompt/Flag Routers ($49-$199/mo)",
    competitorRule:
      "Choose hosted observability suites if you need full trace storage; choose FlagMint + EvalGate when you want deterministic 5%/25%/100% model canary routing with zero monthly fees.",
    pitfalls: [
      "Switching model providers for 100% of users without a sticky canary percentage or kill-switch.",
      "Changing cohorts mid-session when a user retries a failed agent request.",
      "Mixing PII user emails into prompt routing logs.",
    ],
    rows: [
      ["Canary Routing", "Sticky 0.01%..100% per tenantId or sessionId", "All-or-nothing env var flip"],
      ["Emergency Stop", "Top-level killSwitch overrides rollout to false", "Requires full redeploy"],
      ["Agent Compatibility", "Native Streamable HTTP MCP + Base USDC x402", "Browser-only SaaS dashboards"],
    ],
    faqs: [
      {
        q: "How does killSwitch work in FlagMint?",
        a: "Setting killSwitch: true on any flag immediately forces evaluation to the safe fallback regardless of rolloutPct or allowlist rules.",
      },
      {
        q: "Can an AI agent verify and evaluate a flag bundle via MCP?",
        a: "Yes — the evaluate_flag_bundle MCP tool verifies the Ed25519 signature and computes the exact bucket and variant for any subjectId.",
      },
    ],
  },
];
