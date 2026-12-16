# FLOW Terminal V6.0 — Development status

## Release decision
Development preview, NOT production and NOT a replacement for stable V5. Branch flow-terminal-v6 derived from V5 commit 9b01cfdd9e88d9d0c44d239a083c250ba6857976. No main or flow-terminal-demo changes. No paid subscription, cloud deployment, keys, or order execution. Implementation followed roles sequentially; no independent sub-agent tools were invoked.

## Completed source changes
- data-core.js: bounded sequence-validated MBP book for UM/CM/Spot. Buffer diff events, bridge REST snapshot, absolute quantities, zero removal, duplicate/foreign-market rejection, capacity/crossed book/snapshot-boundary checks. Shared futures REST cooldown, exponential reconnect, exchange/receive timestamp.
- app.js: sequence synchronization replaces partial book subscription; frontend still displays 20 levels per side. Dynamic exchangeInfo registry, ETF/TradFi filters, metadata and reference aliases. Gap state and stale markers.
- chart.js: 109 timeframe presets, 100ms to 12M, OHLC candle/hollow/bar/line/area render modes, no fake historical micro bars. Fix retained flow double-add and same-bucket late trade. Gap markers.
- studio.js: preserved V5 drawings/settings, object management and CVD gap breaks. Quant features remain based on retained observed trades.
- v6-workspace.js / v6.css / v6-analytics.js: ONYX focus layout, CME reference directory, Object Tree, data health, known depth count, shared-price size changes, observed coverage and timestamp difference.
- backend/server.cjs: optional read-only localhost SQLite recorder, raw snapshots/diffs and normalized trades, health/events APIs, cap on storage, no auto-record unless opt-in. No production server deployed. backend/cme_adapter.py: optional Databento SDK bridge, disabled without explicit credentials and opt-in. Not wired to chart or enabled.

## Data provider matrix
| Source | Current support | Limitation |
|---|---|---|
| Binance USD-M/COIN-M | Public REST candles/catalog, aggregate trades, local MBP depth, mark/funding/OI and sampled liquidation | Live connection not independently verified in this release; finite snapshot; no true MBO |
| Binance Spot | Public candles, aggregate trades, MBP | No funding or liquidation |
| Binance TradFi references | Any active instruments returned by exchangeInfo; categories and quick-pick aliases | QQQ/SPY reference ETF perpetuals are not CME NQ/ES |
| CME via Databento | Reference root directory; optional adapter source for trades, MBP-1, MBO | NOT CONFIGURED; subscription/license and exact contracts required; SDK/live not verified; no CME chart feed or MBO reconstruction |

## Data dictionary and formulas
- Instrument identity: provider + market + symbol; CME must use a specific dated contract and provider instrument ID. No continuous-contract flow merging.
- p: price; q: native base quantity for UM/Spot or contracts for CM; n: p*q quote value for UM/Spot, contracts*contractSize USD for CM. Inverse ticker quote volume is withheld rather than mislabeled.
- time/exchangeTime: exchange trade time in milliseconds; receiveTime: local receipt in milliseconds. CME adapter retains nanoseconds as strings.
- U/u/pu: first/final/previous final futures depth sequence; Spot uses U/u and bridge to snapshot+1.
- Delta=aggressive buy minus aggressive sell; CVD is observed cumulative signed quantity (UTC session in Studio), incomplete after gaps. Footprint and profile are retained executed aggregate quantities, not complete historical tick data.
- Volume Profile POC=max retained per-price volume; VA expands around POC to configured 70% observed volume. Imbalance compares adjacent grouped prices at configured ratio. Absorption/sweep are candidates, not hidden-order proof.
- Size change: sum current-minus-prior native size only at prices visible in both snapshots; does not identify add/cancel/execution. Latency-like value includes clock offset, not pure network RTT.
- Supply/Demand: confirmed closed-bar price structure and observed zone delta separately; invalidated zones do not resurrect. Rule score is not probability. Liquidations: sampled public force-order snapshots; cumulative filled quantities may overlap, and sums are not market-wide audited totals. No verified risk map.

