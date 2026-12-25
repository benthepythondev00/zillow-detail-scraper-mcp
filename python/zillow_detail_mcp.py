#!/usr/bin/env python3
"""Zillow Detail Scraper MIT-licensed local stdio MCP wrapper (Python 3.10+, stdlib only).

Bridges stdio MCP clients to Zillow Detail Scraper on RapidAPI:
  https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1
"""
from __future__ import annotations

import json
import os
import pathlib
import sys
import urllib.error
import urllib.request
from typing import Any, Callable

SERVER_INFO = {
    "name": "zillow-detail-scraper-mcp-python",
    "title": "Zillow Detail Scraper MCP Wrapper (Python, RapidAPI)",
    "version": "1.0.0",
}

SUPPORTED_PROTOCOL_VERSIONS = [
    "2025-11-25",
    "2025-06-18",
    "2025-03-26",
    "2024-11-05",
]

RAPIDAPI_HOST = os.environ.get("ZILLOW_RAPIDAPI_HOST", "zillow-detail-scraper1.p.rapidapi.com")
RAPIDAPI_URL = os.environ.get("ZILLOW_RAPIDAPI_URL", f"https://{RAPIDAPI_HOST}/")
RAPIDAPI_LISTING_URL = "https://rapidapi.com/benthepythondev/api/zillow-detail-scraper1"
SAMPLE_PATH = pathlib.Path(__file__).resolve().parent.parent / "examples" / "live-sample-property.json"

PRICING_PLANS = [
    {"name": "Basic", "price_usd_month": 0.0, "requests_per_month": 10, "limit_type": "hard_cap"},
    {"name": "Pro", "price_usd_month": 4.99, "requests_per_month": 359, "limit_type": "soft_overage"},
    {"name": "Ultra", "price_usd_month": 29.99, "requests_per_month": 2162, "limit_type": "soft_overage", "recommended": True},
    {"name": "Mega", "price_usd_month": 99.99, "requests_per_month": 7210, "limit_type": "soft_overage"},
]

TOOLS = [
    {
        "name": "get_zillow_property_details",
        "title": "Fetch live Zillow property details by URL, ZPID, or US address",
        "description": (
            "Call Zillow Detail Scraper on RapidAPI (POST /) to return up to 71 live property fields "
            "(price, Zestimate, rent Zestimate, gross rental yield, stale flags, price and tax history, "
            "agent phone, schools, climate risk, optional comparables, Zestimate history, and Walk/Transit/Bike Score) "
            "for 1 to 20 US homes per request. Requires RAPIDAPI_KEY."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "homes": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 20},
                "maxComparables": {"type": "integer", "minimum": 0, "maximum": 10, "default": 0},
                "includeZestimateHistory": {"type": "boolean", "default": False},
                "includeLocationScores": {"type": "boolean", "default": False},
            },
            "required": ["homes"],
            "additionalProperties": False,
        },
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": True},
    },
    {
        "name": "screen_zillow_investment_deals",
        "title": "Batch-fetch and filter Zillow homes by investor underwriting criteria",
        "description": (
            "Fetch 1 to 20 US homes from Zillow Detail Scraper on RapidAPI and filter/rank matches by "
            "minGrossRentalYield, maxPrice, minBeds, staleOnly, or priceCutOnly. Requires RAPIDAPI_KEY."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "homes": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 20},
                "minGrossRentalYield": {"type": "number"},
                "maxPrice": {"type": "number"},
                "minBeds": {"type": "number"},
                "staleOnly": {"type": "boolean", "default": False},
                "priceCutOnly": {"type": "boolean", "default": False},
                "maxComparables": {"type": "integer", "minimum": 0, "maximum": 10, "default": 0},
                "includeLocationScores": {"type": "boolean", "default": False},
            },
            "required": ["homes"],
            "additionalProperties": False,
        },
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": True},
    },
    {
        "name": "get_sample_property",
        "title": "Inspect a live-captured Zillow property JSON sample (keyless)",
        "description": "Return the verified live-captured Zillow Detail Scraper response (71 fields for 7706 Cloudberry Cir, Austin, TX 78745) with zero API key.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    },
    {
        "name": "get_pricing_plans",
        "title": "Get live Zillow Detail Scraper RapidAPI plans (keyless)",
        "description": "Return live RapidAPI subscription plans, monthly quotas, and subscribe URL for Zillow Detail Scraper.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    },
    {
        "name": "calculate_rental_yield",
        "title": "Calculate gross yield, net yield, and Zestimate spread locally (keyless)",
        "description": "Compute gross rental yield, price-to-rent ratio, estimated net yield, and asking-vs-Zestimate spread locally with zero API key.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "price": {"type": "number"},
                "monthlyRent": {"type": "number"},
                "annualPropertyTax": {"type": "number", "default": 0},
                "expenseRatioPct": {"type": "number", "default": 30},
                "zestimate": {"type": "number"},
            },
            "required": ["price", "monthlyRent"],
            "additionalProperties": False,
        },
        "annotations": {"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False},
    },
]


