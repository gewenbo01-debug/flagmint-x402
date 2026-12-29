import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  FLAGMINT_GUIDES,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { generateFlagFixtures, getSampleAudit, getSampleEvaluate, getSampleMint } from "./flagEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/flag/audit`,
      pricing: "$0.002 USDC (Base)",
      description:
        "10-rule feature flag hygiene & stale rollout audit (Math.random flicker, missing fallback, PII targeting, expired sunsetAt) ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.auditAtomic,
        "10-Rule Feature Flag Hygiene Audit ($0.002 Base USDC)",
        `${baseUrl}/api/flag/audit`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/flag/mint-signed`,
      pricing: "$0.003 USDC (Base)",
      description:
        "Mint a zero-DB Ed25519 signed FM1 feature flag rollout manifest with sticky salts, variants & <0.2ms edge evaluator ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.mintAtomic,
        "Ed25519 Signed FM1 Flag Bundle Mint ($0.003 Base USDC)",
        `${baseUrl}/api/flag/mint-signed`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/flag/evaluate`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Verify an FM1 Ed25519 bundle & compute deterministic SHA-256 sticky rollout buckets & variants ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.evaluateAtomic,
        "FM1 Bundle Verifier & Sticky Rollout Evaluator ($0.002 Base USDC)",
        `${baseUrl}/api/flag/evaluate`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/flag/fixtures`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Generate calibrated feature-flag anti-pattern fixtures, clean Ed25519 bundle & LaunchDarkly/Flagsmith TCO benchmark ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Feature Flag & TCO Benchmark Fixtures ($0.002 Base USDC)",
        `${baseUrl}/api/flag/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Zero-DB Ed25519 Signed Feature Flags & Sticky Rollout Engine`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-DB Ed25519 signed feature flag & SHA-256 sticky rollout engine, LaunchDarkly/Flagsmith TCO calculator & 10-rule flag hygiene audit via x402 ($0.002), Streamable HTTP MCP & CLI.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/flag/audit", method: "POST", priceUsd: "0.002", amountAtomic: PRICING.auditAtomic },
        { path: "/api/flag/mint-signed", method: "POST", priceUsd: "0.003", amountAtomic: PRICING.mintAtomic },
        { path: "/api/flag/evaluate", method: "POST", priceUsd: "0.002", amountAtomic: PRICING.evaluateAtomic },
        { path: "/api/flag/fixtures", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.fixturesAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleAudit = getSampleAudit("flicker_random_and_missing_fallback");
  const sampleMint = getSampleMint();
  const sampleEval = getSampleEvaluate();
  const sampleFixtures = generateFlagFixtures();

  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-DB Ed25519 Signed Feature Flags, SHA-256 Sticky Rollout Engine & LaunchDarkly/Flagsmith TCO Calculator via x402 ($0.002) & MCP.",
      contact: { name: "Psyverse", url: PAYMENT_PORTAL },
      "x-guidance": `1. Test FREE /api/health, /api/sample/audit, /api/sample/mint, /api/sample/evaluate, /api/sample/tco, or /mcp first. 2. Paid x402 routes require EIP-3009 Base USDC to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002-$0.003). 3. Self-host the $19 FlagMint Kit via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/audit": {
        get: {
          operationId: "getSampleFlagAudit",
          summary: "Free calibrated feature-flag hygiene & stale-rollout audit sample",
          security: [],
          responses: { "200": { description: "Deterministic flag audit JSON" } },
        },
      },
      "/api/sample/mint": {
        get: {
          operationId: "getSampleFlagMint",
          summary: "Free sample Ed25519 signed FM1 feature flag bundle & evaluator snippet",
          security: [],
          responses: { "200": { description: "Signed FM1 flag bundle JSON" } },
        },
      },
      "/api/sample/evaluate": {
        get: {
          operationId: "getSampleFlagEvaluate",
          summary: "Free sample sub-0.2ms Ed25519 flag bundle verification & sticky cohort evaluation",
          security: [],
          responses: { "200": { description: "Rollout evaluation result JSON" } },
        },
      },
      "/api/sample/tco": {
        get: {
          operationId: "getSampleFlagTco",
          summary: "Free LaunchDarkly vs Flagsmith vs ConfigCat vs FlagMint TCO comparison",
          security: [],
          responses: { "200": { description: "TCO & annual savings JSON" } },
        },
      },
      "/api/flag/audit": {
        post: {
          operationId: "auditFeatureFlags",
          summary: "Audit flag code or manifest for Math.random() flicker, missing fallback, PII & expired sunsetAt ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.002",
            currency: "USDC",
            network: "eip155:8453",
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    codeText: { type: "string" },
                    manifest: { type: "object" },
                  },
                },
                example: {
                  codeText: "const on = Math.random() < 0.2; const mode = flags.newCheckout;",
                  manifest: { flags: [{ key: "new-checkout", rolloutPct: 20, sunsetAt: "2025-11-01T00:00:00Z" }] },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Deterministic flag audit JSON",
              content: { "application/json": { example: sampleAudit } },
            },
            "402": { description: "Payment Required (x402 EIP-3009 Base USDC)" },
          },
        },
      },
      "/api/flag/mint-signed": {
        post: {
          operationId: "mintSignedFlagBundle",
          summary: "Mint a zero-DB Ed25519 signed FM1 flag bundle & edge evaluator snippet ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.003",
            currency: "USDC",
            network: "eip155:8453",
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    appId: { type: "string" },
                    env: { type: "string" },
                    validDays: { type: "number" },
                    flags: { type: "array" },
                  },
                },
                example: {
                  appId: "sovereign-ai-saas",
                  env: "production",
                  validDays: 30,
                  flags: [{ key: "ai-model-sonnet4-canary", salt: "2026-q4", rolloutPct: 25, killSwitch: false }],
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Signed FM1 flag bundle & verifier snippet",
              content: { "application/json": { example: { ok: true, algorithm: sampleMint.algorithm, bundle: sampleMint.bundle } } },
            },
            "402": { description: "Payment Required (x402 EIP-3009 Base USDC)" },
          },
        },
      },
      "/api/flag/evaluate": {
        post: {
          operationId: "evaluateFlagBundle",
          summary: "Verify an FM1 Ed25519 bundle & compute deterministic SHA-256 sticky rollout buckets ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.002",
            currency: "USDC",
            network: "eip155:8453",
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    bundle: { type: "string" },
                    publicKeyPem: { type: "string" },
                    context: { type: "object" },
                  },
                },
                example: {
                  bundle: sampleMint.bundle,
                  publicKeyPem: sampleMint.publicKeyPem,
                  context: { subjectId: "usr_alice_42", plan: "pro", env: "production" },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Verification & sticky evaluation result",
              content: { "application/json": { example: sampleEval } },
            },
            "402": { description: "Payment Required (x402 EIP-3009 Base USDC)" },
          },
        },
      },
      "/api/flag/fixtures": {
        get: {
          operationId: "getFlagFixtures",
          summary: "Calibrated feature flag fixtures & LaunchDarkly TCO benchmark ($0.002 Base USDC)",
          parameters: [
            {
              name: "scenario",
              in: "query",
              required: false,
              schema: { type: "string", default: "all" },
              description: "Fixture scenario key or 'all'",
            },
          ],
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.002",
            currency: "USDC",
            network: "eip155:8453",
          },
          responses: {
            "200": {
              description: "Calibrated fixtures and TCO JSON",
              content: { "application/json": { example: sampleFixtures } },
            },
            "402": { description: "Payment Required (x402 EIP-3009 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  const guideLines = FLAGMINT_GUIDES.map((g) => `- ${baseUrl}/guides/${g.slug}: ${g.title}`).join("\n");
  return `# ${SERVICE_NAME}
> Zero-database Ed25519 signed feature flag & SHA-256 sticky rollout engine, LaunchDarkly/Flagsmith TCO calculator & 10-rule flag hygiene firewall via x402 ($0.002 Base USDC), Streamable HTTP MCP & zero-network CLI.

## Free Verification & Playground Endpoints
- GET ${baseUrl}/api/health
- GET ${baseUrl}/api/sample/audit
- GET ${baseUrl}/api/sample/mint
- GET ${baseUrl}/api/sample/evaluate
- GET ${baseUrl}/api/sample/tco
- POST ${baseUrl}/api/preview
- POST ${baseUrl}/mcp (Streamable HTTP JSON-RPC; 4 readOnlyHint tools)

## Paid x402 Endpoints (Base Mainnet USDC -> ${PAY_TO_ADDRESS})
- POST ${baseUrl}/api/flag/audit ($0.002 Base USDC)
- POST ${baseUrl}/api/flag/mint-signed ($0.003 Base USDC)
- POST ${baseUrl}/api/flag/evaluate ($0.002 Base USDC)
- GET ${baseUrl}/api/flag/fixtures ($0.002 Base USDC)

## Self-Host MIT Kit ($19) & Bundle ($59)
- POST ${baseUrl}/api/verify-tx (5-chain USDC/USDT verification for $19 FlagMint Rollout Kit ZIP)
- Full All-103-Kit Bundle: ${HUB_URL}
- Payment Portal: ${PAYMENT_PORTAL}
- GitHub & CLI: ${GITHUB_REPO_URL} (npx -y github:gewenbo01-debug/flagmint-x402 --stdio)

## Guides
${guideLines}
`;
}
