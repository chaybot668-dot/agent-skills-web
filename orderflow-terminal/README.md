# FLOW Terminal v6.0 — ONYX Data Foundation (development preview)

A Vietnamese / English, personal, read-only Binance Futures market research workspace. TradingView-inspired **original** UI built on native HTML/CSS/Canvas. No exchange credentials required; no order placement. Native browser application with standalone offline-bundled code. Requires live Internet access to Binance public REST/WebSocket endpoints.

## What works

- Futures instrument explorer from exchangeInfo for USDⓈ-M and COIN-M; Spot as optional mode. Search BTC, ETH, XAUUSDT, XAGUSDT, newly listed and favorites. Markets not found in the live exchange catalog are not manufactured.
- Historical exchange OHLCV candles for frames >= 1m; live session aggregated aggTrade bars for 100 ms up to 30s and other micro intervals. Some frames are aggregated from genuine Binance natively supported periods. No historical 100 ms candles are claimed.
- Chart with crosshair, pan, zoom, full-screen, custom timeframe, Vietnamese / English, dark / light theme, custom colors and browser-local preferences.
- Real aggregated-trade buy/sell volume, Delta, locally tracked session CVD, price-level footprint **only for observed session aggTrades**, public partial depth top 20 bid/ask heatmap, DOM and tape.
- **Potential demand/supply zones** based on confirmed fractal price pivots + subsequent price displacement >= 1.15× median true range. Original algorithm includes a no-lookahead confirmation window; historical invalidations drop zones. Score 30–89 is a fixed RULE SCORE, not a win probability. A price-structure zone does NOT demonstrate institutional orders or trapped positions.
- **L2 bid/ask walls** from unusual size (>2.7× side median) among 20 public levels, displayed while recent; may cancel immediately. Does not claim hidden liquidity.
- **Real observed forced-order public snapshots** (limited by Binance public stream sampling) plotted as dots on chart. Clusters are only formed when >=2 OBSERVED events are close in price. Does NOT claim complete liquidation data.
- Separate **hypothetical leverage scenario** 10× / 25× / 50× based on ±(1 / leverage)×current price. Off by default. Ignores maintenance margin, fees, actual entry and margin position; NOT real liquidation levels or CoinGlass-style verified map.
- Funding / Open Interest snapshot / Mark Price; native DOM and tape available under expandable analysis section. No simulation fallback in production.

## Deployment

Open `standalone.html` in browser or host the folder over HTTP (e.g. `python3 -m http.server 8080` then `http://localhost:8080`). For GitHub Pages, publish the `index.html` and assets under an accessible public path on a selected branch. GitHub repository is in `chaybot668-dot/agent-skills-web`, branch `flow-terminal-demo`, subfolder `orderflow-terminal/`.

## Market data provenance / boundaries

- Binance Futures feed endpoint layout **split** for USDⓈ-M market streams vs public depth. App uses the appropriate documented stream URLs. Some regions block futures endpoints/CORS: offline state is explicit; no fabricated price is used.
- Top-20 L2 partial book snapshots are NOT full order-by-order L3, and are not a full reconstructed order book. Current snapshots and sampled local heatmap expire when the tab closes.
- `aggTrade` aggregates executions; one message is not one individual match. Delta and footprint are inferred aggressor side from maker field, not a hidden-order detector. Partial OHLCV history cannot yield per-price historical footprint.
- Forced-liquidation WebSocket emits only the latest snapshot within each window per symbol (not all liquidations). There is NO verified distribution of all traders' liquidation prices in this public API.
- A price structure-based supply/demand zone is only a screening heuristic, not a trading instruction. Past pivot detection does not assure future response. Leverage scenario is illustrative, not an actual liquidation price formula.
- All front-end calculation is local, only while the page is open. Persistent multi-day historical footprint/heatmaps/replay and low latency monitoring would require an always-on data collector, storage and data quality process. There is no backend in this demo.
- Do not treat browser output as a source for audited execution or financial decisions without independent validation. **Research, not order execution.**

## Files
- `index.html` — responsive workspace markup
- `styles.css` — v3 compatibility/base tokens
- `v4.css` — chart-first UI/UX and responsive design system
- `app.js` — exchange streams and classic order-flow panels
- `chart.js` — custom native Canvas chart engine
- `intelligence.js` — evidence-backed zone and liquidation visualization engine
- `standalone.html` — all app code and styles in one HTML file
- `test_v4.py` — browser tests with isolated fixtures, not deployed as live data

## References

- Binance USDⓈ-M WebSocket market / public feed split: https://developers.binance.me/en/docs/products/derivatives-trading-usds-futures/websocket-market-streams/Important-WebSocket-Change-Notice
- Binance Futures public market REST: https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api
- Binance aggregate trade and force order WebSocket: https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams
- TradingView reference project, not used directly: https://github.com/tradingview/lightweight-charts

## v4.1 reliability and chart improvements
- Separate tape and depth freshness, deduplicate aggregate IDs, detect potential discontinuities, reset wall persistence on gap. No detected gap is not proof of completeness.
- Preserve chart viewport during history refresh; keep known candles on refresh failure with explicit error. Custom frames >= 1 minute must align to whole minutes; Spot uses its own REST limit.
- Footprint left = aggressive sell, right = aggressive buy; highlighted POC is maximum observed volume in retained session levels, same-price 3:1 imbalance is descriptive only. Historical candle totals are not a price-level footprint.
- Supply/demand uses closed candle structure, anchored after confirmation, repeated tests lower score. Live price beyond a boundary removes the current displayed zone; OHLCV recomputation uses confirmed close history. Retained zone trades provide separate observed delta, not probability. Walls must persist across 3 snapshots and >=700ms. Public liquidation events use executed cumulative quantity.
- Known limitations: session-only, approximate micro bars from aggTrades, no durable backend or verified complete feed. Browser rendering and live exchange connectivity must still be tested on target device.