def validate_homes(homes: Any) -> list[str]:
    if not isinstance(homes, list) or not homes:
        raise ValueError("`homes` must be a non-empty list of 1 to 20 Zillow URLs, ZPIDs, or US street addresses.")
    if len(homes) > 20:
        raise ValueError(f"`homes` accepts at most 20 entries per request, got {len(homes)}.")
    cleaned = [str(item).strip() for item in homes if str(item or "").strip()]
    if not cleaned:
        raise ValueError("`homes` must contain at least one non-empty string.")
    return cleaned


def clamp_int(value: Any, default: int, lo: int, hi: int, name: str) -> int:
    if value is None or value == "":
        return default
    if isinstance(value, bool) or not isinstance(value, int) or not (lo <= value <= hi):
        raise ValueError(f"`{name}` must be an integer between {lo} and {hi}.")
    return value


def calculate_rental_yield(args: dict[str, Any]) -> dict[str, Any]:
    price = float(args["price"])
    monthly_rent = float(args["monthlyRent"])
    annual_tax = float(args.get("annualPropertyTax", 0) or 0)
    expense_pct = float(args.get("expenseRatioPct", 30) if args.get("expenseRatioPct") is not None else 30)
    if price <= 0:
        raise ValueError("`price` must be a positive number.")
    if monthly_rent <= 0:
        raise ValueError("`monthlyRent` must be a positive number.")
    if annual_tax < 0:
        raise ValueError("`annualPropertyTax` must be >= 0.")
    if not (0 <= expense_pct <= 95):
        raise ValueError("`expenseRatioPct` must be between 0 and 95.")
    annual_rent = monthly_rent * 12.0
    gross_yield = round((annual_rent / price) * 100.0, 2)
    price_to_rent = round(price / annual_rent, 2)
    noi = annual_rent - annual_rent * (expense_pct / 100.0) - annual_tax
    net_yield = round((noi / price) * 100.0, 2)
    out: dict[str, Any] = {
        "price": price,
        "monthlyRent": monthly_rent,
        "annualRent": annual_rent,
        "annualPropertyTax": annual_tax,
        "expenseRatioPct": expense_pct,
        "grossYieldPct": gross_yield,
        "estimatedNoi": round(noi, 2),
        "estimatedNetYieldPct": net_yield,
        "priceToRentRatio": price_to_rent,
    }
    if args.get("zestimate") is not None:
        zest = float(args["zestimate"])
        if zest > 0:
            out["zestimate"] = zest
            out["priceVsZestimateUsd"] = round(price - zest, 2)
            out["priceVsZestimatePct"] = round(((price - zest) / zest) * 100.0, 2)
    return out


def filter_investment_deals(rows: list[dict[str, Any]], filters: dict[str, Any]) -> dict[str, Any]:
    matches = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        price = row.get("price") if isinstance(row.get("price"), (int, float)) else row.get("zestimate")
        yld = row.get("grossRentalYield") if isinstance(row.get("grossRentalYield"), (int, float)) else None
        beds = row.get("bedrooms") if isinstance(row.get("bedrooms"), (int, float)) else None
        if filters.get("minGrossRentalYield") is not None and (yld is None or yld < float(filters["minGrossRentalYield"])):
            continue
        if filters.get("maxPrice") is not None and (not isinstance(price, (int, float)) or price > float(filters["maxPrice"])):
            continue
        if filters.get("minBeds") is not None and (beds is None or beds < float(filters["minBeds"])):
            continue
        if filters.get("staleOnly") and not row.get("staleListing"):
            continue
        if filters.get("priceCutOnly") and not (isinstance(row.get("priceCuts"), (int, float)) and row["priceCuts"] > 0):
            continue
        matches.append({
            "zpid": row.get("zpid"),
            "address": row.get("address") or row.get("input"),
            "homeStatus": row.get("homeStatus"),
            "price": row.get("price"),
            "zestimate": row.get("zestimate"),
            "rentZestimate": row.get("rentZestimate"),
            "grossRentalYield": row.get("grossRentalYield"),
            "bedrooms": row.get("bedrooms"),
            "bathrooms": row.get("bathrooms"),
            "livingArea": row.get("livingArea"),
            "daysOnZillow": row.get("daysOnZillow"),
            "staleListing": bool(row.get("staleListing")),
            "priceCuts": row.get("priceCuts", 0),
            "agentName": row.get("agentName"),
            "agentPhone": row.get("agentPhone"),
            "url": row.get("url"),
        })
    matches.sort(key=lambda item: item["grossRentalYield"] if item["grossRentalYield"] is not None else -1, reverse=True)
    return {
        "scannedCount": len(rows),
        "matchedCount": len(matches),
        "filters": filters,
        "matches": matches,
    }