## Test report
Run from orderflow-terminal: node tests/regression.cjs
Executed exact branch source in isolated JavaScript runtime with deterministic fixtures and mocked DOM/WebSocket: 44/44 checks passed, including syntax parsing of 8 JS modules. Earlier six backend pure configuration/asset allowlist checks passed; real Node SQLite network/HTTP runtime was not executed here. Python SDK adapter was not invoked. Browser and real exchange connectivity were not tested here; screenshots, production throughput/FPS, CPU/RAM, latency distribution, and soak benchmarks are NOT measured.
- PASS: no published book before bridge
- PASS: buffered futures bridge
- PASS: absolute depth quantity
- PASS: delete zero level
- PASS: duplicate update discarded
- PASS: wrong futures type discarded
- PASS: sequence discontinuity clears book
- PASS: spot snapshot overlap excluded
- PASS: spot next sequence accepted
- PASS: spot gap detected
- PASS: crossed market rejected
- PASS: snapshot boundary exhaustion
- PASS: wrong market trade rejected
- PASS: invalid maker flag rejected
- PASS: observed delta conserved
- PASS: Nasdaq ETF classified separately
- PASS: CME Nasdaq root exists
- PASS: liquidity delta only shared levels
- PASS: retained coverage ratio
- PASS: incomplete never classified live
- PASS: stale trade prevents live
- PASS: offline state distinct from syncing
- PASS: UM and CM rate gates shared
- PASS: spot gate separate
- PASS: 8 JavaScript modules parse
- PASS: app opens diff-depth and trade sockets
- PASS: app dispatches synchronized book only
- PASS: no live on depth alone
- PASS: live after book plus trade
- PASS: app discards duplicate and foreign-market trade
- PASS: app gap invalidates live connection
- PASS: old socket generation cannot leak trades
- PASS: all timeframe presets include 59m,23h,11M
- PASS: chart display mode validation
- PASS: late trade in same 100ms candle corrects open and close
- PASS: new instrument clears previous chart and footprint
- PASS: footprint buffer rebuild does not double count final trade
- PASS: whole observed candle totals remain correct
- PASS: tick bin volume conservation
- PASS: observed profile POC and value area
- PASS: absorption rejects incomplete coverage
- PASS: zone uses confirmed price structure
- PASS: invalidated demand does not reappear
- PASS: frontend scripts referenced

## Remaining and release gates
- Actual live Binance subscription/REST cross-check, full browser desktop/mobile regression and visual review, multi-hour stress and memory tests.
- Historical REST backfill, complete gap reconciliation, server API -> chart integration and replay controls; persistent per-instrument analytics. Local recorder exists but frontend still directly consumes public endpoints.
- CME licensing/provider setup, real contract definitions and sessions/DST/rollover, L2/MBO reconstruction and provider-authenticated delivery. No fabricated CME prices.
- Advanced drawing tools (Fibonacci, channels, magnet, position tool), multi-chart layouts, Heikin Ashi, additional scanners and historical/anchored indicators, calibrated multi-factor zones, richer derivatives analytics. Existing features are not claimed complete.
- No true L3 for public Binance; no audited liquidation-risk map; no trading order submission.
- User cost: no new service purchase. Local node collector can be run without subscription; storage/CPU use local resources. Paid feeds and VPS require separate approval.
- Rollback: use stable flow-terminal-demo (V5), or preview the V5 immutable commit. Never merge branch into main automatically.

## References
https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams/How-to-manage-a-local-order-book-correctly
https://developers.binance.com/docs/derivatives/coin-margined-futures/websocket-market-streams/How-to-manage-a-local-order-book-correctly
https://developers.binance.com/en/docs/products/derivatives-trading-coin-futures/Important-CM-UM-Integration-Notice
https://databento.com/docs/datasets/glbx-mdp3
