import crypto from "node:crypto";

const MAX_CODE_LEN = 512 * 1024;
const ONE_DAY_MS = 86400 * 1000;

function toB64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromB64Url(str) {
  const norm = String(str).replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm.length % 4 === 0 ? "" : "=".repeat(4 - (norm.length % 4));
  return Buffer.from(norm + pad, "base64");
}

function sortDeep(val) {
  if (Array.isArray(val)) return val.map(sortDeep);
  if (val && typeof val === "object") {
    return Object.fromEntries(
      Object.keys(val)
        .sort()
        .map((k) => [k, sortDeep(val[k])])
    );
  }
  return val;
}

function canonicalJson(val) {
  return JSON.stringify(sortDeep(val));
}

export function validateFlagInput(args = {}) {
  if (!args || typeof args !== "object") return "Request body must be a JSON object";
  if (args.codeText !== undefined && typeof args.codeText !== "string") return "codeText must be a string";
  if (args.codeText && args.codeText.length > MAX_CODE_LEN) return "codeText exceeds 512KB limit";
  if (args.manifest !== undefined && (typeof args.manifest !== "object" || args.manifest === null)) {
    return "manifest must be a JSON object";
  }
  if (args.bundle !== undefined && typeof args.bundle !== "string") return "bundle must be a string";
  return null;
}

export function computeStickyBucket(flagKey, salt, subjectId) {
  const input = `${String(flagKey || "default")}:${String(salt || "v1")}:${String(subjectId || "anonymous")}`;
  const digest = crypto.createHash("sha256").update(input, "utf8").digest();
  const uint32 = digest.readUInt32BE(0);
  const basisPoints = uint32 % 10000; // 0..9999 (0.01% precision)
  return {
    basisPoints,
    percent: Number((basisPoints / 100).toFixed(2)),
    hashPrefix: digest.toString("hex").slice(0, 12),
  };
}

export function normalizeManifestFlags(rawFlags = {}) {
  if (Array.isArray(rawFlags)) {
    return rawFlags.filter((f) => f && typeof f === "object" && f.key);
  }
  if (rawFlags && typeof rawFlags === "object") {
    return Object.entries(rawFlags).map(([key, cfg]) => ({
      key,
      ...(typeof cfg === "object" && cfg !== null ? cfg : { defaultValue: Boolean(cfg), rolloutPct: cfg ? 100 : 0 }),
    }));
  }
  return [];
}

