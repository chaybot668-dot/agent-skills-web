# FLOW Terminal — Futures Market Explorer v2.0

A standalone **read-only**, Vietnamese/English trading-research dashboard for Binance public **USDⓈ-M Futures**, **COIN-M Futures**, and **Spot** feeds.

## Market coverage

- Obtains the current **TRADING** contract catalog on-demand from Binance REST `exchangeInfo`. It does not hard-code supported contracts.
- Searches the complete current catalog, including **BTCUSDT**, **ETHUSDT**, metals contracts such as **XAUUSDT** (gold) and **XAGUSDT** (silver), and trading symbols matching **OGUSDT** or **OPGUSDT** when they are actually available.
- Filter by USDT, USDC, metals, newly listed within the last 30 days (when `onboardDate` exists), or locally saved favourites.
- Displays all available symbols in a scrollable, incrementally rendered catalog. The first 120 rows are shown, and scrolling loads more.
- A single all-market `!miniTicker@arr` stream updates summary prices and changes. An initial public `ticker/24hr` REST call optionally seeds values. The listing refreshes every 15 minutes without interrupting the active book.
- Only the **selected contract** opens high-frequency Level 2 depth and trade streams; the page does not subscribe to the order book of every listed symbol. This avoids excess browser CPU, bandwidth and rate limits.

## Selected instrument data

- **Level 2 market-by-price**: partial order book top 20 bid/ask levels at 100 ms where supported, DOM, spread and price-level imbalance.
- Liquidity heatmap generated from snapshots observed by the browser **since the page opened**; recent aggregate trade events and indicative aggressive-buy/sell delta.
- Live Futures **Mark Price, Index Price, Funding Rate and next funding time** via the relevant `@markPrice@1s` stream if returned by Binance.
- Public **Open Interest** snapshot for the selected Futures instrument, refreshed approximately every 60 seconds using REST. For COIN-M, quantity and notional follow contract-size conventions.
- 24 h summary turnover from Binance's public ticker feed, public liquidation **snapshot** events via `@forceOrder` when received.
- No API key, no order-entry functions, no position/account data and no simulated prices.

## UI

Bilingual Vietnamese/English, dark/light, configurable buy/sell/accent/heatmap colors and opacity, responsive desktop/mobile, local favourites, active symbol persistence, reconnect with visible offline status.

## Run

Use `standalone.html` to run as a single file (or `index.html` with `styles.css` and `app.js` in the same directory). For local use, run `python3 -m http.server 8080` in this folder and open `http://localhost:8080`.

## Important limitations

- Contract list is automatically fetched. A missing contract is not fabricated; availability depends on Binance's own `TRADING` status and your jurisdiction/network.
- REST/WebSocket access from a browser is network-, CORS- and region-dependent; if blocked, the page displays an error rather than fake price data.
- Only **20 aggregated levels** per side. There are **no individual order IDs (Level 3)**, no full-depth L3 tape, no inferred iceberg/spoofing guarantees, and no RPI orders in the ordinary partial depth feed.
- Heatmap and rolling stats are **local-session data**, not complete historical market data or continuously recorded feeds.
- The public liquidation stream reports snapshots, not every liquidation. Open interest is a periodic snapshot, not tick-by-tick history.
- Some markets, especially TradFi, may stop emitting updates outside relevant sessions. Exchange information and market conditions vary.
- COIN-M executions use the Binance contract size when calculating notional. COIN-M quantities are contracts, not units of the base asset.
- Trading futures carries significant liquidation and leverage risk; this research dashboard does not place trades or provide investment recommendations.

## Official API references

- USDⓈ-M market REST: https://developers.binance.info/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/rest-api/market-data
- USDⓈ-M public depth WebSocket: https://developers.binance.info/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/ws-streams/public
- USDⓈ-M trades, mark-price, mini ticker WebSocket: https://developers.binance.info/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/ws-streams/market
- COIN-M REST: https://developers.binance.me/en/docs/catalog/core-trading-derivatives-trading-coin-m-futures/api/rest-api/market-data
- Binance Futures gold/silver: https://www.binance.com/en/learn/binance-futures-tradfi-perpetual-contracts