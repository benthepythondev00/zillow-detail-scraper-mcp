# Claude Code Setup

Clone the MIT repository and add the local stdio server:

```bash
git clone https://github.com/benthepythondev00/zillow-detail-scraper-mcp.git
cd zillow-detail-scraper-mcp
claude mcp add zillow-detail-scraper \
  -e RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY \
  -- node "$(pwd)/src/server.mjs"
```

Or with Python 3.10+ (stdlib only):

```bash
claude mcp add zillow-detail-scraper \
  -e RAPIDAPI_KEY=YOUR_RAPIDAPI_KEY \
  -- python3 "$(pwd)/python/zillow_detail_mcp.py"
```
