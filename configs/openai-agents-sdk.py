"""OpenAI Agents SDK example connecting to zillow-detail-scraper-mcp over stdio."""
import asyncio
import os
from agents import Agent, Runner
from agents.mcp import MCPServerStdio


async def main() -> None:
    async with MCPServerStdio(
        params={
            "command": "node",
            "args": ["./src/server.mjs"],
            "env": {"RAPIDAPI_KEY": os.environ.get("RAPIDAPI_KEY", "")},
        }
    ) as server:
        agent = Agent(
            name="Zillow Underwriter",
            instructions="Use Zillow Detail Scraper tools to enrich and underwrite US residential properties.",
            mcp_servers=[server],
        )
        result = await Runner.run(agent, "Call get_sample_property and summarize the Austin, TX home.")
        print(result.final_output)


if __name__ == "__main__":
    asyncio.run(main())
