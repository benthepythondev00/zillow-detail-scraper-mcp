"""Offline unit and stdio smoke tests for the Python Zillow Detail Scraper MCP wrapper."""
from __future__ import annotations

import io
import json
import pathlib
import subprocess
import sys
import unittest

REPO_DIR = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_DIR / "python"))

import zillow_detail_mcp as mod  # noqa: E402


class _FakeResp:
    def __init__(self, body: str, status: int = 201) -> None:
        self._buf = io.BytesIO(body.encode("utf-8"))
        self.status = status

    def read(self) -> bytes:
        return self._buf.read()

    def __enter__(self) -> "_FakeResp":
        return self

    def __exit__(self, *args: object) -> None:
        return None


class TestPythonMcpWrapper(unittest.TestCase):
    def setUp(self) -> None:
        self.sample_raw = (REPO_DIR / "examples" / "live-sample-property.json").read_text(encoding="utf-8")

    def test_initialize_and_tools_list(self) -> None:
        init = mod.handle_rpc_message({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-11-25"}})
        self.assertEqual(init["result"]["protocolVersion"], "2025-11-25")
        listed = mod.handle_rpc_message({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        self.assertEqual(len(listed["result"]["tools"]), 5)

    def test_keyless_tools(self) -> None:
        sample = mod.call_tool("get_sample_property", {})
        self.assertEqual(sample["properties"][0]["zpid"], "29503576")
        plans = mod.call_tool("get_pricing_plans", {})
        self.assertEqual(len(plans["plans"]), 4)
        yld = mod.call_tool("calculate_rental_yield", {"price": 375000, "monthlyRent": 2188, "annualPropertyTax": 7236})
        self.assertEqual(yld["grossYieldPct"], 7.0)

    def test_mocked_rapidapi_201_and_screening(self) -> None:
        seen_headers: dict[str, str] = {}

        def fake_opener(req):  # type: ignore[no-untyped-def]
            seen_headers.update({k.lower(): v for k, v in req.header_items()})
            return _FakeResp(self.sample_raw, status=201)

        out = mod.call_tool(
            "get_zillow_property_details",
            {"homes": ["29503576"], "maxComparables": 3, "includeLocationScores": True},
            api_key="test-key",
            opener=fake_opener,
        )
        self.assertEqual(out["count"], 1)
        self.assertEqual(seen_headers["x-rapidapi-host"], "zillow-detail-scraper1.p.rapidapi.com")

        screened = mod.call_tool(
            "screen_zillow_investment_deals",
            {"homes": ["29503576"], "minGrossRentalYield": 6.5, "maxPrice": 400000},
            api_key="test-key",
            opener=fake_opener,
        )
        self.assertEqual(screened["matchedCount"], 1)

    def test_missing_api_key_returns_mcp_error(self) -> None:
        resp = mod.handle_rpc_message(
            {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "get_zillow_property_details", "arguments": {"homes": ["29503576"]}}},
            api_key="",
        )
        self.assertTrue(resp["result"]["isError"])
        self.assertIn("RAPIDAPI_KEY", resp["result"]["content"][0]["text"])

    def test_stdio_subprocess_smoke(self) -> None:
        payload = "\n".join([
            json.dumps({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-11-25"}}),
            json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_pricing_plans", "arguments": {}}}),
        ]) + "\n"
        proc = subprocess.run(
            [sys.executable, str(REPO_DIR / "python" / "zillow_detail_mcp.py")],
            input=payload,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stderr)
        lines = [json.loads(line) for line in proc.stdout.strip().splitlines()]
        self.assertEqual(len(lines), 2)
        self.assertFalse(lines[1]["result"]["isError"])


if __name__ == "__main__":
    unittest.main()
