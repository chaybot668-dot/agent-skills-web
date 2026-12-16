/* FLOW Terminal v3 — candle-first OHLC chart with session-only exchange-derived order-flow overlays.
   No synthetic history, no hidden-order or Level-3 claims. All timestamps are UTC. */
(() => {
  'use strict';
  const root=document.getElementById('flow-chart-v3');if(!root)return;
  const $=id=>document.getElementById(id);
  const TF_GROUPS=[
    ['Micro · Trades / Live', [['100ms','0.1s'],['250ms','0.25s'],['500ms','0.5s'],['1s','1s'],['2s','2s'],['5s','5s'],['10s','10s'],['15s','15s'],['30s','30s']]],
    ['Minutes', [['1m','1m'],['2m','2m'],['3m','3m'],['5m','5m'],['10m','10m'],['15m','15m'],['20m','20m'],['30m','30m'],['45m','45m']]],
    ['Hours', [['1h','1H'],['2h','2H'],['3h','3H'],['4h','4H'],['6h','6H'],['8h','8H'],['12h','12H']]],
    ['Days & Weeks', [['1d','1D'],['2d','2D'],['3d','3D'],['1w','1W'],['2w','2W']]],
    ['Months', [['1M','1M'],['2M','2M'],['3M','3M'],['6M','6M'],['9M','9M'],['12M','12M']]]
  ];
  const ALL_TF=TF_GROUPS.flatMap(g=>g[1]);const TF_SET=new Set(ALL_TF.map(a=>a[0]));
  const SOURCE={um:'https://fapi.binance.com/fapi/v1/klines',cm:'https://dapi.binance.com/dapi/v1/klines',spot:'https://data-api.binance.vision/api/v3/klines'};
  const NATIVE=[['1M',30*864e5],['1w',7*864e5],['3d',3*864e5],['1d',864e5],['12h',432e5],['8h',288e5],['6h',216e5],['4h',144e5],['2h',72e5],['1h',36e5],['30m',18e5],['15m',9e5],['5m',3e5],['3m',18e4],['1m',6e4]];
  const prefKey='flow-chart-v3-preferences';let settings={tf:'1m',footprint:true,delta:true,liquidity:true,volume:true};
  try{Object.assign(settings,JSON.parse(localStorage.getItem(prefKey)||'{}'))}catch(_e){}
  if(!TF_SET.has(settings.tf))settings.tf='1m';
  let mode='um',symbol='BTCUSDT',lang='vi',theme='dark',paint={buy:'#24d6a0',sell:'#ff647b',heat:'#f6a84b',accent:'#7ba5ff',heatOpacity:1};
  let candles=[],tradeTape=[],flowMap=new Map(),bookSamples=[],latestBook=null,fetchGeneration=0,fetchController=null,lastFetchAt=0;
  let networkStatus='init',lastTradeAt=0,barPx=17,scrollBars=0,hover=null,drag=null,pointerPoints=new Map(),touchDistance=0,dirty=true,view=null,debug={seenTrades:0,seenBooks:0};
  const cv=$('tv-candle-canvas'),g=cv.getContext('2d',{alpha:false});
  const TEXT={vi:{
    historical:'Nến lịch sử Binance',micro:'Nến từ AggTrade trực tiếp · chỉ từ lúc mở trang',waiting:'Đang đợi giao dịch trực tiếp để hình thành nến',fetch:'Đang tải nến lịch sử thật từ Binance…',failed:'Không tải được nến lịch sử Binance · kiểm tra kết nối',short:'Chưa đủ nến lịch sử cho khung này',buysell:'Mua / Bán chủ động',footprint:'Footprint trong nến',delta:'Delta trong nến',liquidity:'Thanh khoản L2',volume:'Volume tại nến',live:'Luồng trực tiếp',history:'Lịch sử',session:'Trong phiên',detail:'Mức giá chi tiết chỉ từ AggTrade nhận kể từ khi mở web; dữ liệu Bid/Ask L2 cũng chỉ được ghi nhận trong phiên.',custom:'Tuỳ chỉnh',local:'Không có dữ liệu cũ ở khung dưới 1 phút; mở trang sẽ bắt đầu thu thập.',reset:'Về hiện tại',auto:'Tự khớp',fullscreen:'Toàn màn hình',indicator:'Lớp dữ liệu trực tiếp trên nến',ohlc:'GIÁ MỞ / CAO / THẤP / ĐÓNG',timeframe:'Khung thời gian',tfError:'Khung tùy chỉnh phải từ 100ms đến 12 tháng.',sourceOffline:'Lịch sử không tải được; không dựng nến giả'},
    en:{historical:'Historical candles from Binance',micro:'Live AggTrade candles · recorded since page opened',waiting:'Waiting for live executions to build candles',fetch:'Loading actual Binance historical candlesticks…',failed:'Could not load Binance historical candles · check connection',short:'Limited exchange history at this interval',buysell:'Aggressive Buy / Sell',footprint:'Footprint on candles',delta:'Delta on candles',liquidity:'L2 liquidity',volume:'Volume on candles',live:'Live stream',history:'History',session:'Session only',detail:'Price-level detail only covers AggTrades received since opening this page; L2 bid/ask snapshots are also session-only.',custom:'Custom',local:'Below one minute, history is only built from live traffic after opening.',reset:'Go to latest',auto:'Auto scale',fullscreen:'Fullscreen',indicator:'Live overlays on candles',ohlc:'OPEN / HIGH / LOW / CLOSE',timeframe:'Timeframe',tfError:'Custom timeframes must be between 100ms and 12 months.',sourceOffline:'Historical feed unavailable; never fabricating bars'}};
  const txt=k=>TEXT[lang][k]||k;
  const persist=()=>{try{localStorage.setItem(prefKey,JSON.stringify(settings))}catch(_e){}};
  const saveReset=()=>{scrollBars=0;dirty=true};
  function parseTf(s){const m=/^(\d+)(ms|s|m|h|d|w|M)$/.exec(s);if(!m)return null;const n=+m[1],unit=m[2];if(!n)return null;return {s,n,unit,millis:unit==='M'?null:n*({ms:1,s:1e3,m:6e4,h:36e5,d:864e5,w:7*864e5}[unit])};}
  function bucket(t,tf=parseTf(settings.tf)){
    if(tf.unit==='M'){const d=new Date(t),a=d.getUTCFullYear()*12+d.getUTCMonth();const count=Math.floor((a-1970*12)/tf.n)*tf.n+1970*12;return Date.UTC(Math.floor(count/12),count%12,1)}
    if(tf.unit==='w')return Math.floor((t-Date.UTC(1970,0,5))/(tf.n*7*864e5))*(tf.n*7*864e5)+Date.UTC(1970,0,5);
    return Math.floor(t/tf.millis)*tf.millis;
  }
  function sourceInterval(tf){if(tf.millis!==null && tf.millis<60000)return null;
    if(tf.unit==='M')return '1M';
    if(tf.unit==='w')return '1w';
    // Prefer larger native requests that align cleanly with the selected frame.
    const ms=tf.millis;for(const [s,period] of NATIVE){if(s==='1M'||s==='1w')continue;if(ms>=period&&ms%period===0)return s;}return '1m';
  }
  function compact(n){if(!Number.isFinite(n))return '—';if(Math.abs(n)>=1e9)return(n/1e9).toFixed(1)+'B';if(Math.abs(n)>=1e6)return(n/1e6).toFixed(1)+'M';if(Math.abs(n)>=1e3)return(n/1e3).toFixed(1)+'K';return n.toLocaleString('en-US',{maximumFractionDigits:2})}
  function priceFmt(n){if(!Number.isFinite(n))return '—';return n.toLocaleString('en-US',{minimumFractionDigits:n>=100?2:n>=1?2:4,maximumFractionDigits:n>=1e3?2:n>=1?5:8})}
  function formatDate(ms,short=false){const d=new Date(ms),period=parseTf(settings.tf);if(settings.tf.endsWith('M')||settings.tf.endsWith('w')||settings.tf.endsWith('d'))return d.toLocaleDateString(lang==='vi'?'vi-VN':'en-GB',{timeZone:'UTC',day:short?undefined:'2-digit',month:'short',year:'2-digit'});
    if(period.millis!==null&&period.millis<1000){const z=n=>String(n).padStart(2,'0');return (short?'':z(d.getUTCDate())+'/'+z(d.getUTCMonth()+1)+' ')+z(d.getUTCHours())+':'+z(d.getUTCMinutes())+':'+z(d.getUTCSeconds())+'.'+String(d.getUTCMilliseconds()).padStart(3,'0')}
    return d.toLocaleString(lang==='vi'?'vi-VN':'en-GB',{timeZone:'UTC',month:short?undefined:'2-digit',day:short?undefined:'2-digit',hour:'2-digit',minute:'2-digit',second:period.millis<60000?'2-digit':undefined,hour12:false});}
  function changeTF(tf){if(!TF_SET.has(tf))return;settings.tf=tf;persist();window.dispatchEvent(new CustomEvent('flow:tf',{detail:{tf}}));$('chart-timeframes').value=tf;document.querySelectorAll('[data-chart-tf]').forEach(b=>b.classList.toggle('active',b.dataset.chartTf===tf));barPx=(parseTf(tf).millis??3e9)<60000?28:17;saveReset();rebuildFlow();refreshCandles();updateSubtitle();}
  function updateSubtitle(){const tf=parseTf(settings.tf),micro=tf.millis!==null&&tf.millis<60000;$('tv-candle-source').textContent=txt(micro?'micro':'historical');$('tv-candle-tf').textContent=settings.tf.toUpperCase();$('tv-candle-note').textContent=txt(micro?'local':'detail');$('tv-candle-title').textContent=`${symbol} · ${mode==='um'?'USDⓈ-M FUTURES':mode==='cm'?'COIN-M FUTURES':'SPOT'}`;$('chart-timeframe-label').textContent=txt('timeframe');document.querySelectorAll('[data-chart-label]').forEach(el=>el.textContent=txt(el.dataset.chartLabel));$('tv-chart-status').textContent=networkStatus==='fetch'?txt('fetch'):networkStatus==='failed'?txt('failed'):micro?txt('session'):txt('history');}
  function seedFromRaw(rows){const map=new Map();for(const d of rows){if(!Array.isArray(d)||d.length<11)continue;const t=Number(d[0]),o=Number(d[1]),h=Number(d[2]),l=Number(d[3]),c=Number(d[4]),v=Number(d[5]),b=Number(d[9]);if(![t,o,h,l,c,v,b].every(Number.isFinite)||Math.min(o,h,l,c)<=0)continue;const k=bucket(t);const s=Math.max(0,v-b);if(!map.has(k))map.set(k,{t:k,o,h,l,c,v,buy:b,sell:s,tradeCount:Number(d[8])||0,fromRest:true});else{const x=map.get(k);x.h=Math.max(x.h,h);x.l=Math.min(x.l,l);x.c=c;x.v+=v;x.buy+=b;x.sell+=s;x.tradeCount+=Number(d[8])||0;}}
    return [...map.values()].sort((a,b)=>a.t-b.t).slice(-1350);}
  async function refreshCandles(){const tf=parseTf(settings.tf);fetchGeneration++;const gen=fetchGeneration;if(fetchController)fetchController.abort();fetchController=null;const lastSymbol=symbol,lastMode=mode;
    if(tf.millis!==null&&tf.millis<60000){networkStatus='session';rebuildMicroCandles();window.dispatchEvent(new CustomEvent('flow:history',{detail:{mode,symbol,tf:settings.tf,candles:candles.slice(-700)}}));updateSubtitle();dirty=true;return;}
    networkStatus='fetch';updateSubtitle();fetchController=new AbortController();const interval=sourceInterval(tf);
    // Binance caps REST pages; a large aggregated frame will honestly contain fewer bars.
    const unitMap=Object.fromEntries(NATIVE);const ratio=tf.unit==='M'?tf.n:Math.max(1,Math.round(tf.millis/(unitMap[interval]||60000)));
    const limit=Math.min(1500,Math.max(700,ratio*190));const url=SOURCE[mode]+'?symbol='+encodeURIComponent(symbol)+'&interval='+encodeURIComponent(interval)+'&limit='+limit;
    try{const timeout=setTimeout(()=>fetchController?.abort(),17000);let r;try{r=await fetch(url,{signal:fetchController.signal,cache:'no-store'})}finally{clearTimeout(timeout)}if(!r.ok)throw Error('HTTP '+r.status);const rows=await r.json();if(gen!==fetchGeneration||symbol!==lastSymbol||mode!==lastMode)return;if(!Array.isArray(rows))throw Error('Unknown exchange kline response');candles=seedFromRaw(rows);lastFetchAt=Date.now();networkStatus='history';window.dispatchEvent(new CustomEvent('flow:history',{detail:{mode,symbol,tf:settings.tf,candles:candles.slice(-700)}}));saveReset();updateSubtitle();dirty=true;}
    catch(e){if(gen!==fetchGeneration)return;if(e?.name==='AbortError'&&document.hidden)return;candles=[];networkStatus='failed';window.dispatchEvent(new CustomEvent('flow:history',{detail:{mode,symbol,tf:settings.tf,candles:[]}}));updateSubtitle();dirty=true;}
  }
  function rebuildMicroCandles(){candles=[];const m=new Map();for(const tr of tradeTape){const t=bucket(tr.time),c=m.get(t);if(!c)m.set(t,{t,o:tr.p,h:tr.p,l:tr.p,c:tr.p,v:tr.q,buy:tr.sell?0:tr.q,sell:tr.sell?tr.q:0,tradeCount:1,fromRest:false});else{c.h=Math.max(c.h,tr.p);c.l=Math.min(c.l,tr.p);c.c=tr.p;c.v+=tr.q;if(tr.sell)c.sell+=tr.q;else c.buy+=tr.q;c.tradeCount++}}candles=[...m.values()].sort((a,b)=>a.t-b.t).slice(-1350);saveReset();dirty=true;}
  function rebuildFlow(){flowMap.clear();const tf=parseTf(settings.tf);for(const tr of tradeTape){const b=bucket(tr.time,tf);let levels=flowMap.get(b);if(!levels){levels=new Map();flowMap.set(b,levels)}const key=String(tr.p);let o=levels.get(key);if(!o){o={p:tr.p,buy:0,sell:0};levels.set(key,o)}if(tr.sell)o.sell+=tr.q;else o.buy+=tr.q;}dirty=true;}
  function onTrade(tr){if(tr.mode!==mode||tr.symbol!==symbol)return;const p=Number(tr.p),q=Number(tr.q),time=Number(tr.time);if(!Number.isFinite(p)||!Number.isFinite(q)||!Number.isFinite(time)||p<=0||q<=0)return;
    const r={p,q,time,sell:!!tr.sell};tradeTape.push(r);if(tradeTape.length>12000){tradeTape.splice(0,2000);rebuildFlow()}
    debug.seenTrades++;lastTradeAt=Date.now();const k=bucket(time),tf=parseTf(settings.tf),tiny=tf.millis!==null&&tf.millis<60000;
    if(tiny){let x=candles[candles.length-1];if(!x||x.t!==k){x={t:k,o:p,h:p,l:p,c:p,v:0,buy:0,sell:0,tradeCount:0,fromRest:false};if(candles.length&&k<candles[candles.length-1].t){/* out-of-order exchange timestamps; do not reorder chart update */return}candles.push(x);if(candles.length>1350)candles.shift();}x.h=Math.max(x.h,p);x.l=Math.min(x.l,p);x.c=p;x.v+=q;if(r.sell)x.sell+=q;else x.buy+=q;x.tradeCount++;}
    else {let x=candles[candles.length-1];if(!x||k>x.t){x={t:k,o:p,h:p,l:p,c:p,v:0,buy:0,sell:0,tradeCount:0,fromRest:false};candles.push(x);if(candles.length>1350)candles.shift()}
      if(x&&x.t===k){x.h=Math.max(x.h,p);x.l=Math.min(x.l,p);x.c=p;if(!x.fromRest){x.v+=q;x.tradeCount++;if(r.sell)x.sell+=q;else x.buy+=q;}
      /* A partially filled exchange REST bar is refreshed from Binance, never double-added. */}}
    let levels=flowMap.get(k);if(!levels){levels=new Map();flowMap.set(k,levels)}const key=String(p);let o=levels.get(key);if(!o){o={p,buy:0,sell:0};levels.set(key,o)}if(r.sell)o.sell+=q;else o.buy+=q;
    if(flowMap.size>1600){const keys=[...flowMap.keys()].sort((a,b)=>a-b);for(const id of keys.slice(0,250))flowMap.delete(id)}dirty=true;
  }
  function onBook(d){if(d.mode!==mode||d.symbol!==symbol)return;const b=(d.bids||[]).slice(0,20).map(x=>({p:+x.p,q:+x.q})).filter(x=>x.p>0&&x.q>0),a=(d.asks||[]).slice(0,20).map(x=>({p:+x.p,q:+x.q})).filter(x=>x.p>0&&x.q>0);if(!b.length||!a.length)return;latestBook={b,a,t:d.time||Date.now()};debug.seenBooks++;if(!bookSamples.length||latestBook.t-bookSamples[bookSamples.length-1].t>=700){bookSamples.push({t:latestBook.t,b:b.slice(),a:a.slice()});if(bookSamples.length>500)bookSamples.shift()}dirty=true;}
  function changeSymbol(d){if(!d?.mode||!d?.symbol)return;if(d.mode===mode&&d.symbol===symbol&&networkStatus!=='init')return;mode=d.mode;symbol=d.symbol;tradeTape=[];flowMap.clear();bookSamples=[];latestBook=null;lastTradeAt=0;candles=[];fetchGeneration++;if(fetchController)fetchController.abort();networkStatus='init';saveReset();refreshCandles();updateSubtitle();}
  function syncCfg(d){if(!d)return;lang=d.language==='en'?'en':'vi';theme=d.theme==='light'?'light':'dark';paint={...paint,...d};updateSubtitle();dirty=true;}
  function initControls(){const select=$('chart-timeframes');for(const [title,items] of TF_GROUPS){const grp=document.createElement('optgroup');grp.label=title;for(const [val,label] of items){const option=document.createElement('option');option.value=val;option.textContent=label;grp.append(option)}select.append(grp)}select.value=settings.tf;select.addEventListener('change',e=>changeTF(e.target.value));document.querySelectorAll('[data-chart-tf]').forEach(b=>b.addEventListener('click',()=>changeTF(b.dataset.chartTf)));
    document.querySelectorAll('[data-overlay]').forEach(b=>{const k=b.dataset.overlay;b.classList.toggle('enabled',!!settings[k]);b.setAttribute('aria-pressed',String(!!settings[k]));b.addEventListener('click',()=>{settings[k]=!settings[k];b.classList.toggle('enabled',!!settings[k]);b.setAttribute('aria-pressed',String(!!settings[k]));persist();dirty=true})});
    $('chart-zoom-in').addEventListener('click',()=>zoom(1.3));$('chart-zoom-out').addEventListener('click',()=>zoom(1/1.3));$('chart-to-live').addEventListener('click',saveReset);$('chart-auto').addEventListener('click',()=>{scrollBars=0;dirty=true});
    $('chart-fullscreen').addEventListener('click',()=>{root.classList.toggle('maximized');document.body.classList.toggle('chart-focus');dirty=true});
    $('chart-custom-apply').addEventListener('click',()=>{const num=Number($('chart-custom-number').value),unit=$('chart-custom-unit').value;const tf=String(num)+unit;const p=parseTf(tf);if(!p||num%1!==0||p.millis!==null&&(p.millis<100||p.millis>366*864e5)||p.unit==='M'&&num>12){$('chart-custom-hint').textContent=txt('tfError');return}$('chart-custom-hint').textContent='';if(!TF_SET.has(tf)){const newOpt=document.createElement('option');newOpt.value=tf;newOpt.textContent=tf;select.append(newOpt);TF_SET.add(tf)}changeTF(tf);});
    cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();const x=e.clientX-r.left,y=e.clientY-r.top;hover={x,y};if(drag){const delta=x-drag.x;scrollBars=Math.min(Math.max(0,drag.scroll+delta/barPx),Math.max(0,candles.length-3));}dirty=true});
    cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=cv.getBoundingClientRect();drag={x:e.clientX-r.left,scroll:scrollBars};try{cv.setPointerCapture(e.pointerId)}catch(_e){}cv.classList.add('dragging')});
    function endDrag(){drag=null;cv.classList.remove('dragging');dirty=true}cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);cv.addEventListener('pointerleave',()=>{if(!drag){hover=null;dirty=true}});
    cv.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)>Math.abs(e.deltaX)){zoom(e.deltaY<0?1.13:1/1.13)}else{scrollBars=Math.max(0,Math.min(Math.max(0,candles.length-3),scrollBars+e.deltaX/barPx));dirty=true}},{passive:false});
    let gestureDistance=0;cv.addEventListener('touchstart',e=>{if(e.touches.length===2){gestureDistance=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY)}},{passive:true});cv.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(gestureDistance){zoom(d/gestureDistance);gestureDistance=d}},{passive:true});
  }
  function zoom(factor){barPx=Math.max(5,Math.min(105,barPx*factor));dirty=true;}
  function rgb(hex,alpha=1){const m=/^#([\da-f]{6})$/i.exec(hex||'');if(!m)return`rgba(128,128,128,${alpha})`;return `rgba(${parseInt(m[1].slice(0,2),16)},${parseInt(m[1].slice(2,4),16)},${parseInt(m[1].slice(4),16)},${alpha})`}
  function drawRoundRect(x,y,w,h,r,fill){g.beginPath();g.roundRect(x,y,w,h,Math.max(0,r));g.fillStyle=fill;g.fill()}
  function draw(){if(!g)return;dirty=false;const rect=cv.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);if(w<100||h<100)return;const DPR=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*DPR)||cv.height!==Math.round(h*DPR)){cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR)}g.setTransform(DPR,0,0,DPR,0,0);
    const light=theme==='light',bg=light?'#ffffff':'#111722',fg=light?'#223149':'#d2d8e3',muted=light?'#8492a8':'#798799',grid=light?'#eaf0f5':'#222b38';g.fillStyle=bg;g.fillRect(0,0,w,h);
    const P={l:12,r:w-99,t:28,b:h-35};P.w=P.r-P.l;P.h=P.b-P.t;if(P.w<80)return;
    g.font='10px ui-monospace, SFMono-Regular, Consolas, monospace';g.textBaseline='middle';
    const total=candles.length,nVis=Math.max(3,Math.floor(P.w/barPx)),offset=Math.round(scrollBars),end=Math.min(total,total-offset),start=Math.max(0,end-nVis),visible=candles.slice(start,end);
    if(!total){g.fillStyle=muted;g.textAlign='center';g.font='13px system-ui, sans-serif';g.fillText(networkStatus==='fetch'?txt('fetch'):networkStatus==='failed'?txt('failed'):txt('waiting'),w/2,h/2);g.textAlign='left';$('tv-candle-crosshair').textContent='—';$('tv-candle-count').textContent='0 '+txt('history');return;}
    const vMin=Math.min(...visible.map(o=>o.l)),vMax=Math.max(...visible.map(o=>o.h));const range=Math.max(vMax-vMin,(vMax||1)*.00015),low=vMin-range*.14,high=vMax+range*.16,cy=p=>P.t+(high-p)/(high-low)*P.h,cx=i=>P.r-(end-1-i+.5)*barPx;const inBounds=(x,y)=>x>=P.l&&x<=P.r&&y>=P.t&&y<=P.b;
    view={P,start,end,cy,cx,visible};
    // Price/time grid and scale; pan/zoom/crosshair all use the same coordinate system.
    for(let k=0;k<=6;k++){const y=P.t+P.h*k/6;g.strokeStyle=grid;g.lineWidth=.7;g.beginPath();g.moveTo(P.l,y);g.lineTo(P.r,y);g.stroke();g.fillStyle=muted;g.textAlign='left';g.fillText(priceFmt(high-(high-low)*k/6),P.r+8,y)}
    const skip=Math.max(1,Math.ceil(100/barPx));for(let i=start;i<end;i++)if(i%skip===0){const x=cx(i);g.strokeStyle=grid;g.beginPath();g.moveTo(x,P.t);g.lineTo(x,P.b);g.stroke();g.textAlign='center';g.fillStyle=muted;g.fillText(formatDate(candles[i].t,true),x,P.b+16)}
    // Market context underlay: confirmed OHLCV structural ranges and fresh L2 only.
    try{window.FLOW_INTEL?.underlay({g,P,cy,cx,candles,start,end,light});}catch(e){console.warn('intel zone overlay:',e)}
    const maxV=Math.max(...visible.map(x=>x.v||0),1);
    if(settings.volume){for(let i=start;i<end;i++){const b=candles[i],x=cx(i),bh=(b.v||0)/maxV*Math.min(87,P.h*.22);g.fillStyle=rgb(b.c>=b.o?paint.buy:paint.sell,.16);g.fillRect(x-barPx*.32,P.b-bh,Math.max(1,barPx*.64),bh)}}
    // Resting liquidity is only displayed on the local-session columns where a real top-20 snapshot was received.
    if(settings.liquidity&&bookSamples.length){const maxQ=Math.max(1,...bookSamples.slice(-350).flatMap(s=>s.b.concat(s.a)).map(o=>o.q));for(const s of bookSamples.slice(-350)){let at=bucket(s.t),idx=binaryIndex(candles,at);if(idx<start||idx>=end)continue;const x=cx(idx),bw=Math.max(2,Math.min(barPx*.72,barPx-1));for(const o of s.b.concat(s.a)){const y=cy(o.p);if(y<P.t||y>P.b)continue;const alpha=Math.min(.43,(.06+Math.sqrt(o.q/maxQ)*.35)*(paint.heatOpacity||1));g.fillStyle=rgb(paint.heat,alpha);g.fillRect(x-bw/2,y-2,bw,4)}}}
    // OHLC candles are the principal chart. Footprint is inside/adjacent to each real candle, not a separate chart.
    for(let i=start;i<end;i++){const b=candles[i],x=cx(i),up=b.c>=b.o,col=up?paint.buy:paint.sell,bodyTop=cy(Math.max(b.o,b.c)),bodyBottom=cy(Math.min(b.o,b.c)),bodyH=Math.max(2,bodyBottom-bodyTop);g.strokeStyle=col;g.lineWidth=1.15;g.beginPath();g.moveTo(x,cy(b.h));g.lineTo(x,cy(b.l));g.stroke();const width=Math.max(2,Math.min(barPx*.68,barPx-2));g.fillStyle=col;g.fillRect(x-width/2,bodyTop,width,bodyH);
      // Exchange historical taker-buy volume gives a true whole-candle split; live levels exist only after opening the page.
      if(settings.delta&&barPx>=11){const v=(b.buy||0)+(b.sell||0),delta=v?((b.buy||0)-(b.sell||0))/v:0;const top=cy(b.h)-4,bottom=cy(b.l)+4;const dY=Math.min(P.b-4,Math.max(P.t+4,top-9));const sW=Math.max(2,Math.min(18,Math.abs(delta)*barPx*.4));g.fillStyle=rgb(delta>=0?paint.buy:paint.sell,.8);g.fillRect(x-sW/2,dY,sW,2.2);}
      if(settings.footprint&&barPx>=35){const flows=flowMap.get(b.t);if(flows?.size){const levels=[...flows.values()].sort((u,v)=>v.p-u.p);const limit=Math.min(22,levels.length);const max=Math.max(1,...levels.map(l=>Math.max(l.buy,l.sell)));g.font='9px ui-monospace, Consolas, monospace';let lastFootY=-999;for(const level of levels.slice(0,limit)){const y=cy(level.p);if(y<P.t+8||y>P.b-8||Math.abs(y-lastFootY)<10)continue;lastFootY=y;
          if(barPx>=80){drawRoundRect(x-barPx*.44,y-6,barPx*.88,12,2,light?'#ecf2f9':'#19283b');g.textAlign='center';g.fillStyle=fg;g.fillText(compact(level.sell)+' | '+compact(level.buy),x,y);g.textAlign='left';}
          else {const aw=Math.max(2,(barPx*.43)*(level.buy/max)),sw=Math.max(2,(barPx*.43)*(level.sell/max));g.fillStyle=rgb(paint.buy,.82);g.fillRect(x-aw-1,y-3,aw,6);g.fillStyle=rgb(paint.sell,.82);g.fillRect(x+1,y-3,sw,6)}}g.font='10px ui-monospace, Consolas, monospace';}
        else if(b.fromRest&&barPx>=57){const split=(b.buy||0)+(b.sell||0);if(split>0){const by=Math.max(P.t+12,Math.min(P.b-14,cy((b.h+b.l)/2)));drawRoundRect(x-barPx*.36,by-9,barPx*.72,17,3,light?'#f2f5fb':'#172338');g.textAlign='center';g.fillStyle=paint.buy;g.fillText(compact(b.buy),x-barPx*.17,by);g.fillStyle=paint.sell;g.fillText(compact(b.sell),x+barPx*.17,by);g.textAlign='left'}}
      }
    }
    // Public force-order snapshots: event circles, never inferred account positions.
    try{window.FLOW_INTEL?.overlay({g,P,cy,cx,candles,start,end,light});}catch(e){console.warn('intel liquidation overlay:',e)}
    // Real current market levels and last-trade price (read-only).
    if(latestBook&&settings.liquidity&&Date.now()-latestBook.t<20000){for(const [arr,col] of [[latestBook.b,paint.buy],[latestBook.a,paint.sell]]){let shown=0;for(const x of arr){const y=cy(x.p);if(y>=P.t&&y<=P.b&&shown++<5){g.fillStyle=rgb(col,.28);g.fillRect(P.r-41,y-2,40,3)}}}}
    const last=candles[total-1],lastVisible=last&&last.t>=visible[0]?.t&&last.t<=visible[visible.length-1]?.t;if(lastVisible){const y=cy(last.c);if(y>P.t&&y<P.b){g.strokeStyle=paint.accent;g.setLineDash([3,3]);g.beginPath();g.moveTo(P.l,y);g.lineTo(P.r,y);g.stroke();g.setLineDash([]);drawRoundRect(P.r+2,y-10,95,19,3,paint.accent);g.textAlign='center';g.fillStyle='#0b1220';g.font='bold 11px ui-monospace, Consolas, monospace';g.fillText(priceFmt(last.c),P.r+49,y);g.font='10px ui-monospace, Consolas, monospace'}}
    if(hover&&inBounds(hover.x,hover.y)){const idx=Math.max(start,Math.min(end-1,Math.round(end-.5-(P.r-hover.x)/barPx))),b=candles[idx];if(b){const hx=cx(idx);g.strokeStyle=rgb(muted,.9);g.setLineDash([4,3]);g.beginPath();g.moveTo(hx,P.t);g.lineTo(hx,P.b);g.moveTo(P.l,hover.y);g.lineTo(P.r,hover.y);g.stroke();g.setLineDash([]);g.fillStyle=fg;g.textAlign='left';$('tv-candle-crosshair').textContent=`${formatDate(b.t)} UTC  |  O ${priceFmt(b.o)}  H ${priceFmt(b.h)}  L ${priceFmt(b.l)}  C ${priceFmt(b.c)}  |  B ${compact(b.buy)} / S ${compact(b.sell)}`;}}
    else{$('tv-candle-crosshair').textContent=`O ${priceFmt(last.o)}   H ${priceFmt(last.h)}   L ${priceFmt(last.l)}   C ${priceFmt(last.c)}   |   B ${compact(last.buy)} / S ${compact(last.sell)}`;}
    $('tv-candle-count').textContent=total.toLocaleString('en-US')+' '+txt('historical');
  }
  function binaryIndex(arr,target){let lo=0,hi=arr.length-1;while(lo<=hi){const mid=(lo+hi)>>1;if(arr[mid].t<target)lo=mid+1;else if(arr[mid].t>target)hi=mid-1;else return mid;}return -1;}
  function loop(){if(dirty)draw();requestAnimationFrame(loop)}
  initControls();
  window.addEventListener('flow:selection',e=>changeSymbol(e.detail));
  window.addEventListener('flow:trade',e=>onTrade(e.detail));
  window.addEventListener('flow:depth',e=>onBook(e.detail));
  window.addEventListener('flow:config',e=>syncCfg(e.detail));window.addEventListener('flow:intelpaint',()=>{dirty=true});
  const old=(()=>{try{return JSON.parse(localStorage.getItem('flow-terminal-preferences')||'{}')}catch(_e){return {}}})();syncCfg(old);if(['um','cm','spot'].includes(old.mode)){mode=old.mode;symbol=String(old.symbol||'BTCUSDT');}
  updateSubtitle();changeTF(settings.tf);window.addEventListener('resize',()=>dirty=true);setInterval(()=>{const tf=parseTf(settings.tf);if(tf.millis!==null&&tf.millis<60000){dirty=true;return}if(Date.now()-lastFetchAt>(tf.millis!==null&&tf.millis<=6e4?20000:60000))refreshCandles();},15000);
  window.__FLOW_CHART_TEST__={parseTf,bucket,sourceInterval,changeTF,onTrade,onBook,changeSymbol,getSnapshot:()=>({mode,symbol,tf:settings.tf,candles:candles.slice(),tradeCount:debug.seenTrades,bookCount:debug.seenBooks,networkStatus,barPx,historyLength:candles.length}),getConfig:()=>({...settings})};
  requestAnimationFrame(loop);
})();