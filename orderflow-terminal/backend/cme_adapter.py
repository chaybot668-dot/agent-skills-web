"""Optional Databento CME trades/MBP-1/MBO bridge. No network by default.
Run --status for configuration. Live requires explicit flag + environment opt-in + licensed account.
Output is provider-native normalized NDJSON with integer nanosecond timestamps; no synthetic feed.
"""
import argparse, json, os, re, sys
from decimal import Decimal

def normalize(record, schema):
    header = getattr(record, "hd", record)
    if not hasattr(header, "instrument_id") or not hasattr(header, "ts_event") or not hasattr(record, "price") or not hasattr(record, "size"):
        return None
    def enum_text(value):
        value = getattr(value, "value", value)
        return value.decode('ascii', errors='replace') if isinstance(value, bytes) else str(value)
    raw = int(record.price)
    # DBN fixed-price representation; sentinel indicates undefined price.
    price = None if raw == 9223372036854775807 else str(Decimal(raw) / Decimal(10**9))
    item = {"provider":"databento","dataset":"GLBX.MDP3","schema":schema,
            "instrument_id":int(header.instrument_id),"ts_event_ns":str(header.ts_event),
            "ts_recv_ns":str(record.ts_recv) if hasattr(record,"ts_recv") else None,
            "price":price,"size":int(record.size),"side":enum_text(getattr(record,"side","")),
            "action":enum_text(getattr(record,"action","")),
            "sequence":int(record.sequence) if hasattr(record,"sequence") else None,
            "order_id":str(record.order_id) if hasattr(record,"order_id") else None,
            "flags":int(record.flags) if hasattr(record,"flags") else None}
    if hasattr(record,"levels"):
        item["levels"]=[{"bid_px_raw":str(level.bid_px),"ask_px_raw":str(level.ask_px),
                         "bid_size":int(level.bid_sz),"ask_size":int(level.ask_sz)}
                        for level in record.levels]
    return item

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--status",action="store_true")
    parser.add_argument("--enable-live",action="store_true")
    parser.add_argument("--symbol",action="append",default=[])
    parser.add_argument("--schema",choices=["trades","mbp-1","mbo"],default="trades")
    args=parser.parse_args()
    if args.status or not args.enable_live:
        print(json.dumps({"provider":"databento","dataset":"GLBX.MDP3","status":"NOT_CONNECTED","credential_configured":bool(os.getenv("DATABENTO_API_KEY")),"live":False}))
        return 0
    if os.getenv("FLOW_CME_ALLOW_LIVE")!="1" or not os.getenv("DATABENTO_API_KEY"):
        parser.error("Live disabled: requires explicitly approved FLOW_CME_ALLOW_LIVE=1 and licensed credentials")
    if not args.symbol or any(not re.fullmatch(r"[A-Z0-9]{1,12}[FGHJKMNQUVXZ][0-9]{1,2}",s) for s in args.symbol):
        parser.error("Specify exact dated raw contract(s), not continuous symbols")
    import databento as db
    client=db.Live(key=os.environ["DATABENTO_API_KEY"])
    kwargs=dict(dataset="GLBX.MDP3",schema=args.schema,stype_in="raw_symbol",symbols=args.symbol)
    if args.schema=="mbo":
        kwargs["snapshot"]=True
    client.subscribe(**kwargs)
    try:
        for record in client:
            item=normalize(record,args.schema)
            if item is not None:
                print(json.dumps(item,separators=(",",":")),flush=True)
            else:
                print(json.dumps({"provider":"databento","kind":"provider_control","record_type":type(record).__name__,"detail":str(record)[:500]}),flush=True)
    finally:
        client.stop()
    return 0

if __name__=="__main__":
    sys.exit(main())
