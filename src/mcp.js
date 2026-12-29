import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditFlagImplementation,
  calculateFlagTco,
  getSampleAudit,
  getSampleEvaluate,
  getSampleMint,
  mintSignedFlagBundle,
  validateFlagInput,
  verifyAndEvaluateBundle,
} from "./flagEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "audit_feature_flags",
    description:
      "Deterministic 10-rule feature flag hygiene & stale-rollout firewall catching Math.random() flicker, missing defaults, PII in rules, invalid variant weights & expired sunsetAt.",
    annotations: {
      title: "10-Rule Feature Flag Hygiene Audit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        codeText: { type: "string", maxLength: 524288, description: "Source code snippet referencing feature flags" },
        manifest: { type: "object", description: "Flag manifest object with flags array or map" },
        sample: { type: "boolean", description: "Return calibrated flag hygiene leak sample" },
      },
    },
  },
  {
    name: "mint_signed_flag_bundle",
    description:
      "Generate a zero-DB Ed25519 keypair and mint an immutable FM1 feature flag rollout manifest with sticky salts, variants, killSwitch & <0.2ms verifier snippet.",
    annotations: {
      title: "Ed25519 Signed Flag Bundle Mint",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        appId: { type: "string", maxLength: 120, description: "Application identifier" },
        env: { type: "string", maxLength: 40, description: "Target environment (production, staging)" },
        validDays: { type: "number", minimum: 1, maximum: 365, description: "Bundle expiry in days" },
        flags: { type: "array", description: "Array of flag rollout definitions" },
        sample: { type: "boolean", description: "Return calibrated sample FM1 bundle" },
      },
    },
  },
  {
    name: "evaluate_flag_bundle",
    description:
      "Verify an Ed25519 FM1 flag bundle and compute deterministic SHA-256 sticky rollout buckets & variants for any subjectId, or compute LaunchDarkly/Flagsmith TCO savings.",
    annotations: {
      title: "Sticky Rollout Evaluator & TCO",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        bundle: { type: "string", maxLength: 131072, description: "FM1.<payload>.<sig> signed bundle" },
        publicKeyPem: { type: "string", maxLength: 16384, description: "Ed25519 SPKI public key PEM" },
        subjectId: { type: "string", maxLength: 120, description: "User, tenant, or agent ID for sticky cohort" },
        plan: { type: "string", maxLength: 60, description: "Optional context attribute (e.g. pro)" },
        seats: { type: "number", minimum: 1, maximum: 1000, description: "Optional team seats for TCO calculator" },
        monthlyMau: { type: "number", minimum: 1000, maximum: 50000000, description: "Optional MAU for TCO calculator" },
        sample: { type: "boolean", description: "Return calibrated evaluation sample" },
      },
    },
  },
  {
    name: "get_flagmint_health",
    description: "Check FlagMint x402 service health, Base USDC treasury address & Ed25519 rollout engine status.",
    annotations: {
      title: "FlagMint Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function runWithOptionalX402({ headers, baseUrl, pathname, amountAtomic, description, runner }) {
  const paymentPayload = extractPaymentHeader(headers);
  if (paymentPayload) {
    const resourceUrl = `${baseUrl}${pathname}`;
    const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
    if (!settled.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: JSON.stringify(buildPaymentRequiredBody({ amountAtomic, resourceUrl, description })) }],
      };
    }
  }
  const out = await runner();
  return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  const { id, method, params } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") return null;
  if (method === "initialize") {
    return jsonRpcResult(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
    });
  }
  if (method === "ping") return jsonRpcResult(id, {});
  if (method === "tools/list") return jsonRpcResult(id, { tools: TOOL_LIST });

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};

    if (name === "get_flagmint_health") {
      return jsonRpcResult(id, {
        content: [{ type: "text", text: JSON.stringify({ ok: true, service: SERVICE_ID, version: SERVICE_VERSION, canonicalUrl: CANONICAL_URL, tools: TOOL_LIST.length }, null, 2) }],
      });
    }

    if (name === "audit_feature_flags") {
      const err = validateFlagInput(args);
      if (err) return jsonRpcError(id, -32602, err);
      const result = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/flag/audit",
        amountAtomic: PRICING.auditAtomic,
        description: "10-Rule Feature Flag Hygiene Audit ($0.002 Base USDC)",
        runner: async () =>
          args.sample || (!args.codeText && !args.manifest)
            ? getSampleAudit("flicker_random_and_missing_fallback")
            : auditFlagImplementation(args),
      });
      return jsonRpcResult(id, result);
    }

    if (name === "mint_signed_flag_bundle") {
      const result = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/flag/mint-signed",
        amountAtomic: PRICING.mintAtomic,
        description: "Ed25519 Signed FM1 Flag Bundle Mint ($0.003 Base USDC)",
        runner: async () => (args.sample ? getSampleMint() : mintSignedFlagBundle(args)),
      });
      return jsonRpcResult(id, result);
    }

    if (name === "evaluate_flag_bundle") {
      const result = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/flag/evaluate",
        amountAtomic: PRICING.evaluateAtomic,
        description: "Verify FM1 Bundle & Sticky Rollout Evaluator ($0.002 Base USDC)",
        runner: async () => {
          if (args.seats || args.monthlyMau) {
            return calculateFlagTco(args);
          }
          if (args.sample || (!args.bundle && !args.publicKeyPem)) {
            return getSampleEvaluate();
          }
          return verifyAndEvaluateBundle({
            bundle: args.bundle,
            publicKeyPem: args.publicKeyPem,
            context: { subjectId: args.subjectId || "usr_alice_42", plan: args.plan || "pro", env: "production" },
          });
        },
      });
      return jsonRpcResult(id, result);
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${name}`);
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
