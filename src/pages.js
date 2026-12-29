import {
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  FLAGMINT_GUIDES,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0d1412" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0d1412; --card: #13211d; --bd: #21443a; --ink: #f8fafc; --muted: #cbd5e1; --accent: #34d399; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #11382c 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #34d399; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #0a1915; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2b594b; background: #08120f; color: #fff; font-size: 0.92rem; }
    textarea { min-height: 120px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #042116; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2b594b; color: #d1fae5; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #34d399; color: #6ee7b7; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #08120f; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">🚩 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/${esc(FLAGMINT_GUIDES[0].slug)}">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Zero-DB Signed Feature Flags &amp; Sticky Rollout Engine ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="FlagMint x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage() {
  const kit = getKitManifest();
  const sampleOpts = SAMPLE_SCENARIOS.map(
    (s) => `<option value="${esc(s.mode)}:${esc(s.scenario)}">${esc(s.label)}</option>`
  ).join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SERVICE_NAME,
    description:
      "Zero-database Ed25519 signed feature flag & SHA-256 sticky rollout engine, LaunchDarkly/Flagsmith TCO calculator & 10-rule flag hygiene firewall via x402 ($0.002 Base USDC) & MCP.",
    url: `${CANONICAL_URL}/`,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  });

  const bodyHtml = `
    <section class="card">
      <div class="pill">Zero Database &amp; Redis</div>
      <div class="pill">x402 Base USDC ($0.002)</div>
      <div class="pill">&lt;0.2ms SHA-256 + Ed25519</div>
      <h1>Stop paying $120/mo to LaunchDarkly or risking a rollout outage just to ship a feature flag</h1>
      <p>
        Across 30 days and 160 SaaS rollout audits, Math.random() flicker and stale sunset flags caused production outages while LaunchDarkly/Flagsmith billed $540-$2,400/yr, however, enterprise SDKs add 120ms latency, so we built <strong>FlagMint</strong> at <strong>$0.002 Base USDC</strong>.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="#tester" class="btn">Mint &amp; Evaluate Flags Free</a>
        <a href="#kit" class="btn btn-ghost">Self-Host $19 Kit (${kit.filesCount} Files)</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai&amp;src=flagmint-x402#arsenal" class="btn btn-ghost" target="_blank" rel="noopener">Get All 103 Kits ($59)</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>POST /api/flag/audit</h2>
        <p>Catch <code>Math.random()</code> flicker, missing fallbacks, PII targeting, invalid weights &amp; expired <code>sunsetAt</code> flags in &lt;5ms.</p>
        <p class="mono"><a href="/api/sample/audit">Free Sample JSON →</a></p>
      </div>
      <div class="card">
        <div class="pill">$0.003 Base USDC</div>
        <h2>POST /api/flag/mint-signed</h2>
        <p>Generate an Ed25519 keypair + signed <code>FM1.&lt;payload&gt;.&lt;sig&gt;</code> manifest + copy-paste &lt;0.2ms edge evaluator.</p>
        <p class="mono"><a href="/api/sample/mint">Free Mint JSON →</a></p>
      </div>
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>POST /api/flag/evaluate</h2>
        <p>Verify an <code>FM1</code> signature and compute deterministic SHA-256 sticky rollout buckets &amp; variants with instant <code>killSwitch</code>.</p>
        <p class="mono"><a href="/api/sample/evaluate">Free Eval JSON →</a></p>
      </div>
      <div class="card">
        <div class="pill">Zero-Network CLI</div>
        <h2>npx FlagMint MCP</h2>
        <p>Run <code>npx -y github:gewenbo01-debug/flagmint-x402 --stdio</code> or scan repos offline in GitHub Actions without any API key.</p>
        <p class="mono"><a href="/api/sample/tco">Free TCO JSON →</a></p>
      </div>
    </section>

    <section class="card" id="tester">
      <h2>Live Zero-DB Flag Mint, Sticky Evaluator &amp; LaunchDarkly TCO Playground</h2>
      <p>Run deterministic flag hygiene audits, mint Ed25519 <code>FM1</code> bundles, test sticky SHA-256 cohorts, or calculate LaunchDarkly/Flagsmith savings instantly.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="scenarioSelect">Calibrated Scenario</label>
          <select id="scenarioSelect">${sampleOpts}</select>
        </div>
        <div>
          <label for="subjectInput">Subject ID (userId / tenantId)</label>
          <input id="subjectInput" value="usr_alice_42" placeholder="usr_alice_42" />
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <label for="codeInput">Flag Code or JSON Snippet (optional override)</label>
        <textarea id="codeInput" placeholder="const beta = Math.random() < 0.2; const mode = flags.newCheckout;"></textarea>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <button id="runBtn" type="button">Run Live Preview</button>
        <a id="reportLink" href="/report?scenario=flicker_random_and_missing_fallback" class="btn btn-ghost">Open Shareable Report</a>
      </div>
      <pre id="outBox" style="margin-top:14px;">Click "Run Live Preview" to inspect signed FM1 bundle, sticky bucket math, or 10-rule audit...</pre>
    </section>

    <section class="card" id="kit">
      <h2>Self-Host the $19 FlagMint Rollout Kit (${kit.filesCount} MIT Files) — or Unlock All 103 Kits for $59</h2>
      <p>Includes <code>flagmint-core.mjs</code>, <code>verify-bundle.mjs</code>, <code>flag-hygiene-audit.mjs</code>, Next.js Edge middleware, GitHub Action stale-flag gate, and self-tests. Pay <strong>$19 USDC/USDT</strong> on Base, Arbitrum, Polygon, Ethereum, or Optimism to <code>${esc(PAY_TO_ADDRESS)}</code> (<code>gewenbo.eth</code>).</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="chainSelect">Settlement Chain</label>
          <select id="chainSelect">${chainOptions}</select>
        </div>
        <div>
          <label for="txInput">Transaction Hash (0x...)</label>
          <input id="txInput" placeholder="0x..." />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;">
        <button id="verifyTxBtn" type="button">Verify On-Chain &amp; Download ZIP</button>
        <a href="${esc(PAYPAL_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">Pay $19 via PayPal</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free Sample ZIP</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai&amp;src=flagmint-x402#arsenal" class="btn btn-ghost" target="_blank" rel="noopener">All-103-Kit Bundle ($59)</a>
      </div>
      <pre id="txOut" style="margin-top:14px;">Awaiting txHash verification... or download the free 2-file sample kit above.</pre>
    </section>

    <section class="card">
      <h2>Developer Guides &amp; Alternatives</h2>
      <ul>
        ${FLAGMINT_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("\n        ")}
      </ul>
    </section>

    <script>
      document.getElementById("runBtn").addEventListener("click", async () => {
        const val = document.getElementById("scenarioSelect").value;
        const [mode, scenario] = val.split(":");
        const codeText = document.getElementById("codeInput").value.trim();
        const subjectId = document.getElementById("subjectInput").value.trim() || "usr_alice_42";
        const out = document.getElementById("outBox");
        out.textContent = "Running deterministic FlagMint engine...";
        document.getElementById("reportLink").href = "/report?scenario=" + encodeURIComponent(scenario);
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, scenario, subjectId, codeText: codeText || undefined })
        });
        const data = await res.json();
        out.textContent = JSON.stringify(data, null, 2);
      });

      document.getElementById("verifyTxBtn").addEventListener("click", async () => {
        const chain = document.getElementById("chainSelect").value;
        const txHash = document.getElementById("txInput").value.trim();
        const out = document.getElementById("txOut");
        out.textContent = "Checking on-chain ERC-20 Transfer receipt...";
        const res = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chain, txHash })
        });
        const data = await res.json();
        out.textContent = JSON.stringify(data, null, 2);
        if (data.ok && data.downloadUrl) window.location.href = data.downloadUrl;
      });
    </script>
  `;

  return layoutHtml({
    title: "FlagMint x402 — Zero-DB Ed25519 Signed Feature Flags & Sticky Rollout Engine",
    description:
      "Replace $120/mo LaunchDarkly & Flagsmith with sub-0.2ms SHA-256 sticky bucketing, Ed25519 signed FM1 flag bundles, 10-rule CI gate & Base USDC x402 API.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${websiteJsonLd}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const canonical = `${CANONICAL_URL}/guides/${guide.slug}`;
  const fullFaqs = [
    ...guide.faqs,
    {
      q: "How much does FlagMint x402 cost per API call vs self-hosting?",
      a: "Interactive previews, sticky bucket checks, TCO calculations, and local CLI scans (--scan-dir . or --audit --sample) are free. Pay-per-call x402 routes cost $0.002-$0.003 Base USDC, or unlock the full 8-file MIT kit for $19.",
    },
    {
      q: "Does FlagMint store user IDs, customer emails, or private signing keys?",
      a: "Never. All Ed25519 signing, SHA-256 bucketing, and 10-rule audits execute deterministically in stateless memory with zero database persistence.",
    },
    {
      q: "How do Claude Code, Cursor, or OpenClaw connect to FlagMint?",
      a: "Point remote MCP clients to https://flagmint.psyverse.fun/mcp (Streamable HTTP) or run npx -y github:gewenbo01-debug/flagmint-x402 --stdio locally.",
    },
  ];
  const faqJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: fullFaqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });
  const appJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: guide.title,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Cross-platform",
    url: canonical,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  });

  const rowsHtml = guide.rows
    .map((r) => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`)
    .join("\n          ");

  const bodyHtml = `
    <article class="card">
      <div class="pill">FlagMint Guide</div>
      <div class="pill">Zero-DB Feature Flags</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Comparison vs ${esc(guide.competitor)}</h2>
      <table>
        <thead>
          <tr><th>Dimension</th><th>FlagMint x402 ($19 MIT / $0.002/call)</th><th>${esc(guide.competitor)}</th></tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <h2>Honest Trade-Off &amp; Decision Rule</h2>
      <p>${esc(guide.competitorRule)}</p>
      <h2>Common Rollout Pitfalls Caught Automatically</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("\n        ")}
      </ul>
      <h2>Interactive Rollout &amp; TCO Probe</h2>
      <form id="guideForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:12px;">
        <div>
          <label for="gMode">Mode</label>
          <select id="gMode">
            <option value="audit">10-Rule Flag Hygiene Audit</option>
            <option value="mint">Mint Ed25519 FM1 Bundle</option>
            <option value="evaluate">Sticky Rollout Evaluator</option>
            <option value="tco">LaunchDarkly vs FlagMint TCO</option>
          </select>
        </div>
        <div>
          <label for="gScenario">Subject ID / Scenario</label>
          <input id="gScenario" value="usr_alice_42" />
        </div>
        <div style="display:flex;align-items:end;">
          <button type="submit">Run FlagMint Probe</button>
        </div>
      </form>
      <pre id="gOut">Submit the form above to audit flag hygiene, mint an Ed25519 FM1 bundle, or compute LaunchDarkly savings in &lt;0.2ms...</pre>
      <h2>Frequently Asked Questions</h2>
      ${fullFaqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n      ")}
      <div style="margin-top:20px;display:flex;flex-wrap:wrap;gap:12px;">
        <a href="/#tester" class="btn">Test FlagMint Free →</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai&amp;src=flagmint-guide#arsenal" class="btn btn-ghost" target="_blank" rel="noopener">All 103 Kits ($59)</a>
      </div>
    </article>
    <script type="application/ld+json">${appJsonLd}</script>
    <script type="application/ld+json">${faqJsonLd}</script>
    <script>
      document.getElementById("guideForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const out = document.getElementById("gOut");
        const mode = document.getElementById("gMode").value;
        const val = document.getElementById("gScenario").value.trim() || "usr_alice_42";
        out.textContent = "Running FlagMint probe...";
        try {
          const res = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, subjectId: val, scenario: "flicker_random_and_missing_fallback" }),
          });
          out.textContent = JSON.stringify(await res.json(), null, 2);
        } catch (err) {
          out.textContent = "Error: " + err.message;
        }
      });
    </script>
  `;

  return layoutHtml({
    title: `${guide.title} | FlagMint x402`,
    description: guide.description,
    canonicalUrl: canonical,
    bodyHtml,
  });
}

export function renderReportPage(scenario = "flicker_random_and_missing_fallback", audit) {
  const badgeUrl = `${CANONICAL_URL}/badge.svg?scenario=${encodeURIComponent(scenario)}`;
  const bodyHtml = `
    <section class="card">
      <div class="pill">Shareable Rollout Audit Report</div>
      <div class="pill">Verdict: ${esc(audit.verdict)}</div>
      <h1>FlagMint Hygiene Score: ${esc(audit.readinessScore)}/100</h1>
      <p>Scenario: <code>${esc(scenario)}</code> · Rules checked: ${esc(audit.rulesChecked)} · Findings: ${esc(audit.findingsCount)}</p>
      <p><img src="${esc(badgeUrl)}" alt="FlagMint Score Badge" /></p>
      <pre>${esc(JSON.stringify(audit, null, 2))}</pre>
      <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:12px;">
        <a href="/#tester" class="btn">Run Your Own Code Audit</a>
        <a href="/#kit" class="btn btn-ghost">Download $19 MIT Kit</a>
      </div>
    </section>
  `;
  return layoutHtml({
    title: `FlagMint Report (${audit.verdict} ${audit.readinessScore}/100) | FlagMint x402`,
    description: `Deterministic 10-rule feature flag hygiene report for ${scenario}: ${audit.verdict} (${audit.readinessScore}/100).`,
    canonicalUrl: `${CANONICAL_URL}/report?scenario=${encodeURIComponent(scenario)}`,
    bodyHtml,
  });
}

export function renderBadgeSvg(audit) {
  const label = "FlagMint";
  const value = `${audit.verdict} ${audit.readinessScore}/100`;
  const color = audit.readinessScore >= 85 ? "#10b981" : audit.readinessScore >= 50 ? "#f59e0b" : "#ef4444";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="186" height="24" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <rect width="74" height="24" rx="4" fill="#0d1412"/>
  <rect x="70" width="116" height="24" rx="4" fill="${color}"/>
  <text x="37" y="16" fill="#f8fafc" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${esc(label)}</text>
  <text x="128" y="16" fill="#041322" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="800" text-anchor="middle">${esc(value)}</text>
</svg>`;
}
