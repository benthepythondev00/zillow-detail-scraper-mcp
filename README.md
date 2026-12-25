# Zillow Detail Scraper MCP Kit (MIT)

**Zillow Detail Scraper MCP Kit** is an open-source, MIT-licensed, zero-dependency local stdio Model Context Protocol (MCP) wrapper in Node.js 18+ and Python 3.10+ for [Zillow Detail Scraper on RapidAPI](https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1). It connects Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Codex CLI, and OpenAI Agents SDK to live US Zillow property records (71 fields including price, Zestimate, rent Zestimate, gross rental yield, stale-listing flags, price and tax history, listing agent phone, schools, climate risk, comparables, and Walk Score) for up to 20 homes per request.

Maintained by **benthepythondev** | Last updated: **2026-12-24**

## What does this MCP wrapper include?

- **Two zero-dependency stdio servers**: [`src/server.mjs`](src/server.mjs) (Node.js 18+) and [`python/zillow_detail_mcp.py`](python/zillow_detail_mcp.py) (Python 3.10+ stdlib only).
- **3 keyless local tools** (`get_sample_property`, `get_pricing_plans`, `calculate_rental_yield`) that work offline immediately before you subscribe.
- **2 live RapidAPI tools** (`get_zillow_property_details`, `screen_zillow_investment_deals`) calling `POST https://zillow-detail-scraper1.p.rapidapi.com/` (handling both HTTP 200 and 201 responses).
- **8 copy-paste AI client configs** under [`configs/`](configs/) plus MCP Registry ([`server.json`](server.json)), Glama ([`glama.json`](glama.json)), and Schema.org ([`schema.jsonld`](schema.jsonld)) manifests.
- **Verified live sample output** ([`examples/live-sample-property.json`](examples/live-sample-property.json)) captured from RapidAPI on 2026-12-24.

## Which tools are exposed?

| Tool | Auth required | What it does |
| --- | --- | --- |
| `get_zillow_property_details` | `RAPIDAPI_KEY` | Fetch up to 71 live Zillow fields for 1 to 20 US homes by Zillow URL, ZPID, or street address, with optional `maxComparables` (0-10), `includeZestimateHistory`, and `includeLocationScores` |
| `screen_zillow_investment_deals` | `RAPIDAPI_KEY` | Batch-fetch up to 20 US homes and filter/rank by `minGrossRentalYield`, `maxPrice`, `minBeds`, `staleOnly`, and `priceCutOnly` |
| `get_sample_property` | None (local) | Return the live-captured 71-field Austin, TX property record (`zpid: 29503576`) so agents can inspect the schema offline |
| `get_pricing_plans` | None (local) | Return live RapidAPI plans, monthly request quotas, and subscription link |
| `calculate_rental_yield` | None (local) | Compute gross rental yield, estimated net yield (after property tax and operating expense ratio), price-to-rent ratio, and price-vs-Zestimate spread |

## How do I install and run it?

### Step 1: Subscribe to Zillow Detail Scraper on RapidAPI

Get your `RAPIDAPI_KEY` at [rapidapi.com/benthepythondev/api/zillow-detail-scraper1](https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1). The free **Basic** tier includes 10 hard-capped requests per month (up to 20 homes per request).

### Step 2: Clone and test locally

```bash
git clone https://github.com/benthepythondev00/zillow-detail-scraper-mcp.git
cd zillow-detail-scraper-mcp
npm test
python3 -m unittest discover -s tests -v
```

### Step 3: Add to your MCP client

