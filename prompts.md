# Ready-to-Paste Prompts for Zillow Detail Scraper MCP

1. **Inspect the output schema with zero API key**
   > Call `get_sample_property` and list the valuation, rental yield, school, climate risk, and listing agent fields returned by Zillow Detail Scraper.

2. **Enrich a single US home with comps and Walk Score**
   > Look up `7706 Cloudberry Cir, Austin, TX 78745` with `maxComparables: 5` and `includeLocationScores: true`, then summarize the asking price vs Zestimate, rent Zestimate, gross rental yield, and nearest sold comps.

3. **Screen a batch of investor targets**
   > Run `screen_zillow_investment_deals` on these 5 addresses and keep only homes with `minGrossRentalYield: 6.5` and `maxPrice: 450000`. Show address, price, rent Zestimate, gross yield, days on Zillow, and listing agent phone in a markdown table.

4. **Underwrite cash flow locally**
   > Use `calculate_rental_yield` for a $375,000 purchase price, $2,188 monthly rent, $7,236 annual property tax, and 35% operating expense ratio. Compare gross yield, estimated net yield, and price-to-rent ratio.

5. **Compare RapidAPI quota plans**
   > Call `get_pricing_plans` and tell me which plan fits a team enriching 1,500 Zillow properties per month in batches of 10 homes per request.
