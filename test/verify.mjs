import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditFlagImplementation,
  calculateFlagTco,
  computeStickyBucket,
  generateFlagFixtures,
  getSampleAudit,
  mintSignedFlagBundle,
  validateFlagInput,
  verifyAndEvaluateBundle,
} from "../src/flagEngine.js";
import { routeRequest } from "../src/router.js";
import { buildZipBuffer, evaluateTransferReceipt, signKitToken, verifyKitToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// 1. Deterministic SHA-256 sticky bucketing + Ed25519 FM1 mint & verify
const b1 = computeStickyBucket("ai-model-canary", "2026-q4", "usr_alice_42");
const b2 = computeStickyBucket("ai-model-canary", "2026-q4", "usr_alice_42");
assert.equal(b1.basisPoints, b2.basisPoints);
assert.ok(b1.basisPoints >= 0 && b1.basisPoints < 10000);

const minted = mintSignedFlagBundle({ appId: "test-saas", env: "production", validDays: 30 });
assert.equal(minted.ok, true);
assert.ok(minted.bundle.startsWith("FM1."));
assert.ok(minted.publicKeyPem.includes("PUBLIC KEY"));

const evalOk = verifyAndEvaluateBundle({
  bundle: minted.bundle,
  publicKeyPem: minted.publicKeyPem,
  context: { subjectId: "usr_founder", plan: "pro", env: "production" },
});
assert.equal(evalOk.valid, true);
assert.equal(evalOk.signatureVerified, true);
assert.equal(evalOk.evaluations["ai-model-sonnet4-canary"].enabled, true);
assert.equal(evalOk.evaluations["zero-fee-usdc-checkout"].enabled, true);

const tampered = verifyAndEvaluateBundle({
  bundle: minted.bundle.slice(0, -4) + "AAAA",
  publicKeyPem: minted.publicKeyPem,
  context: { subjectId: "usr_founder" },
});
assert.equal(tampered.valid, false);

// 2. 10-rule flag hygiene audit + TCO calculator
const badAudit = getSampleAudit("flicker_random_and_missing_fallback");
assert.equal(badAudit.verdict, "BLOCK");
assert.ok(badAudit.findings.some((f) => f.ruleId === "FLG-01"));
assert.ok(badAudit.findings.some((f) => f.ruleId === "FLG-02"));
assert.ok(badAudit.findings.some((f) => f.ruleId === "FLG-03"));
assert.ok(badAudit.findings.some((f) => f.ruleId === "FLG-10"));

const piiAudit = getSampleAudit("pii_targeting_and_unbounded_pct");
assert.equal(piiAudit.verdict, "BLOCK");
assert.ok(piiAudit.findings.some((f) => f.ruleId === "FLG-05"));
assert.ok(piiAudit.findings.some((f) => f.ruleId === "FLG-04"));

const cleanAudit = getSampleAudit("clean_sticky_ed25519");
assert.equal(cleanAudit.verdict, "ALLOW");
assert.equal(cleanAudit.riskScore, 0);

const tco = calculateFlagTco({ seats: 5, monthlyMau: 50000, environments: 3 });
assert.equal(tco.ok, true);
assert.ok(tco.annualSavingsVsLaunchDarklyUsd > 1000);
assert.equal(validateFlagInput({ codeText: "ok" }), null);

// 3. ZIP extraction & self-test + multi-chain ERC-20 receipt checks
const zipBuf = buildZipBuffer();
assert.equal(zipBuf.readUInt32LE(0), 0x04034b50);
const tmpZipDir = fs.mkdtempSync(path.join(os.tmpdir(), "flagmint-zip-"));
const zipPath = path.join(tmpZipDir, "kit.zip");
fs.writeFileSync(zipPath, zipBuf);
const unzipRes = spawnSync("unzip", ["-oq", zipPath, "-d", tmpZipDir], { encoding: "utf8" });
assert.equal(unzipRes.status, 0);
const selfTestRes = spawnSync(process.execPath, [path.join(tmpZipDir, "flagmint-rollout-kit/self-test.mjs")], {
  encoding: "utf8",
});
assert.equal(selfTestRes.status, 0);
assert.ok(selfTestRes.stdout.includes("self-test OK"));
fs.rmSync(tmpZipDir, { recursive: true, force: true });

const tok = signKitToken({ txHash: "0x" + "c".repeat(64), chain: "base", symbol: "USDC", amountUsd: 19 });
assert.equal(verifyKitToken(tok).valid, true);
assert.equal(verifyKitToken(tok + "x").valid, false);

const polyReceipt = {
  status: "0x1",
  logs: [
    {
      address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      topics: [
        "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
        "0x" + "0".repeat(64),
        "0x000000000000000000000000240c74a953fc04fe8cd713c68b53e94d9b449f8c",
      ],
      data: "0x" + (19000000).toString(16).padStart(64, "0"),
    },
  ],
};
assert.equal(evaluateTransferReceipt({ receipt: polyReceipt, chainKey: "polygon", minUsd: 19 }).ok, true);

// 4. Live HTTP + 402-first + MCP + CLI checks
const server = http.createServer((req, res) => routeRequest(req, res));
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

try {
  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));

  const x402Audit = await fetch(`${baseUrl}/api/flag/audit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sample: true }),
  });
  assert.equal(x402Audit.status, 402);
  assert.ok(x402Audit.headers.get("payment-required"));

  const x402Mint = await fetch(`${baseUrl}/api/flag/mint-signed`, { method: "POST" });
  assert.equal(x402Mint.status, 402);

  const x402Fixtures = await fetch(`${baseUrl}/api/flag/fixtures`);
  assert.equal(x402Fixtures.status, 402);

  const previewRes = await fetch(`${baseUrl}/api/preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "mint", appId: "demo-app" }),
  });
  assert.equal(previewRes.status, 200);
  const previewJson = await previewRes.json();
  assert.ok(previewJson.bundle.startsWith("FM1."));

  const mcpRes = await fetch(`${baseUrl}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  assert.equal(mcpRes.status, 200);
  const mcpJson = await mcpRes.json();
  assert.equal(mcpJson.result.tools.length, 4);
  assert.ok(mcpJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));

  const cliStdio = spawnSync(process.execPath, [path.join(ROOT, "bin/cli.mjs"), "--stdio"], {
    input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n",
    encoding: "utf8",
  });
  assert.equal(cliStdio.status, 0);
  assert.ok(cliStdio.stdout.includes("mint_signed_flag_bundle"));

  const cliAudit = spawnSync(process.execPath, [path.join(ROOT, "bin/cli.mjs"), "--audit", "--sample"], {
    encoding: "utf8",
  });
  assert.equal(cliAudit.status, 1);
  assert.ok(cliAudit.stdout.includes("FLG-01"));

  const fx = generateFlagFixtures();
  assert.equal(fx.fixtures.length, 3);
  console.log("All FlagMint x402 tests passed!");
} finally {
  server.close();
}