Copy-paste config for **Claude Desktop** (`claude_desktop_config.json`) or **Cursor** (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zillow-detail-scraper": {
      "command": "node",
      "args": ["/ABS/PATH/TO/zillow-detail-scraper-mcp/src/server.mjs"],
      "env": {
        "RAPIDAPI_KEY": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

All 8 client setup files live in [`configs/`](configs/):
- Claude Desktop: [`configs/claude-desktop.json`](configs/claude-desktop.json)
- Claude Code: [`configs/claude-code.md`](configs/claude-code.md)
- Cursor: [`configs/cursor.mcp.json`](configs/cursor.mcp.json)
- Windsurf: [`configs/windsurf.mcp.json`](configs/windsurf.mcp.json)
- VS Code: [`configs/vscode.mcp.json`](configs/vscode.mcp.json)
- Codex CLI: [`configs/codex-cli.toml`](configs/codex-cli.toml)
- OpenAI Agents SDK: [`configs/openai-agents-sdk.py`](configs/openai-agents-sdk.py)
- ChatGPT Responses API: [`configs/chatgpt-responses-api.json`](configs/chatgpt-responses-api.json)

## What does live sample output look like?

Captured live from `POST https://zillow-detail-scraper1.p.rapidapi.com/` on **2026-12-24T14:28:03Z** for `7706 Cloudberry Cir, Austin, TX 78745` (`maxComparables: 3`, `includeLocationScores: true`). Full 71-field record: [`examples/live-sample-property.json`](examples/live-sample-property.json).

```json
{
  "zpid": "29503576",
  "address": "7706 Cloudberry Cir, Austin, TX 78745",
  "homeStatus": "FOR_SALE",
  "homeType": "SINGLE_FAMILY",
  "price": 375000,
  "zestimate": 369300,
  "rentZestimate": 2188,
  "grossRentalYield": 7,
  "priceToRentRatio": 14.3,
  "pricePerSqft": 344,
  "bedrooms": 3,
  "bathrooms": 2,
  "livingArea": 1090,
  "lotSize": 14287,
  "yearBuilt": 1980,
  "daysOnZillow": 12,
  "staleListing": false,
  "priceCuts": 0,
  "taxAnnualAmount": 7236,
  "walkScore": 60,
  "transitScore": 36,
  "bikeScore": 49,
  "agentName": "Jenny Kim",
  "agentPhone": "(512) 971-0299",
  "brokerName": "eXp Realty, LLC",
  "mlsId": "9949157",
  "mlsName": "Unlock MLS"
}
```

## How much does Zillow Detail Scraper cost on RapidAPI?

Plans verified on the [live RapidAPI Pricing page](https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1):

| Plan | Price | Monthly quota | Limit type |
| --- | ---: | ---: | --- |
| Basic | $0/mo | 10 requests | Hard cap |
| Pro | $4.99/mo | 359 requests | Soft (overage at plan rate) |
| Ultra (Recommended) | $29.99/mo | 2,162 requests | Soft (overage at plan rate) |
| Mega | $99.99/mo | 7,210 requests | Soft (overage at plan rate) |

Each request can batch up to 20 Zillow URLs, ZPIDs, or US street addresses in `homes[]`, with `maxComparables`, `includeZestimateHistory`, and `includeLocationScores` included at no extra charge.

## Frequently asked questions

**Can I test this MCP server without a RapidAPI key?**
Yes. `get_sample_property`, `get_pricing_plans`, and `calculate_rental_yield` run locally offline with zero credentials. You only need `RAPIDAPI_KEY` for live Zillow lookups.

**Can I mix Zillow URLs, ZPIDs, and street addresses in one request?**
Yes. Pass any combination of Zillow home URLs, numeric ZPIDs, and full US street addresses (`street, city, state zip`) in the `homes` array, up to 20 per request.

**Are there ready-to-import n8n and Make.com templates for this API?**
Yes. Import 4 n8n workflows and 4 Make.com scenario blueprints from [benthepythondev00/zillow-detail-scraper-n8n-make-templates](https://github.com/benthepythondev00/zillow-detail-scraper-n8n-make-templates).

## Related resources

- **RapidAPI listing & live playground**: https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1
- **n8n & Make.com workflow templates (MIT)**: https://github.com/benthepythondev00/zillow-detail-scraper-n8n-make-templates
- **Official MCP Registry manifest**: [`server.json`](server.json)
- **Glama directory manifest**: [`glama.json`](glama.json)
- **Prompt library**: [`prompts.md`](prompts.md)

## License

MIT License — see [`LICENSE`](LICENSE).
