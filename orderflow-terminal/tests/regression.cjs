'use strict';
const fs=require('node:fs'),path=require('node:path');
const files=["data-core.js","v6-analytics.js","app.js","chart.js","studio.js","intelligence.js","v6-workspace.js","index.html","backend/server.cjs","backend/cme_adapter.py"];
const sources=Object.fromEntries(files.map(p=>[p,fs.readFileSync(path.join(__dirname,'..',p),'utf8')]));

async function regression(sources){
 const results=[];function check(name,pass){if(!pass)throw Error('FAIL '+name);results.push(name);}
 const load=(source)=>new Function('module','document','window',source+';return module.exports')({exports:{}},undefined,undefined);
 const core=load(sources['data-core.js']),an=load(sources['v6-analytics.js']);
 const snap={lastUpdateId:100,bids:[['99','3'],['98','1']],asks:[['101','2'],['102','1']]};
 let book=new core.Book('um','BTCUSDT');
 check('no published book before bridge',book.top().bids.length===0);
 book.push({s:'BTCUSDT',st:1,U:98,u:100,pu:97,b:[['99','5']],a:[]});
 check('buffered futures bridge',book.snapshot(snap).status==='live');
 check('absolute depth quantity',book.top().bids[0].q===5);
 check('delete zero level',book.push({U:101,u:103,pu:100,b:[['99','0']],a:[['101','4']]}).status==='live'&&book.top().bids[0].p===98);
 check('duplicate update discarded',book.push({U:101,u:103,pu:100,b:[],a:[]}).status==='ignored');
 check('wrong futures type discarded',book.push({s:'BTCUSDT',st:2,U:104,u:104,pu:103,b:[],a:[]}).status==='ignored');
 check('sequence discontinuity clears book',book.push({U:110,u:111,pu:109,b:[],a:[]}).status==='gap'&&book.top().bids.length===0);
 book=new core.Book('spot','BTCUSDT');book.snapshot(snap);
 check('spot snapshot overlap excluded',book.push({U:98,u:100,b:[],a:[]}).status==='ignored');
 check('spot next sequence accepted',book.push({U:101,u:102,b:[],a:[]}).status==='live');
 check('spot gap detected',book.push({U:104,u:105,b:[],a:[]}).status==='gap');
 book=new core.Book('um','BTCUSDT');book.snapshot(snap);check('crossed market rejected',book.push({U:100,u:100,pu:99,b:[['103','1']],a:[]}).status==='gap');
 const bids=Array.from({length:1000},(_,j)=>[2000-j,1]),asks=Array.from({length:1000},(_,j)=>[2001+j,1]);book=new core.Book('um','BTCUSDT');book.snapshot({lastUpdateId:100,bids,asks});book.push({U:100,u:100,pu:99,b:[],a:[]});check('snapshot boundary exhaustion',book.push({U:101,u:101,pu:100,b:bids.slice(0,990).map(x=>[x[0],0]),a:[]}).status==='gap');
 check('wrong market trade rejected',core.normalizeTrade('um','BTCUSDT',{e:'aggTrade',s:'BTCUSDT',st:2,p:'100',q:'1',T:100,a:1,m:false})===null);
 check('invalid maker flag rejected',core.normalizeTrade('um','BTCUSDT',{e:'aggTrade',p:'100',q:'1',T:100,a:1})===null);
 check('observed delta conserved',core.stats([{q:4,sell:false},{q:1,sell:true}]).delta===3);
 check('Nasdaq ETF classified separately',core.instrument({baseAsset:'QQQ'}).category==='index');
 check('CME Nasdaq root exists',core.roots.NQ==='Nasdaq-100');
 const diff=an.sideChanges([{p:99,q:3},{p:98,q:2}],[{p:99,q:4},{p:97,q:99}]);
 check('liquidity delta only shared levels',diff.added===1&&diff.removed===0&&diff.comparable===1);
 check('retained coverage ratio',an.coverage([{buy:2,sell:3}],10).ratio===.5);
 check('incomplete never classified live',an.classify({now:100,depthTime:99,tradeTime:99,gap:true})==='INCOMPLETE');
 check('stale trade prevents live',an.classify({now:100,depthTime:99,tradeTime:0,gap:false})==='STALE');
 check('offline state distinct from syncing',an.classify({now:100,depthTime:0,tradeTime:0,gap:true,connection:'offline'})==='OFFLINE');
 core.observeRest('https://fapi.binance.com/fapi/v1/depth',{status:429,headers:{get:()=>'90'}},1000);
 check('UM and CM rate gates shared',(()=>{try{core.restGuard('https://dapi.binance.com/dapi/v1/depth',2000);return false}catch(e){return e.retryAfter===89}})());
 check('spot gate separate',(()=>{try{core.restGuard('https://data-api.binance.vision/api/v3/depth',2000);return true}catch{return false}})());
 const syntaxPaths=['data-core.js','v6-analytics.js','app.js','chart.js','studio.js','intelligence.js','v6-workspace.js','backend/server.cjs'];
 for(const p of syntaxPaths)new Function(sources[p].replace(/^#!.*\n/,''));
 check('8 JavaScript modules parse',true);
 class Ev{constructor(type,opts={}){this.type=type;this.detail=opts.detail}}
 const makeNode=(tag='div')=>({tag,textContent:'',innerHTML:'',value:'',style:{setProperty(){}},dataset:{},options:[],children:[],classList:{toggle(){},add(){},remove(){},contains(){return false}},hidden:false,clientHeight:100,scrollHeight:100,scrollTop:0,addEventListener(){},setAttribute(){},focus(){},querySelector(){return null},querySelectorAll(){return []},append(x){this.children.push(x);if(x.tag==='option')this.options.push(x);else if(x.options?.length)this.options.push(...x.options)},getContext(){return {}},getBoundingClientRect(){return {width:900,height:550,left:0,top:0}}});
 function env(){const nodes=new Map(),listeners=new Map(),events=[],timers=[];const document={documentElement:makeNode(),body:makeNode(),hidden:false,getElementById(id){if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id)},querySelectorAll(){return []},querySelector(){return null},createElement:makeNode,addEventListener(){}};const window={FLOW_DATA:core,addEventListener(k,f){if(!listeners.has(k))listeners.set(k,[]);listeners.get(k).push(f)},dispatchEvent(e){events.push(e);for(const f of listeners.get(e.type)||[])f(e)}};const storage={getItem(){return null},setItem(){}};return {document,window,nodes,events,timers,storage};}
 const common=['document','window','localStorage','setInterval','setTimeout','clearTimeout','Event','CustomEvent','AbortController','fetch','requestAnimationFrame','WebSocket','getComputedStyle'];
 class AC{constructor(){this.signal={}}abort(){}}
 function run(p,e,fetch,WS){return new Function(...common,sources[p])(e.document,e.window,e.storage,()=>0,(fn,ms)=>{e.timers.push({fn,ms});return e.timers.length},()=>{},Ev,Ev,AC,fetch,()=>{},WS,()=>({getPropertyValue:()=>''}));}
 const e=env(),sockets=[];
 class WS{static OPEN=1;constructor(url){this.url=url;this.readyState=1;sockets.push(this)}close(){this.readyState=3}}
 const info={symbols:[{symbol:'BTCUSDT',baseAsset:'BTC',quoteAsset:'USDT',contractType:'PERPETUAL',status:'TRADING',filters:[{filterType:'PRICE_FILTER',tickSize:'0.1'}]},{symbol:'QQQUSDT',baseAsset:'QQQ',quoteAsset:'USDT',status:'TRADING',contractType:'PERPETUAL',filters:[]}]};
 const response=x=>({ok:true,status:200,headers:{get:()=>null},json:async()=>x});
 const fetch=async url=>response(url.includes('exchangeInfo')?info:url.includes('depth?')?snap:url.includes('openInterest')?{openInterest:'12'}:[]);
 run('app.js',e,fetch,WS);for(let j=0;j<15;j++)await Promise.resolve();
 const depth=sockets.find(x=>x.url.includes('@depth@100ms')),market=sockets.find(x=>x.url.includes('@aggTrade'));check('app opens diff-depth and trade sockets',!!depth&&!!market);
 const emit=(sock,data)=>sock.onmessage({data:JSON.stringify({data})});
 const pending=depth.onopen();
 emit(depth,{s:'BTCUSDT',st:1,U:98,u:100,pu:97,b:[['99','5']],a:[],E:1000});
 await pending;check('app dispatches synchronized book only',e.events.filter(x=>x.type==='flow:depth').length===1&&e.events.find(x=>x.type==='flow:depth').detail.sequence===100);
 check('no live on depth alone',e.nodes.get('connection-pill').className.includes('connecting'));
 const trade={e:'aggTrade',s:'BTCUSDT',st:1,p:'100',q:'2',T:1001,a:20,m:false};emit(market,trade);check('live after book plus trade',e.nodes.get('connection-pill').className.includes('live'));
 emit(market,trade);emit(market,{...trade,a:21,st:2});check('app discards duplicate and foreign-market trade',e.events.filter(x=>x.type==='flow:trade').length===1);
 const stale=market.onmessage;emit(depth,{s:'BTCUSDT',st:1,U:105,u:106,pu:104,b:[],a:[]});check('app gap invalidates live connection',e.nodes.get('connection-pill').className.includes('offline')&&e.events.some(x=>x.type==='flow:gap'));
 stale({data:JSON.stringify({data:{...trade,a:22}})});check('old socket generation cannot leak trades',e.events.filter(x=>x.type==='flow:trade').length===1);
 const q=env();run('chart.js',q,async()=>response([]),WS);const C=q.window.__FLOW_CHART_TEST__;check('all timeframe presets include 59m,23h,11M',C.timeframes.includes('59m')&&C.timeframes.includes('23h')&&C.timeframes.includes('11M')&&C.timeframes.length===109);
 check('chart display mode validation',C.setChartType('area')&&C.getConfig().chartType==='area'&&!C.setChartType('invalid'));
 C.changeTF('100ms');const T=1800000000000;const ct=(time,p,q,sell)=>({mode:'um',symbol:'BTCUSDT',time,p,q,sell});
 C.onTrade(ct(T+20,102,3,true));C.onTrade(ct(T+10,100,2,false));let bars=C.getSnapshot().candles;
 check('late trade in same 100ms candle corrects open and close',bars.length===1&&bars[0].o===100&&bars[0].c===102&&bars[0].buy===2&&bars[0].sell===3);
 C.changeSymbol({mode:'um',symbol:'XAUUSDT'});check('new instrument clears previous chart and footprint',C.getSnapshot().retainedTradeCount===0&&C.getSnapshot().retainedFlowVolume===0);
 for(let j=0;j<12001;j++)C.onTrade({mode:'um',symbol:'XAUUSDT',time:T+20,p:100,q:1,sell:j%2===0,id:j});
 const retained=C.getSnapshot();check('footprint buffer rebuild does not double count final trade',retained.retainedTradeCount===10001&&retained.retainedFlowVolume===10001);
 check('whole observed candle totals remain correct',retained.candles[0].v===12001);
 const sw={};new Function('window','document',sources['studio.js'])(sw,{getElementById(){return null}});
 const S=sw.FLOWStudioCore;const levels=S.priceBins([{p:100,buy:3,sell:1},{p:100.1,buy:2,sell:4}],.1,2);
 check('tick bin volume conservation',levels.reduce((n,x)=>n+x.buy+x.sell,0)===10);
 const profile=S.profile([{p:99,buy:2,sell:1},{p:100,buy:6,sell:4},{p:101,buy:2,sell:1}]);
 check('observed profile POC and value area',profile.poc===100&&profile.coverage>=.7&&profile.total===16);
 check('absorption rejects incomplete coverage',S.absorption({h:101,l:99,c:100.8},[{p:99,buy:0,sell:5},{p:100,buy:1,sell:5},{p:101,buy:1,sell:0}],true,false,1)===null);
 const z=env();run('intelligence.js',z,async()=>response([]),WS);const I=z.window.FLOW_INTEL;const hist=Array.from({length:40},(_,j)=>({t:T-40*60000+j*60000,o:100,h:102,l:98,c:101,v:10}));hist[25]={...hist[25],o:99,h:101,l:90,c:99,v:30};hist[26]={...hist[26],o:99,h:104,l:98,c:103};hist[27]={...hist[27],o:103,h:106,l:99,c:104};I.clear('um','BTCUSDT');I.analyseHistory(hist);const zone=I.getSnapshot().structure.find(x=>x.type==='demand');
 check('zone uses confirmed price structure',!!zone&&zone.t>=hist[31].t);I.onTrade({mode:'um',symbol:'BTCUSDT',p:zone.lo-1,q:1,sell:true,time:T});I.onTrade({mode:'um',symbol:'BTCUSDT',p:100,q:1,sell:false,time:T+1});I.analyseHistory(hist);
 check('invalidated demand does not reappear',!I.getSnapshot().structure.some(x=>x.type==='demand'&&x.t===zone.t));
 check('frontend scripts referenced', ['data-core.js','v6-workspace.js','v6-analytics.js','studio.js','v6.css'].every(x=>sources['index.html'].includes(x)));
 return results;
}

regression(sources).then(r=>{for(const x of r)console.log('PASS',x);console.log(r.length+' checks passed')}).catch(e=>{console.error(e);process.exitCode=1});
