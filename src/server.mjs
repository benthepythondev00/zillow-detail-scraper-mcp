#!/usr/bin/env node
/**
 * Zillow Detail Scraper MIT-licensed local stdio MCP wrapper (zero external dependencies, Node 18+).
 *
 * Bridges stdio MCP clients (Claude Desktop, Claude Code, Cursor, Windsurf, VS Code,
 * Codex CLI, LangChain, CrewAI) to Zillow Detail Scraper on RapidAPI:
 *   https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1
 *
 * Keyless local tools (work immediately with zero API key):
 *   - get_sample_property
 *   - get_pricing_plans
 *   - calculate_rental_yield
 *
 * Live RapidAPI tools (require RAPIDAPI_KEY from your RapidAPI subscription):
 *   - get_zillow_property_details
 *   - screen_zillow_investment_deals
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE_PATH = path.resolve(__dirname, "..", "examples", "live-sample-property.json");

export const SERVER_INFO = {
  name: "zillow-detail-scraper-mcp",
  title: "Zillow Detail Scraper MCP Wrapper (RapidAPI)",
  version: "1.0.0",
};

export const SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
];

export const RAPIDAPI_HOST =
  process.env.ZILLOW_RAPIDAPI_HOST || "zillow-detail-scraper1.p.rapidapi.com";
export const RAPIDAPI_URL =
  process.env.ZILLOW_RAPIDAPI_URL || `https://${RAPIDAPI_HOST}/`;
export const RAPIDAPI_LISTING_URL =
  "https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1";

export const PRICING_PLANS = [
  { name: "Basic", price_usd_month: 0.0, requests_per_month: 10, limit_type: "hard_cap" },
  { name: "Pro", price_usd_month: 4.99, requests_per_month: 359, limit_type: "soft_overage" },
  {
    name: "Ultra",
    price_usd_month: 29.99,
    requests_per_month: 2162,
    limit_type: "soft_overage",
    recommended: true,
  },
  { name: "Mega", price_usd_month: 99.99, requests_per_month: 7210, limit_type: "soft_overage" },
];

export const TOOLS = [
  {
    name: "get_zillow_property_details",
    title: "Fetch live Zillow property details by URL, ZPID, or US address",
    description:
      "Call Zillow Detail Scraper on RapidAPI (POST /) to return up to 71 live property fields (price, Zestimate, rent Zestimate, gross rental yield, stale flags, price and tax history, agent phone, schools, climate risk, optional comparables, Zestimate history, and Walk/Transit/Bike Score) for 1 to 20 US homes per request. Requires RAPIDAPI_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        homes: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: 20,
          description:
            "1 to 20 Zillow home URLs, ZPIDs, or full US street addresses with city and state.",
        },
        maxComparables: {
          type: "integer",
          minimum: 0,
          maximum: 10,
          default: 0,
          description: "Number of comparable homes to include (0-10). No extra charge.",
        },
        includeZestimateHistory: {
          type: "boolean",
          default: false,
          description: "Include 10-year monthly Zestimate history. No extra charge.",
        },
        includeLocationScores: {
          type: "boolean",
          default: false,
          description: "Include Walk, Transit, and Bike Score where available. No extra charge.",
        },
      },
      required: ["homes"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "screen_zillow_investment_deals",
    title: "Batch-fetch and filter Zillow homes by investor underwriting criteria",
    description:
      "Fetch 1 to 20 US homes from Zillow Detail Scraper on RapidAPI and filter/rank matches by minGrossRentalYield, maxPrice, minBeds, staleOnly, or priceCutOnly. Requires RAPIDAPI_KEY.",
    inputSchema: {
      type: "object",
      properties: {
        homes: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: 20,
          description: "1 to 20 Zillow URLs, ZPIDs, or US street addresses to screen.",
        },
        minGrossRentalYield: {
          type: "number",
          description: "Minimum grossRentalYield percentage (e.g. 6.5).",
        },
        maxPrice: {
          type: "number",
          description: "Maximum asking or Zestimate price in USD.",
        },
        minBeds: {
          type: "number",
          description: "Minimum bedroom count.",
        },
        staleOnly: {
          type: "boolean",
          default: false,
          description: "Keep only listings where staleListing is true.",
        },
        priceCutOnly: {
          type: "boolean",
          default: false,
          description: "Keep only listings with priceCuts > 0.",
        },
        maxComparables: {
          type: "integer",
          minimum: 0,
          maximum: 10,
          default: 0,
        },
        includeLocationScores: {
          type: "boolean",
          default: false,
        },
      },
      required: ["homes"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  {
    name: "get_sample_property",
    title: "Inspect a live-captured Zillow property JSON sample (keyless)",
    description:
      "Return the verified live-captured Zillow Detail Scraper response (71 fields for 7706 Cloudberry Cir, Austin, TX 78745) with zero API key so agents and developers can inspect the exact schema before subscribing.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "get_pricing_plans",
    title: "Get live Zillow Detail Scraper RapidAPI plans (keyless)",
    description:
      "Return the live RapidAPI subscription plans, monthly quotas, and subscribe URL for Zillow Detail Scraper. Works offline with zero API key.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "calculate_rental_yield",
    title: "Calculate gross yield, net yield, and Zestimate spread locally (keyless)",
    description:
      "Compute gross rental yield, price-to-rent ratio, estimated net yield (after property tax and operating expense ratio), and asking-vs-Zestimate spread locally with zero API key.",
    inputSchema: {
      type: "object",
      properties: {
        price: { type: "number", description: "Purchase or asking price in USD (> 0)." },
        monthlyRent: { type: "number", description: "Monthly rent or rentZestimate in USD (> 0)." },
        annualPropertyTax: {
          type: "number",
          default: 0,
          description: "Annual property tax in USD (e.g. taxAnnualAmount).",
        },
        expenseRatioPct: {
          type: "number",
          default: 30,
          description: "Non-tax operating expense percentage of gross rent (default 30).",
        },
        zestimate: {
          type: "number",
          description: "Optional Zestimate in USD to compute spread.",
        },
      },
      required: ["price", "monthlyRent"],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
];

export function validateHomes(homes) {
  if (!Array.isArray(homes) || homes.length === 0) {
    throw new Error("`homes` must be a non-empty array of 1 to 20 Zillow URLs, ZPIDs, or US street addresses.");
  }
  if (homes.length > 20) {
    throw new Error(`\`homes\` accepts at most 20 entries per request, got ${homes.length}.`);
  }
  const cleaned = homes.map((h) => String(h ?? "").trim()).filter(Boolean);
  if (cleaned.length === 0) {
    throw new Error("`homes` must contain at least one non-empty string.");
  }
  return cleaned;
}

export function clampInt(val, defaultVal, min, max, name) {
  if (val === undefined || val === null || val === "") return defaultVal;
  const num = Number(val);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new Error(`\`${name}\` must be an integer between ${min} and ${max}.`);
  }
  return num;
}

export function calculateRentalYield(args = {}) {
  const price = Number(args.price);
  const monthlyRent = Number(args.monthlyRent);
  const annualTax = Number(args.annualPropertyTax ?? 0);
  const expenseRatioPct = Number(args.expenseRatioPct ?? 30);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("`price` must be a positive number.");
  }
  if (!Number.isFinite(monthlyRent) || monthlyRent <= 0) {
    throw new Error("`monthlyRent` must be a positive number.");
  }
  if (!Number.isFinite(annualTax) || annualTax < 0) {
    throw new Error("`annualPropertyTax` must be >= 0.");
  }
  if (!Number.isFinite(expenseRatioPct) || expenseRatioPct < 0 || expenseRatioPct > 95) {
    throw new Error("`expenseRatioPct` must be between 0 and 95.");
  }
  const annualRent = monthlyRent * 12;
  const grossYieldPct = Number(((annualRent / price) * 100).toFixed(2));
  const priceToRentRatio = Number((price / annualRent).toFixed(2));
  const operatingExpenses = annualRent * (expenseRatioPct / 100);
  const estimatedNoi = annualRent - operatingExpenses - annualTax;
  const estimatedNetYieldPct = Number(((estimatedNoi / price) * 100).toFixed(2));
  const out = {
    price,
    monthlyRent,
    annualRent,
    annualPropertyTax: annualTax,
    expenseRatioPct,
    grossYieldPct,
    estimatedNoi: Number(estimatedNoi.toFixed(2)),
    estimatedNetYieldPct,
    priceToRentRatio,
  };
  if (args.zestimate !== undefined && args.zestimate !== null) {
    const zest = Number(args.zestimate);
    if (Number.isFinite(zest) && zest > 0) {
      out.zestimate = zest;
      out.priceVsZestimateUsd = Number((price - zest).toFixed(2));
      out.priceVsZestimatePct = Number((((price - zest) / zest) * 100).toFixed(2));
    }
  }
  return out;
}

export function filterInvestmentDeals(rows, filters = {}) {
  const matches = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const price = typeof row.price === "number" ? row.price : row.zestimate;
    const yld = typeof row.grossRentalYield === "number" ? row.grossRentalYield : null;
    const beds = typeof row.bedrooms === "number" ? row.bedrooms : null;
    if (filters.minGrossRentalYield !== undefined && (yld === null || yld < Number(filters.minGrossRentalYield))) {
      continue;
    }
    if (filters.maxPrice !== undefined && (typeof price !== "number" || price > Number(filters.maxPrice))) {
      continue;
    }
    if (filters.minBeds !== undefined && (beds === null || beds < Number(filters.minBeds))) {
      continue;
    }
    if (filters.staleOnly && !row.staleListing) {
      continue;
    }
    if (filters.priceCutOnly && !(typeof row.priceCuts === "number" && row.priceCuts > 0)) {
      continue;
    }
    matches.push({
      zpid: row.zpid ?? null,
      address: row.address ?? row.input ?? null,
      homeStatus: row.homeStatus ?? null,
      price: row.price ?? null,
      zestimate: row.zestimate ?? null,
      rentZestimate: row.rentZestimate ?? null,
      grossRentalYield: row.grossRentalYield ?? null,
      bedrooms: row.bedrooms ?? null,
      bathrooms: row.bathrooms ?? null,
      livingArea: row.livingArea ?? null,
      daysOnZillow: row.daysOnZillow ?? null,
      staleListing: Boolean(row.staleListing),
      priceCuts: row.priceCuts ?? 0,
      agentName: row.agentName ?? null,
      agentPhone: row.agentPhone ?? null,
      url: row.url ?? null,
    });
  }
  matches.sort((a, b) => (b.grossRentalYield ?? -1) - (a.grossRentalYield ?? -1));
  return {
    scannedCount: rows.length,
    matchedCount: matches.length,
    filters,
    matches,
  };
}

export async function callRapidApi(payload, { fetchImpl = globalThis.fetch, apiKey = process.env.RAPIDAPI_KEY } = {}) {
  if (!apiKey || !String(apiKey).trim()) {
    throw new Error(
      `RAPIDAPI_KEY environment variable is required for live lookups. Subscribe (free Basic tier: 10 requests/mo) at ${RAPIDAPI_LISTING_URL} or call get_sample_property to inspect the schema offline.`
    );
  }
  const resp = await fetchImpl(RAPIDAPI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RapidAPI-Key": String(apiKey).trim(),
      "X-RapidAPI-Host": RAPIDAPI_HOST,
    },
    body: JSON.stringify(payload),
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`RapidAPI HTTP ${resp.status}: ${text.slice(0, 300)}`);
  }
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : [parsed];
}

export async function callTool(name, args = {}, opts = {}) {
  if (name === "get_sample_property") {
    const sample = JSON.parse(fs.readFileSync(SAMPLE_PATH, "utf-8"));
    return {
      source: "live_captured_sample",
      listingUrl: RAPIDAPI_LISTING_URL,
      recordCount: sample.length,
      properties: sample,
    };
  }
  if (name === "get_pricing_plans") {
    return {
      apiName: "Zillow Detail Scraper",
      provider: "benthepythondev",
      rapidapiUrl: RAPIDAPI_LISTING_URL,
      rapidapiHost: RAPIDAPI_HOST,
      endpoint: "POST /",
      maxHomesPerRequest: 20,
      plans: PRICING_PLANS,
    };
  }
  if (name === "calculate_rental_yield") {
    return calculateRentalYield(args);
  }
  if (name === "get_zillow_property_details") {
    const payload = {
      homes: validateHomes(args.homes),
      maxComparables: clampInt(args.maxComparables, 0, 0, 10, "maxComparables"),
      includeZestimateHistory: Boolean(args.includeZestimateHistory),
      includeLocationScores: Boolean(args.includeLocationScores),
    };
    const rows = await callRapidApi(payload, opts);
    return {
      count: rows.length,
      properties: rows,
    };
  }
  if (name === "screen_zillow_investment_deals") {
    const payload = {
      homes: validateHomes(args.homes),
      maxComparables: clampInt(args.maxComparables, 0, 0, 10, "maxComparables"),
      includeZestimateHistory: false,
      includeLocationScores: Boolean(args.includeLocationScores),
    };
    const rows = await callRapidApi(payload, opts);
    return filterInvestmentDeals(rows, {
      minGrossRentalYield: args.minGrossRentalYield,
      maxPrice: args.maxPrice,
      minBeds: args.minBeds,
      staleOnly: Boolean(args.staleOnly),
      priceCutOnly: Boolean(args.priceCutOnly),
    });
  }
  throw new Error(`Unknown tool: ${name}`);
}

export async function handleRpcMessage(msg, opts = {}) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    return {
      jsonrpc: "2.0",
      id: msg?.id ?? null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
    };
  }
  const { id, method, params } = msg;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }
  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }
  if (method === "initialize") {
    const requested = params?.protocolVersion;
    const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
      ? requested
      : SUPPORTED_PROTOCOL_VERSIONS[0];
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    const toolName = params?.name;
    const toolArgs = params?.arguments ?? {};
    try {
      const result = await callTool(toolName, toolArgs, opts);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          isError: false,
        },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: String(err?.message || err) }],
          isError: true,
        },
      };
    }
  }
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export function startStdioServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error" },
        }) + "\n"
      );
      return;
    }
    const response = await handleRpcMessage(parsed);
    if (response !== null && response !== undefined) {
      process.stdout.write(JSON.stringify(response) + "\n");
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startStdioServer();
}