- Additional safeguards: restored valid custom timeframe preferences; late micro trades rebuild in exchange-time order; liquidation dots and observed clusters are anchored to their actual time bucket (never projected onto an earlier visible candle); repeated liquidation snapshots are deduplicated; a live-invalidated zone stays invalid for that session and timeframe.


## v5 ONYX workspace
- Original high-contrast chart design inspired by TradingView Supercharts. No licensed TradingView SDK, assets or code.
- Left chart drawing toolbar: trend line, horizontal line, horizontal ray, vertical line, price rectangle. Draw by drag or two points; click to select; drag anchors or body; double-click or gear to edit color/fill/opacity/width/style/label/UTC/price, extend, lock, duplicate, delete. Undo/redo keyboard support. Drawings are stored per market/symbol on this browser.
- Chart gear: independent candle body, wick and border colors; canvas/grid/text; Onyx and light presets. Flow settings: tick grouping from exchange metadata, diagonal ratio, consecutive imbalance, heat color/opacity, supply/demand colors and zone opacity, observed liquidation threshold, visible observed volume profile and UTC CVD overlay.
- Footprint is observed AggTrade quantity, left aggressive sell / right aggressive buy; diagonal compares adjacent exchange tick-grouped rows (no invented missing levels). Stacked imbalance requires consecutive qualifying groups. No price-level footprint reconstructed from OHLC. POC and 70% value area use retained observed trades in visible bars only.
- Optional swing sweep marks a wick beyond a previous ten-bar extreme followed by close back inside; it is price action, not proof of actual order liquidation.
- Absorption candidate is a heuristic from a closed bar with observed trade coverage, strong opposite-side delta, volume and price rejection; not proof of passive replenishment. CVD starts at first observed execution in the UTC day and resets on day rollover; gap warning means incomplete. Heatmap uses max observed L2 size per time/pixel bin, not accumulated snapshot opacity.
- Liquidation filter and totals use observed public force-order events, not market-wide liquidation positions or predictions. Research only. Current REST candle volume may lag between polls. No durable history or L3.


## v6.0 development preview
- V5 branch remains untouched. This branch integrates a sequence-validated local public MBP book: socket buffer, REST 1,000-level snapshot, futures U/u/pu bridge, Spot U/u bridge, zero deletion, duplicate and invalid/crossed book rejection, bounded buffer and capacity, resync with capped exponential backoff. Only 20 levels per side are rendered; finite snapshot + diffs is not all exchange liquidity. On failure the displayed book is cleared; gaps remain visible on chart. Exchange and receive times are separate when supplied.
- UM/CM st filtering, instrument metadata from exchangeInfo, reference ETF/TradFi filters and QQQ/SPY quick picks only if present in the actual catalog. CME root directory is explicitly NOT ENTITLED, not a live instrument feed. No fabricated price.
- ONYX Focus layout preserves drawing and settings keys. Existing session-only analytics are retained; no durable browser data, L3, full replay, or multi-market CME analytics claimed.
- COIN-M quote volume is not displayed as USD because feed quantities have different units. Trade notional uses contract multiplier for inverse contracts.
- Official depth sync: https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/How-to-manage-a-local-order-book-correctly
- Official integration: https://developers.binance.com/en/docs/products/derivatives-trading-coin-futures/Important-CM-UM-Integration-Notice
- Provider reference: https://databento.com/docs/datasets/glbx-mdp3

### V6.0 additional data safeguards
- Fix a retained Footprint double-add after buffer rebuild and late trades within micro-candles. Data health strip shows known L2 levels, quantity changes at shared top-20 prices (cause unknown), timestamp difference (includes clock skew), and retained aggregate count. CVD path breaks around recorded gaps; zone evidence indicates observed/incomplete. These are not proof of institutional orders.
- Local SQLite collector and disabled-by-default Databento bridge in backend/. See backend/README.md. No credentials or paid service registered; CME, persistent replay UI and full MBO reconstruction are not connected to the frontend. The collector is not a historical backfill service.

- Extended selectable native/aggregated chart intervals: 100 ms to 12 months including every minute 1–59, hour 1–23 and month 1–12; actual availability/history depends on source and finite REST page. Candle, hollow candle, OHLC bar, close line and close area modes. No Heikin Ashi or synthetic price used. Object Tree manages visibility, lock, properties and deletion per instrument; existing local drawing storage preserved.
- Shared UM/CM REST cooldown handles HTTP 429/418, honoring Retry-After when exposed. Finite snapshot boundaries are checked before trusting the visible 20 levels. No claim of exchange-wide book completeness.

### Reproduce checks
From orderflow-terminal run `node tests/regression.cjs`. These are deterministic, synthetic fixture tests of exact source modules, including mocked DOM/WebSocket integration, not browser end-to-end or real exchange verification. See `V6-STATUS.md` for coverage, outstanding work, and deployment limits.
