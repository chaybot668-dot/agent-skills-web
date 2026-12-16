# FLOW V6 local collector (development)
Requires Node.js >=22.13 (node:sqlite and native WebSocket). No new paid services. From orderflow-terminal:
- Preview read-only local site without collecting: node backend/server.cjs
- PowerShell: $env:FLOW_RECORD="1"; $env:FLOW_SYMBOL="BTCUSDT"; node backend/server.cjs
- Bash: FLOW_RECORD=1 FLOW_SYMBOL=BTCUSDT node backend/server.cjs
- Set FLOW_MARKET=um, cm or spot; FLOW_PORT=8765; FLOW_MAX_MB=512; FLOW_DB to a local path if needed.
- Open http://127.0.0.1:8765/. Only local binding; no CORS, no order endpoints. The current chart still consumes public Binance browser streams; recorder is independent and not yet used for historical chart reconstruction.
- GET /api/health, /api/providers, /api/events?after=0&limit=1000. Cursor is SQLite seq, exchange time separate from local receipt. Raw snapshot/diff plus trade, gap and sampled liquidation/mark events. No public exposure. Replay UI and historic backfill not implemented. Storage stops on limit; archive manually.
- Do not commit .sqlite, -wal, -shm or credentials. Stop with Ctrl+C. Keep collector running locally to retain data; no cloud automatically deployed.
- CME: python backend/cme_adapter.py --status makes no network calls. The optional bridge requires installing the provider SDK yourself and explicit opt-in plus licensed credentials. No service was subscribed or invoked here. Exact contract symbols only; no continuous order-flow merging. MBO messages are not yet reconstructed or consumed by the chart. Validate the SDK contract/version and licensing before enabling. CME status is NOT CONFIGURED until a real feed is validated.
- No guaranteed data completeness or audited financial use. Binance public depth is snapshot-limited, aggregate trades are not individual matches, liquidation snapshots are sampled.
