# FLOW Terminal v3.0 — Trading Chart & Footprint

A bilingual (Vietnamese / English), **read-only**, self-hostable Binance Futures/Spot **candlestick chart with live order-flow overlays on the candles**. Designed for an individual's browser and GitHub Pages/static hosting. No trading credentials are needed; it never places orders or creates synthetic prices.

## What changed from v2

- Full-height native Canvas candlestick chart with OHLC, time and price axes, candlestick scrolling, zoom, crosshair / OHLC inspect, current-price marker, dark/light palettes, mobile responsive layout and optional fullscreen. TradingView-style layout but **not the official TradingView Charting Library**.
- **36 built-in timeframes** grouped by microseconds/minutes/hours/days/weeks/months, from **100 ms / 0.1s** to **12 months**, plus user-defined integer custom timeframes with a validity bound of 100ms–12M. Timeframes are UTC-aligned; weeks begin Monday; month-based frames use true UTC calendar months, not 30-day approximations.
- Exchange **REST `klines` historical OHLCV** for frame >= 1 minute. If requested interval is non-native (2m, 10m, 20m, 45m, 3h, 2d, 2w, 2M, 3M, 6M, 9M, 12M, etc), request the nearest compatible native Binance candle resolution and **aggregate only actual Binance OHLCV bars** to the requested UTC time buckets. Rate and 1500-source-bar limits mean that not every requested long frame has hundreds of candles; an instrument listed recently may have one or no 12-month bars.
- **Below 1 minute** (100ms, 250ms, 500ms, 1s, 2s, 5s, 10s, 15s, 30s): aggregate received `aggTrade` execution messages into OHLCV candles **only while the browser session is open**. They are not guaranteed by Binance to arrive at strictly 100ms intervals and are not historical 100ms bars. Frames with no execution have no candle rather than invented constant-price bars.
- Overlay toggles on the same **candle plot**: **Footprint** (session-only price-level aggressive buy/sell volume), **Delta** (relative buy-sell at each candle), **Liquidity L2** (resting top-20 book-price heat cells recorded during this session), and **Volume** (semi-transparent columns at the bottom of the same price plot). There is no extra standalone heatmap plot in the new default UI. Zoom in to ~80 pixels per bar for annotated footprint price rows (sell | buy).
- For **historical 1m+ Binance candles**, Binance reports aggregate volume and taker-buy-base-volume (field 9), which allows a verified *whole-candle* aggressive Buy/Sell volume split, **not** a historical per-price footprint. A specific historical price-level footprint cannot be reconstructed from OHLCV. For COIN-M, quantity conventions reflect contracts.
- Existing Binance USDⓈ-M, COIN-M and Spot instrument explorers, search for gold / metals / new listings, live top-20 market depth, trade tape, order book, funding, mark / index price, OI snapshots, liquidation snapshots and appearance settings all remain.
- Full symbol catalog isn't streamed at high frequency per instrument. Only the active instrument receives deep feeds; this is essential for responsiveness and exchange rate limits.

## Run and deploy

- Open `standalone.html` directly in your browser (network and cross-origin restrictions may affect connectivity); or run `python3 -m http.server 8080` in this directory, then visit `http://localhost:8080` to run `index.html` with `styles.css`, `app.js` and `chart.js`.
- The `standalone.html` is fully self-contained in one file, requiring **no external JavaScript libraries or CDN**. It still requires public Binance APIs / WebSockets to fetch prices.
- On GitHub Pages host as a public static project on a branch or folder. A `raw.githack.com` preview can work as a temporary host but is not controlled by GitHub Pages and is not a guaranteed production deployment.

## Real data integrity and limitations

1. All display prices, OHLCV, liquidity and executed trades are sourced from Binance public market data. The app **never falls back to invented prices**. The test suite uses mocked fixture data separately; fixture data is not built into the release.
2. Historical OHLC candles are fetched from REST. Live movement of current candles is updated by fresh trades and historical current-candle volume is refreshed by polling to avoid double-counting. During network failure historical candles may be unavailable, and live-only candles remain incomplete.
3. Historical price-by-price footprint **cannot** be calculated from REST OHLCV alone. Live session footprints come from **aggregated executions (`aggTrade`)**, not a full raw match feed. Bid/Ask refers to trade aggressor interpretation; a trade-driven footprint is not Level 3.
4. The liquidity feed is **partial top-20 aggregated market-by-price (L2)**, not historical full-depth, not order-by-order Level 3, not hidden orders, not full raw order-book reconstruction. Heat depth is sampled only while the tab is open; it can miss fleeting order additions or cancellations.
5. COIN-M market quantities can be **contract counts** rather than underlying asset volumes. Inconsistent units are not automatically converted to another economic measure.
6. Exchange service availability, rate limits, CORS policy, regional network restrictions and symbol status can block data; no signal-generation or automated order entry.
7. 100 ms candle bucket timestamp resolution does not guarantee a 100 ms feed, exact latency, or every trade match. There are no synthetic candles during no-trade periods. The local tape retains a bounded number of latest aggregated executions.
8. Browser memory/state is transient: do not treat this as a historical complete order-flow dataset or audited execution feed. For multi-day order-flow backtests and historical footprints, use a persistent backend collector + database.

## References

- Binance Futures REST Klines: https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Kline-Candlestick-Data
- Binance Futures aggTrade WebSocket: https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/Aggregate-Trade-Streams
- Binance Futures partial book depth: https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/Partial-Book-Depth-Streams
- Binance COIN-M market streams: https://developers.binance.com/docs/derivatives/coin-margined-futures/websocket-market-streams