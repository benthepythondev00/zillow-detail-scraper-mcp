import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  TOOLS,
  calculateRentalYield,
  callTool,
  handleRpcMessage,
} from "../src/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_DIR = path.resolve(__dirname, "..");
const SAMPLE = JSON.parse(
  fs.readFileSync(path.join(REPO_DIR, "examples", "live-sample-property.json"), "utf-8")
);

async function runTests() {
  // 1. Initialize handshake
  const initResp = await handleRpcMessage({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-11-25" },
  });
  assert.equal(initResp.result.protocolVersion, "2025-11-25");
  assert.equal(initResp.result.serverInfo.name, "zillow-detail-scraper-mcp");

  // 2. tools/list returns all 5 tools with safety annotations
  const listResp = await handleRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(listResp.result.tools.length, 5);
  for (const tool of TOOLS) {
    assert.equal(tool.annotations.readOnlyHint, true, `${tool.name} should be readOnlyHint`);
    assert.equal(tool.annotations.destructiveHint, false, `${tool.name} should not be destructive`);
  }

  // 3. Keyless get_sample_property returns live-captured Austin TX record
  const sampleOut = await callTool("get_sample_property", {});
  assert.equal(sampleOut.recordCount, 1);
  assert.equal(sampleOut.properties[0].zpid, "29503576");
  assert.equal(sampleOut.properties[0].city, "Austin");

  // 4. Keyless get_pricing_plans matches live RapidAPI tiers
  const plansOut = await callTool("get_pricing_plans", {});
  assert.equal(plansOut.plans.length, 4);
  assert.equal(plansOut.plans[0].price_usd_month, 0);
  assert.equal(plansOut.plans[2].price_usd_month, 29.99);

  // 5. Keyless calculate_rental_yield
  const yieldOut = calculateRentalYield({
    price: 375000,
    monthlyRent: 2188,
    annualPropertyTax: 7236,
    expenseRatioPct: 30,
    zestimate: 369300,
  });
  assert.equal(yieldOut.grossYieldPct, 7);
  assert.equal(yieldOut.priceVsZestimateUsd, 5700);

  // 6. Mocked RapidAPI call (HTTP 201 Accepted/Created as returned by RapidAPI)
  let capturedUrl = "";
  let capturedHeaders = {};
  let capturedBody = null;
  const mockFetch = async (url, init) => {
    capturedUrl = url;
    capturedHeaders = init.headers;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      status: 201,
      text: async () => JSON.stringify(SAMPLE),
    };
  };
  const liveOut = await callTool(
    "get_zillow_property_details",
    { homes: ["29503576"], maxComparables: 3, includeLocationScores: true },
    { fetchImpl: mockFetch, apiKey: "test-rapidapi-key" }
  );
  assert.equal(capturedUrl, "https://zillow-detail-scraper1.p.rapidapi.com/");
  assert.equal(capturedHeaders["X-RapidAPI-Host"], "zillow-detail-scraper1.p.rapidapi.com");
  assert.equal(capturedHeaders["X-RapidAPI-Key"], "test-rapidapi-key");
  assert.deepEqual(capturedBody.homes, ["29503576"]);
  assert.equal(liveOut.count, 1);

  // 7. screen_zillow_investment_deals filters correctly
  const screenOut = await callTool(
    "screen_zillow_investment_deals",
    { homes: ["29503576"], minGrossRentalYield: 6.5, maxPrice: 400000 },
    { fetchImpl: mockFetch, apiKey: "test-rapidapi-key" }
  );
  assert.equal(screenOut.scannedCount, 1);
  assert.equal(screenOut.matchedCount, 1);
  assert.equal(screenOut.matches[0].zpid, "29503576");

  // 8. Missing RAPIDAPI_KEY produces clear actionable error
  const errResp = await handleRpcMessage(
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "get_zillow_property_details", arguments: { homes: ["29503576"] } },
    },
    { apiKey: "" }
  );
  assert.equal(errResp.result.isError, true);
  assert.match(errResp.result.content[0].text, /RAPIDAPI_KEY/);

  // 9. Real stdio subprocess smoke test
  const stdinLines = [
    JSON.stringify({ jsonrpc: "2.0", id: 10, method: "initialize", params: { protocolVersion: "2025-11-25" } }),
    JSON.stringify({ jsonrpc: "2.0", id: 11, method: "tools/list" }),
    JSON.stringify({ jsonrpc: "2.0", id: 12, method: "tools/call", params: { name: "get_sample_property", arguments: {} } }),
  ].join("\n") + "\n";

  const proc = spawnSync(process.execPath, [path.join(REPO_DIR, "src", "server.mjs")], {
    input: stdinLines,
    encoding: "utf-8",
  });
  assert.equal(proc.status, 0, proc.stderr);
  const outLines = proc.stdout.trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(outLines.length, 3);
  assert.equal(outLines[0].id, 10);
  assert.equal(outLines[1].result.tools.length, 5);
  assert.equal(outLines[2].result.isError, false);

  // 10. Validate manifests & configs JSON parse cleanly
  for (const rel of [
    "package.json",
    "server.json",
    "glama.json",
    "schema.jsonld",
    "configs/claude-desktop.json",
    "configs/cursor.mcp.json",
    "configs/windsurf.mcp.json",
    "configs/vscode.mcp.json",
    "configs/chatgpt-responses-api.json",
  ]) {
    const parsed = JSON.parse(fs.readFileSync(path.join(REPO_DIR, rel), "utf-8"));
    assert.ok(parsed && typeof parsed === "object", `${rel} should parse as JSON object`);
  }

  console.log("All 10 Node.js MCP wrapper tests passed.");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
