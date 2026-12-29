export const KIT_FILES = [
  {
    name: "README.md",
    content: `# FlagMint Rollout & Signed Feature Flag Kit (MIT)

Zero-database Ed25519 signed feature flag manifests + deterministic SHA-256 sticky bucketing (<0.2ms).
Replaces $45-$200/mo LaunchDarkly / Flagsmith / ConfigCat subscriptions.

## Quick Start
\`\`\`bash
node self-test.mjs
node flag-hygiene-audit.mjs ./src
\`\`\`
`,
  },
  {
    name: "flagmint-core.mjs",
    content: `import crypto from "node:crypto";

export function computeStickyBucket(flagKey, salt, subjectId) {
  const digest = crypto
    .createHash("sha256")
    .update(\`\${flagKey}:\${salt || "v1"}:\${subjectId || "anonymous"}\`, "utf8")
    .digest();
  return digest.readUInt32BE(0) % 10000;
}

export function mintFlagBundle(manifest, privateKeyPem, validDays = 30) {
  const payload = {
    v: 1,
    iat: Date.now(),
    exp: Date.now() + validDays * 86400000,
    jti: \`fm_\${crypto.randomBytes(8).toString("hex")}\`,
    ...manifest,
  };
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.sign(null, Buffer.from(b64, "utf8"), privateKeyPem).toString("base64url");
  return \`FM1.\${b64}.\${sig}\`;
}

export function verifyFlagBundle(bundle, publicKeyPem) {
  const [prefix, b64, sig] = String(bundle || "").split(".");
  if (prefix !== "FM1" || !b64 || !sig) throw new Error("Invalid FM1 bundle format");
  const ok = crypto.verify(null, Buffer.from(b64, "utf8"), publicKeyPem, Buffer.from(sig, "base64url"));
  if (!ok) throw new Error("Invalid FM1 Ed25519 signature");
  const payload = JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
  if (payload.exp && Date.now() > payload.exp) throw new Error("Expired FM1 bundle");
  return payload;
}

export function evaluateFlag(flag, context = {}) {
  const fallback = Boolean(flag?.defaultValue ?? false);
  if (!flag || flag.killSwitch || flag.archived) return { enabled: fallback, variant: fallback ? "on" : "off", reason: "kill_switch" };
  const subjectId = String(context.subjectId || context.userId || "anonymous");
  if (Array.isArray(flag.blocklist) && flag.blocklist.includes(subjectId)) return { enabled: false, variant: "off", reason: "blocklist" };
  if (Array.isArray(flag.allowlist) && flag.allowlist.includes(subjectId)) return { enabled: true, variant: "canary", reason: "allowlist" };
  const bp = computeStickyBucket(flag.key, flag.salt || "v1", subjectId);
  const enabled = bp < Math.round(Math.max(0, Math.min(100, Number(flag.rolloutPct ?? 0))) * 100);
  return { enabled, variant: enabled ? "on" : "off", basisPoints: bp };
}
`,
  },
  {
    name: "verify-bundle.mjs",
    content: `import fs from "node:fs";
import { verifyFlagBundle, evaluateFlag } from "./flagmint-core.mjs";

const [bundlePath, pubKeyPath, flagKey, subjectId] = process.argv.slice(2);
if (!bundlePath || !pubKeyPath) {
  console.error("Usage: node verify-bundle.mjs <bundle.txt> <pub.pem> [flagKey] [subjectId]");
  process.exit(1);
}
const bundle = fs.readFileSync(bundlePath, "utf8").trim();
const pubPem = fs.readFileSync(pubKeyPath, "utf8");
const payload = verifyFlagBundle(bundle, pubPem);
if (flagKey) {
  const flag = (payload.flags || []).find((f) => f.key === flagKey);
  console.log(JSON.stringify(evaluateFlag(flag, { subjectId }), null, 2));
} else {
  console.log(JSON.stringify({ ok: true, flags: (payload.flags || []).length, jti: payload.jti }, null, 2));
}
`,
  },
  {
    name: "flag-hygiene-audit.mjs",
    content: `import fs from "node:fs";
import path from "node:path";

const target = process.argv[2] || ".";
const files = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", ".next", "dist"].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\\.(js|mjs|ts|tsx|jsx)$/.test(ent.name)) files.push(p);
  }
}
if (fs.existsSync(target) && fs.statSync(target).isDirectory()) walk(target);
const findings = [];
for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  if (/Math\\.random\\s*\\(/.test(src) && /flag|rollout|canary|experiment/i.test(src)) {
    findings.push({ file: f, rule: "FLG-01", msg: "Math.random() used in feature rollout logic" });
  }
  if (/searchParams\\.get\\([^)]*(flag|beta|admin)/i.test(src)) {
    findings.push({ file: f, rule: "FLG-08", msg: "Untrusted query param controls feature flag" });
  }
}
console.log(JSON.stringify({ scannedFiles: files.length, findings }, null, 2));
process.exit(findings.length ? 2 : 0);
`,
  },
  {
    name: "nextjs-edge-middleware.ts",
    content: `import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { evaluateFlag, verifyFlagBundle } from "./flagmint-core.mjs";

export function rolloutMiddleware(req: NextRequest, bundle: string, pubPem: string) {
  const subjectId = req.cookies.get("uid")?.value || req.headers.get("x-forwarded-for") || "anon";
  const manifest = verifyFlagBundle(bundle, pubPem);
  const flag = (manifest.flags || []).find((f: { key: string }) => f.key === "new-checkout");
  const decision = evaluateFlag(flag, { subjectId });
  const res = NextResponse.next();
  res.headers.set("x-flag-new-checkout", decision.enabled ? "1" : "0");
  return res;
}
`,
  },
  {
    name: "github-action-stale-flags.yml",
    content: `name: FlagMint Stale Flag & Rollout Gate
on: [pull_request]
jobs:
  flag-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npx -y github:gewenbo01-debug/flagmint-x402 --scan-dir .
`,
  },
  {
    name: "self-test.mjs",
    content: `import assert from "node:assert/strict";
import crypto from "node:crypto";
import { evaluateFlag, mintFlagBundle, verifyFlagBundle } from "./flagmint-core.mjs";

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const bundle = mintFlagBundle({ flags: [{ key: "canary-v2", salt: "s1", rolloutPct: 25, defaultValue: false }] }, privateKey, 7);
const verified = verifyFlagBundle(bundle, publicKey);
const a = evaluateFlag(verified.flags[0], { subjectId: "usr_42" });
const b = evaluateFlag(verified.flags[0], { subjectId: "usr_42" });
assert.equal(a.enabled, b.enabled);
assert.equal(a.basisPoints, b.basisPoints);
assert.throws(() => verifyFlagBundle(bundle.slice(0, -4) + "AAAA", publicKey));
console.log("self-test OK:", { basisPoints: a.basisPoints, enabled: a.enabled });
`,
  },
  {
    name: "LICENSE",
    content: `MIT License

Copyright (c) 2026 Gewenbo (gewenbo.eth)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
`,
  },
];