export function evaluateSingleFlag(flag, context = {}) {
  const key = String(flag?.key || "unknown");
  const defaultValue = flag?.defaultValue !== undefined ? flag.defaultValue : false;
  const fallback = flag?.fallback !== undefined ? flag.fallback : defaultValue;
  const subjectId = context.subjectId || context.userId || context.tenantId || "anonymous";
  const env = context.env || "production";

  if (flag?.killSwitch === true || flag?.archived === true) {
    return {
      key,
      enabled: Boolean(fallback),
      variant: flag?.fallbackVariant || (fallback ? "on" : "off"),
      reason: flag?.killSwitch ? "kill_switch_active" : "archived_flag",
      bucket: null,
    };
  }

  if (Array.isArray(flag?.envs) && flag.envs.length > 0 && !flag.envs.includes(env)) {
    return {
      key,
      enabled: Boolean(fallback),
      variant: "off",
      reason: "env_excluded",
      bucket: null,
    };
  }

  const blocklist = Array.isArray(flag?.blocklist) ? flag.blocklist.map(String) : [];
  if (blocklist.includes(String(subjectId))) {
    return {
      key,
      enabled: false,
      variant: "off",
      reason: "subject_blocklist",
      bucket: null,
    };
  }

  const allowlist = Array.isArray(flag?.allowlist) ? flag.allowlist.map(String) : [];
  if (allowlist.includes(String(subjectId))) {
    return {
      key,
      enabled: true,
      variant: flag?.allowVariant || "canary",
      reason: "subject_allowlist",
      bucket: null,
    };
  }

  if (flag?.rules && Array.isArray(flag.rules)) {
    for (const rule of flag.rules) {
      if (!rule || !rule.attr) continue;
      const actual = context[rule.attr];
      const values = Array.isArray(rule.in) ? rule.in : rule.eq !== undefined ? [rule.eq] : [];
      if (actual !== undefined && values.includes(actual)) {
        return {
          key,
          enabled: rule.enabled !== undefined ? Boolean(rule.enabled) : true,
          variant: rule.variant || "targeted",
          reason: `rule:${rule.attr}`,
          bucket: null,
        };
      }
    }
  }

  const pct = Number(flag?.rolloutPct ?? (defaultValue ? 100 : 0));
  const clampedPct = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;
  const bucket = computeStickyBucket(key, flag?.salt || "v1", subjectId);
  const thresholdBp = Math.round(clampedPct * 100);
  const enabled = bucket.basisPoints < thresholdBp;

  let variant = enabled ? "on" : "off";
  if (enabled && Array.isArray(flag?.variants) && flag.variants.length > 0) {
    let cursor = 0;
    const varBucket = computeStickyBucket(`${key}:variant`, flag?.salt || "v1", subjectId);
    for (const v of flag.variants) {
      cursor += Math.round(Number(v.weight || 0) * 100);
      if (varBucket.basisPoints < cursor) {
        variant = String(v.name || "variant");
        break;
      }
    }
  }

  return {
    key,
    enabled,
    variant,
    reason: enabled ? "sticky_rollout_match" : "outside_rollout_pct",
    bucket,
    thresholdBp,
  };
}

