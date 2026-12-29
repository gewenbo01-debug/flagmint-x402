#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import {
  auditFlagImplementation,
  calculateFlagTco,
  generateFlagFixtures,
  getSampleAudit,
  getSampleEvaluate,
  getSampleMint,
  mintSignedFlagBundle,
  verifyAndEvaluateBundle,
} from "../src/flagEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-dir")) {
  const rootDir = path.resolve(getArg("--scan-dir", "."));
  const files = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", ".git", ".next", "dist"].includes(ent.name)) continue;
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(js|mjs|ts|tsx|jsx)$/.test(ent.name)) files.push(p);
    }
  }
  if (fs.existsSync(rootDir)) walk(rootDir);
  const combined = files.slice(0, 60).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const out = auditFlagImplementation({ codeText: combined });
  console.log(JSON.stringify({ scannedFiles: files.length, ...out }, null, 2));
  if (out.verdict === "BLOCK") process.exitCode = 1;
} else if (args.includes("--audit")) {
  const target = getArg("--audit");
  if (args.includes("--sample") || !target) {
    const out = getSampleAudit("flicker_random_and_missing_fallback");
    console.log(JSON.stringify(out, null, 2));
    if (out.verdict === "BLOCK") process.exitCode = 1;
  } else {
    const text = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : target;
    let manifest = null;
    if (text.trim().startsWith("{")) {
      try {
        manifest = JSON.parse(text);
      } catch {
        manifest = null;
      }
    }
    const out = auditFlagImplementation({ codeText: manifest ? "" : text, manifest });
    console.log(JSON.stringify(out, null, 2));
    if (out.verdict === "BLOCK") process.exitCode = 1;
  }
} else if (args.includes("--mint")) {
  if (args.includes("--sample")) {
    console.log(JSON.stringify(getSampleMint(), null, 2));
  } else {
    console.log(
      JSON.stringify(
        mintSignedFlagBundle({
          appId: getArg("--app", "sovereign-ai-saas"),
          env: getArg("--env", "production"),
          validDays: Number(getArg("--days", "30")),
        }),
        null,
        2
      )
    );
  }
} else if (args.includes("--evaluate")) {
  if (args.includes("--sample")) {
    console.log(JSON.stringify(getSampleEvaluate(), null, 2));
  } else {
    const bundle = getArg("--bundle", "");
    const pubPath = getArg("--pub", "");
    const publicKeyPem = pubPath && fs.existsSync(pubPath) ? fs.readFileSync(pubPath, "utf8") : pubPath;
    console.log(
      JSON.stringify(
        verifyAndEvaluateBundle({
          bundle,
          publicKeyPem,
          context: { subjectId: getArg("--subject", "usr_alice_42"), env: getArg("--env", "production") },
        }),
        null,
        2
      )
    );
  }
} else if (args.includes("--tco")) {
  console.log(
    JSON.stringify(
      calculateFlagTco({
        seats: Number(getArg("--seats", "5")),
        monthlyMau: Number(getArg("--mau", "50000")),
        environments: Number(getArg("--envs", "3")),
      }),
      null,
      2
    )
  );
} else if (args.includes("--fixtures")) {
  console.log(JSON.stringify(generateFlagFixtures(), null, 2));
} else {
  console.log(`FlagMint x402 CLI (https://flagmint.psyverse.fun)
Usage:
  flagmint-x402 --stdio
  flagmint-x402 --audit --sample
  flagmint-x402 --scan-dir .
  flagmint-x402 --mint --sample
  flagmint-x402 --evaluate --sample
  flagmint-x402 --tco --seats 5 --mau 50000
  flagmint-x402 --fixtures`);
}