def call_rapidapi(
    payload: dict[str, Any],
    api_key: str | None = None,
    opener: Callable[[urllib.request.Request], Any] | None = None,
) -> list[dict[str, Any]]:
    key = (api_key if api_key is not None else os.environ.get("RAPIDAPI_KEY", "")).strip()
    if not key:
        raise ValueError(
            f"RAPIDAPI_KEY environment variable is required for live lookups. "
            f"Subscribe (free Basic tier: 10 requests/mo) at {RAPIDAPI_LISTING_URL} "
            f"or call get_sample_property offline."
        )
    req = urllib.request.Request(
        RAPIDAPI_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-RapidAPI-Key": key,
            "X-RapidAPI-Host": RAPIDAPI_HOST,
        },
        method="POST",
    )
    do_open = opener or (lambda r: urllib.request.urlopen(r, timeout=45))
    try:
        with do_open(req) as resp:
            status = getattr(resp, "status", 200)
            body = resp.read().decode("utf-8")
            if not (200 <= status < 300):
                raise RuntimeError(f"RapidAPI HTTP {status}: {body[:300]}")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:300]
        raise RuntimeError(f"RapidAPI HTTP {exc.code}: {detail}") from None
    parsed = json.loads(body)
    return parsed if isinstance(parsed, list) else [parsed]


def call_tool(
    name: str,
    args: dict[str, Any] | None = None,
    api_key: str | None = None,
    opener: Callable[[urllib.request.Request], Any] | None = None,
) -> dict[str, Any]:
    arguments = args or {}
    if name == "get_sample_property":
        sample = json.loads(SAMPLE_PATH.read_text(encoding="utf-8"))
        return {
            "source": "live_captured_sample",
            "listingUrl": RAPIDAPI_LISTING_URL,
            "recordCount": len(sample),
            "properties": sample,
        }
    if name == "get_pricing_plans":
        return {
            "apiName": "Zillow Detail Scraper",
            "provider": "benthepythondev",
            "rapidapiUrl": RAPIDAPI_LISTING_URL,
            "rapidapiHost": RAPIDAPI_HOST,
            "endpoint": "POST /",
            "maxHomesPerRequest": 20,
            "plans": PRICING_PLANS,
        }
    if name == "calculate_rental_yield":
        return calculate_rental_yield(arguments)
    if name == "get_zillow_property_details":
        payload = {
            "homes": validate_homes(arguments.get("homes")),
            "maxComparables": clamp_int(arguments.get("maxComparables"), 0, 0, 10, "maxComparables"),
            "includeZestimateHistory": bool(arguments.get("includeZestimateHistory", False)),
            "includeLocationScores": bool(arguments.get("includeLocationScores", False)),
        }
        rows = call_rapidapi(payload, api_key=api_key, opener=opener)
        return {"count": len(rows), "properties": rows}
    if name == "screen_zillow_investment_deals":
        payload = {
            "homes": validate_homes(arguments.get("homes")),
            "maxComparables": clamp_int(arguments.get("maxComparables"), 0, 0, 10, "maxComparables"),
            "includeZestimateHistory": False,
            "includeLocationScores": bool(arguments.get("includeLocationScores", False)),
        }
        rows = call_rapidapi(payload, api_key=api_key, opener=opener)
        return filter_investment_deals(
            rows,
            {
                "minGrossRentalYield": arguments.get("minGrossRentalYield"),
                "maxPrice": arguments.get("maxPrice"),
                "minBeds": arguments.get("minBeds"),
                "staleOnly": bool(arguments.get("staleOnly", False)),
                "priceCutOnly": bool(arguments.get("priceCutOnly", False)),
            },
        )
    raise ValueError(f"Unknown tool: {name}")


def handle_rpc_message(
    msg: Any,
    api_key: str | None = None,
    opener: Callable[[urllib.request.Request], Any] | None = None,
) -> dict[str, Any] | None:
    if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0":
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid JSON-RPC 2.0 request"}}
    req_id = msg.get("id")
    method = msg.get("method")
    params = msg.get("params") or {}
    if method in ("notifications/initialized", "notifications/cancelled"):
        return None
    if method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {}}
    if method == "initialize":
        requested = params.get("protocolVersion")
        version = requested if requested in SUPPORTED_PROTOCOL_VERSIONS else SUPPORTED_PROTOCOL_VERSIONS[0]
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": version,
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": SERVER_INFO,
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}}
    if method == "tools/call":
        try:
            result = call_tool(params.get("name", ""), params.get("arguments"), api_key=api_key, opener=opener)
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {"content": [{"type": "text", "text": json.dumps(result, indent=2)}], "isError": False},
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {"content": [{"type": "text", "text": str(exc)}], "isError": True},
            }
    return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method not found: {method}"}}


def main() -> int:
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            sys.stdout.write(json.dumps({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}}) + "\n")
            sys.stdout.flush()
            continue
        resp = handle_rpc_message(msg)
        if resp is not None:
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