export function mintSignedFlagBundle({
  appId = "sovereign-saas",
  env = "production",
  flags = null,
  validDays = 30,
  privateKeyPem = null,
  publicKeyPem = null,
} = {}) {
  let priv = privateKeyPem;
  let pub = publicKeyPem;
  if (!priv || !pub) {
    const pair = crypto.generateKeyPairSync("ed25519", {
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    priv = pair.privateKey;
    pub = pair.publicKey;
  }

  const flagList = normalizeManifestFlags(
    flags || [
      {
        key: "ai-model-sonnet4-canary",
        salt: "2026-q4",
        rolloutPct: 25,
        defaultValue: false,
        killSwitch: false,
        allowlist: ["usr_founder"],
        sunsetAt: new Date(Date.now() + 90 * ONE_DAY_MS).toISOString(),
        variants: [
          { name: "claude-sonnet-4", weight: 50 },
          { name: "gpt-4.1", weight: 50 },
        ],
      },
      {
        key: "zero-fee-usdc-checkout",
        salt: "checkout-v2",
        rolloutPct: 50,
        defaultValue: false,
        killSwitch: false,
        rules: [{ attr: "plan", in: ["pro", "enterprise"], enabled: true, variant: "usdc-fast" }],
        sunsetAt: new Date(Date.now() + 60 * ONE_DAY_MS).toISOString(),
      },
    ]
  );

  const now = Date.now();
  const days = Math.max(1, Math.min(365, Number(validDays) || 30));
  const payload = {
    v: 1,
    appId: String(appId),
    env: String(env),
    iat: now,
    exp: now + days * ONE_DAY_MS,
    jti: `fm_${crypto.randomBytes(8).toString("hex")}`,
    flags: flagList,
  };

  const payloadB64 = toB64Url(canonicalJson(payload));
  const sig = crypto.sign(null, Buffer.from(payloadB64, "utf8"), priv);
  const bundle = `FM1.${payloadB64}.${toB64Url(sig)}`;

  const verifierSnippet = `import crypto from "node:crypto";
export function verifyAndEval(bundle, pubPem, flagKey, subjectId) {
  const [prefix, payloadB64, sigB64] = String(bundle).split(".");
  if (prefix !== "FM1") throw new Error("Invalid bundle");
  const ok = crypto.verify(null, Buffer.from(payloadB64, "utf8"), pubPem, Buffer.from(sigB64, "base64url"));
  if (!ok) throw new Error("Tampered FM1 signature");
  const data = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  if (Date.now() > data.exp) throw new Error("Expired FM1 bundle");
  const f = data.flags.find((x) => x.key === flagKey);
  if (!f || f.killSwitch) return Boolean(f?.defaultValue);
  const bp = crypto.createHash("sha256").update(\`\${f.key}:\${f.salt || "v1"}:\${subjectId}\`).digest().readUInt32BE(0) % 10000;
  return bp < Math.round((f.rolloutPct || 0) * 100);
}`;

  return {
    ok: true,
    format: "FM1.<base64url-payload>.<base64url-ed25519-sig>",
    algorithm: "Ed25519",
    bundle,
    payload,
    publicKeyPem: pub,
    privateKeyPem: priv,
    verifierSnippet,
  };
}

export function verifyAndEvaluateBundle({
  bundle = "",
  publicKeyPem = "",
  manifest = null,
  context = {},
  flagKeys = null,
} = {}) {
  const startNs = process.hrtime.bigint();
  let resolvedManifest = manifest;
  let signatureVerified = null;
  let bundleMeta = null;

  if (bundle) {
    const parts = String(bundle).trim().split(".");
    if (parts.length !== 3 || parts[0] !== "FM1") {
      return { ok: false, valid: false, reason: "invalid_fm1_format" };
    }
    if (!publicKeyPem) {
      return { ok: false, valid: false, reason: "missing_public_key_pem" };
    }
    const [, payloadB64, sigB64] = parts;
    let verified = false;
    try {
      verified = crypto.verify(
        null,
        Buffer.from(payloadB64, "utf8"),
        publicKeyPem,
        fromB64Url(sigB64)
      );
    } catch {
      return { ok: false, valid: false, reason: "invalid_key_or_signature" };
    }
    if (!verified) {
      return { ok: false, valid: false, reason: "signature_mismatch" };
    }
    const parsed = JSON.parse(fromB64Url(payloadB64).toString("utf8"));
    if (parsed.exp && Date.now() > Number(parsed.exp)) {
      return { ok: false, valid: false, reason: "bundle_expired", exp: parsed.exp };
    }
    signatureVerified = true;
    resolvedManifest = parsed;
    bundleMeta = { appId: parsed.appId, env: parsed.env, jti: parsed.jti, exp: parsed.exp };
  }

  const flagList = normalizeManifestFlags(resolvedManifest?.flags || resolvedManifest || []);
  const targetFlags = Array.isArray(flagKeys) && flagKeys.length > 0
    ? flagList.filter((f) => flagKeys.includes(f.key))
    : flagList;

  const evaluations = {};
  for (const flag of targetFlags) {
    evaluations[flag.key] = evaluateSingleFlag(flag, context);
  }

  const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
  return {
    ok: true,
    valid: true,
    signatureVerified,
    bundleMeta,
    context: {
      subjectId: context.subjectId || context.userId || context.tenantId || "anonymous",
      env: context.env || resolvedManifest?.env || "production",
    },
    flagCount: targetFlags.length,
    evaluations,
    evaluationLatencyMs: Number(elapsedMs.toFixed(3)),
  };
}

export function auditFlagImplementation({ codeText = "", manifest = null, nowMs = Date.now() } = {}) {
  const findings = [];
  const addFinding = (ruleId, severity, title, detail, fix) => {
    findings.push({ ruleId, severity, title, detail, fix });
  };

  const code = String(codeText || "");
  if (code) {
    if (/Math\.random\s*\(|Date\.now\s*\(\s*\)\s*%/i.test(code)) {
      addFinding(
        "FLG-01",
        "HIGH",
        "Non-deterministic Math.random() / Date.now() rollout",
        "Random or timestamp modulo checks cause users to flicker between cohorts on every request or reload.",
        "Replace Math.random() with deterministic SHA-256 basis-point bucketing over `${flagKey}:${salt}:${subjectId}`."
      );
    }

    if (
      /flags\[[^\]]+\]|flags\.[a-zA-Z0-9_]+|getFlag\s*\(/i.test(code) &&
      !/(\?\?|defaultValue|fallback|\|\|\s*(?:false|true|['"]))/.test(code)
    ) {
      addFinding(
        "FLG-02",
        "MEDIUM",
        "Missing safe default fallback on flag lookup",
        "Reading flag properties without `?? false` or an explicit fallback throws or silently turns truthy on undefined.",
        "Always supply an explicit safe default (`getFlag('new-billing', false)`) so missing manifests fail closed."
      );
    }

    if (/if\s*\(\s*(?:true|false)\s*&&|\|\|\s*true\b/i.test(code)) {
      addFinding(
        "FLG-03",
        "MEDIUM",
        "Hardcoded dead flag branch detected",
        "Dead `if (true && flag)` or `|| true` guards bypass rollout controls and accumulate dead code.",
        "Remove the hardcoded boolean override or retire the flag after 100% rollout."
      );
    }

    if (
      /NEXT_PUBLIC_[A-Z0-9_]*(?:FLAG|BETA|ADMIN|DEBUG)|localStorage\.getItem\([^)]*flag|searchParams\.get\([^)]*(?:flag|beta|admin)/i.test(
        code
      )
    ) {
      addFinding(
        "FLG-08",
        "HIGH",
        "Client-modifiable or query-param flag bypass",
        "Trusting localStorage, URL query strings, or NEXT_PUBLIC_ debug flags in auth/billing gates lets users unlock paid features.",
        "Evaluate entitlements & gated rollouts server-side from an Ed25519-signed FM1 bundle."
      );
    }

    if (
      /fetch\s*\([^)]*flags[^)]*\)/i.test(code) &&
      !/(crypto\.verify|ed25519|verifyAndEval|signature)/i.test(code)
    ) {
      addFinding(
        "FLG-07",
        "HIGH",
        "Unsigned remote flag JSON loaded without signature check",
        "Fetching plain JSON flag manifests from a CDN/URL without Ed25519 signature verification risks cache/MITM tampering.",
        "Sign manifests with FM1 Ed25519 and verify with an embedded public key before parsing rules."
      );
    }
  }

  const flagList = normalizeManifestFlags(manifest?.flags || manifest || []);
  const seenSalts = new Set();
  for (const f of flagList) {
    const key = String(f.key || "unnamed");
    const pct = Number(f.rolloutPct);
    if (f.rolloutPct !== undefined && (!Number.isFinite(pct) || pct < 0 || pct > 100)) {
      addFinding(
        "FLG-04",
        "HIGH",
        `Invalid rolloutPct (${f.rolloutPct}) on "${key}"`,
        "Rollout percentage must be a finite number between 0 and 100.",
        "Clamp rolloutPct to [0, 100] and compute basisPoints = Math.round(pct * 100)."
      );
    }

    if (Array.isArray(f.variants) && f.variants.length > 0) {
      const sum = f.variants.reduce((acc, v) => acc + Number(v.weight || 0), 0);
      if (Math.abs(sum - 100) > 0.01) {
        addFinding(
          "FLG-04",
          "HIGH",
          `Variant weights sum to ${sum} instead of 100 on "${key}"`,
          "Mismatched variant weights drop users into unintended fallbacks or skew A/B ratios.",
          "Ensure all variant weights sum to exactly 100."
        );
      }
    }

    const serializedTargeting = JSON.stringify({ allowlist: f.allowlist, rules: f.rules });
    if (
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|sk_live_|sk-live-|AKIA[0-9A-Z]{16}|\b\d{3}-\d{2}-\d{4}\b/.test(
        serializedTargeting
      )
    ) {
      addFinding(
        "FLG-05",
        "CRITICAL",
        `PII or raw secret inside targeting rules on "${key}"`,
        "Embedding raw customer emails, SSNs, or API keys in flag manifests leaks PII to every client/edge bundle.",
        "Target opaque user IDs (`usr_...`) or SHA-256 hashed identifiers instead of raw emails or secrets."
      );
    }

    if (f.killSwitch === undefined && /(billing|checkout|payment|auth|migration|model)/i.test(key)) {
      addFinding(
        "FLG-06",
        "MEDIUM",
        `Missing killSwitch property on critical flag "${key}"`,
        "Critical billing, auth, or LLM migration flags without an explicit killSwitch delay incident rollback.",
        "Add `killSwitch: false` and evaluate `if (flag.killSwitch) return fallback` first."
      );
    }

    if (!f.salt) {
      addFinding(
        "FLG-09",
        "MEDIUM",
        `Missing per-flag rollout salt on "${key}"`,
        "Without an independent salt or flagKey namespace, experiments share correlated user slices.",
        "Include a distinct `salt` string per flag (e.g. `2026-q4-checkout`) in SHA-256 hashing."
      );
    } else if (seenSalts.has(f.salt)) {
      addFinding(
        "FLG-09",
        "LOW",
        `Duplicate salt "${f.salt}" reused on "${key}"`,
        "Reusing the exact same salt across flags correlates experiment exposure unless hashed with flagKey.",
        "Assign unique salts or salt with `${flag.key}:${flag.salt}`."
      );
    } else {
      seenSalts.add(f.salt);
    }

    if (f.sunsetAt) {
      const sunsetMs = Date.parse(f.sunsetAt);
      if (Number.isFinite(sunsetMs) && sunsetMs < nowMs) {
        addFinding(
          "FLG-10",
          "MEDIUM",
          `Expired sunsetAt (${f.sunsetAt}) on flag "${key}"`,
          "Stale flags left past their sunset date create Knight-Capital-style dead branch hazards.",
          "Retire the flag from code and remove its entry from the manifest."
        );
      }
    }
  }

  const weights = { CRITICAL: 35, HIGH: 25, MEDIUM: 12, LOW: 5 };
  const riskScore = Math.min(
    100,
    findings.reduce((sum, f) => sum + (weights[f.severity] || 10), 0)
  );
  const readinessScore = Math.max(0, 100 - riskScore);
  const verdict = riskScore >= 50 ? "BLOCK" : riskScore >= 20 ? "WARN" : "ALLOW";

  return {
    ok: true,
    verdict,
    riskScore,
    readinessScore,
    findingsCount: findings.length,
    rulesChecked: 10,
    flagsInspected: flagList.length,
    findings,
  };
}

export function calculateFlagTco({ seats = 5, monthlyMau = 50000, environments = 3 } = {}) {
  const s = Math.max(1, Math.min(1000, Number(seats) || 5));
  const mau = Math.max(1000, Math.min(50000000, Number(monthlyMau) || 50000));
  const envs = Math.max(1, Math.min(50, Number(environments) || 3));

  const launchDarklyMonthly = Number((s * 12 + Math.max(0, (mau - 10000) / 10000) * 15).toFixed(2));
  const flagsmithMonthly = mau <= 50000 && s <= 3 ? 45 : Number((45 + Math.max(0, s - 3) * 15 + Math.max(0, (mau - 50000) / 50000) * 50).toFixed(2));
  const configCatMonthly = envs > 2 || mau > 100000 ? 99 : 45;
  const flagMintSelfHostedMonthly = 0;

  return {
    ok: true,
    inputs: { seats: s, monthlyMau: mau, environments: envs },
    providers: [
      { name: "LaunchDarkly (Pro est.)", monthlyUsd: launchDarklyMonthly, annualUsd: Number((launchDarklyMonthly * 12).toFixed(2)), latencyMs: "15-150ms SDK stream", dbRequired: true },
      { name: "Flagsmith (Start-Up est.)", monthlyUsd: flagsmithMonthly, annualUsd: Number((flagsmithMonthly * 12).toFixed(2)), latencyMs: "20-180ms REST/SDK", dbRequired: true },
      { name: "ConfigCat (Pro est.)", monthlyUsd: configCatMonthly, annualUsd: Number((configCatMonthly * 12).toFixed(2)), latencyMs: "15-120ms CDN poll", dbRequired: true },
      { name: "FlagMint FM1 Self-Hosted ($19 MIT Kit)", monthlyUsd: flagMintSelfHostedMonthly, annualUsd: 0, latencyMs: "< 0.2ms local SHA-256 + Ed25519", dbRequired: false },
    ],
    annualSavingsVsLaunchDarklyUsd: Number((launchDarklyMonthly * 12).toFixed(2)),
    paybackDaysAt19Kit: launchDarklyMonthly > 0 ? Math.max(1, Math.ceil((19 / launchDarklyMonthly) * 30)) : 1,
    recommendation: `Self-hosting FlagMint FM1 ($19 one-time MIT kit) saves ~$${(launchDarklyMonthly * 12).toFixed(0)}/yr vs LaunchDarkly and eliminates remote SDK latency.`,
  };
}

export function getSampleAudit(scenario = "flicker_random_and_missing_fallback") {
  if (scenario === "pii_targeting_and_unbounded_pct") {
    return auditFlagImplementation({
      codeText: `const cfg = await (await fetch("https://cdn.example.com/flags.json")).json();
if (searchParams.get("beta") === "1") enableProBilling();`,
      manifest: {
        flags: [
          {
            key: "pro-billing-v2",
            rolloutPct: 140,
            allowlist: ["founder@acme.com"],
            variants: [
              { name: "a", weight: 40 },
              { name: "b", weight: 40 },
            ],
            sunsetAt: "2025-01-01T00:00:00Z",
          },
        ],
      },
    });
  }
  if (scenario === "clean_sticky_ed25519") {
    return auditFlagImplementation({
      codeText: `import { verifyAndEval } from "./flagmint-core.mjs";
const enabled = verifyAndEval(bundle, PUBLIC_KEY_PEM, "ai-model-sonnet4-canary", userId) ?? false;`,
      manifest: {
        flags: [
          {
            key: "ai-model-sonnet4-canary",
            salt: "2026-q4-model",
            rolloutPct: 25,
            killSwitch: false,
            allowlist: ["usr_internal_01"],
            sunsetAt: "2027-06-01T00:00:00Z",
            variants: [
              { name: "claude-sonnet-4", weight: 50 },
              { name: "gpt-4.1", weight: 50 },
            ],
          },
        ],
      },
    });
  }
  return auditFlagImplementation({
    codeText: `const betaOn = Math.random() < 0.2;
const checkoutMode = flags.newCheckout;
if (true && flags.legacyFix) runLegacy();`,
    manifest: {
      flags: [
        {
          key: "new-checkout-payment",
          rolloutPct: 20,
          sunsetAt: "2025-11-01T00:00:00Z",
        },
      ],
    },
  });
}

export function getSampleMint() {
  return mintSignedFlagBundle({
    appId: "sovereign-ai-saas",
    env: "production",
    validDays: 30,
  });
}

export function getSampleEvaluate() {
  const minted = getSampleMint();
  return verifyAndEvaluateBundle({
    bundle: minted.bundle,
    publicKeyPem: minted.publicKeyPem,
    context: { subjectId: "usr_alice_42", plan: "pro", env: "production" },
  });
}

export function generateFlagFixtures() {
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    fixtures: [
      { id: "flicker_random_and_missing_fallback", audit: getSampleAudit("flicker_random_and_missing_fallback") },
      { id: "pii_targeting_and_unbounded_pct", audit: getSampleAudit("pii_targeting_and_unbounded_pct") },
      { id: "clean_sticky_ed25519", audit: getSampleAudit("clean_sticky_ed25519") },
    ],
    evaluationSample: getSampleEvaluate(),
    tcoBenchmark: calculateFlagTco({ seats: 5, monthlyMau: 50000, environments: 3 }),
  };
}
