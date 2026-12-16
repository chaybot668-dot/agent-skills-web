/* FLOW Terminal v4 — transparent, rule-based market context.
 * No automated entries, no invented liquidation map, no Level-3 claims.
 * Historic zones: candle structure only. Session layers: live Binance public streams only. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const N={vi:{zones:'Vùng giá cần quan sát',structure:'Cấu trúc OHLCV',demand:'Vùng cầu tiềm năng',supply:'Vùng cung tiềm năng',wallBuy:'Bid wall (L2)',wallSell:'Ask wall (L2)',noZones:'Chưa xác nhận vùng giá. Chọn khung 1m+ hoặc đợi dữ liệu.',structNote:'Phát hiện theo swing + phản ứng giá; không chứng minh lệnh chờ.',wallNote:'Thanh khoản chờ L2 có thể bị hủy bất cứ lúc nào.',score:'Điểm quy tắc',observed:'Đã ghi nhận (public snapshot)',noLiq:'Chưa có thanh lý được ghi nhận từ khi mở trang.',model:'Giả định đòn bẩy',modelNote:'Chỉ mô phỏng khoảng dao động theo đòn bẩy từ giá hiện tại; KHÔNG phải vị thế hoặc mức thanh lý thực tế.',waiting:'Đang đợi giao dịch trực tiếp',trades:'aggTrade phiên này',l2:'Top 20 mức chờ',liq:'Thanh lý',lowConfidence:'Thiếu xác nhận',coverage:'Dữ liệu kể từ khi mở trang',active:'Theo dõi',cvd:'CVD phiên',cvdUnits:'khối lượng mua chủ động trừ bán chủ động',buyers:'Buy',sellers:'Sell',notSure:'Không phải xác suất dự báo',insights:'Giải thích tín hiệu',sess:'Dữ liệu phiên',last:'Tín hiệu gần nhất',noTrade:'Chưa nhận giao dịch',live:'Realtime public feed',oi:'Open Interest',markets:'Tất cả hợp đồng'},
 en:{zones:'Price zones to monitor',structure:'OHLCV price structure',demand:'Potential demand zone',supply:'Potential supply zone',wallBuy:'L2 bid wall',wallSell:'L2 ask wall',noZones:'No confirmed zone. Select 1m+ or wait for live bars.',structNote:'Swing + displacement rules; not proof of resting orders.',wallNote:'L2 resting liquidity may cancel at any moment.',score:'Rule score',observed:'Observed (public snapshot)',noLiq:'No liquidation events observed since this page opened.',model:'Leverage scenarios',modelNote:'Illustrative price moves from current price ONLY. NOT actual trader positions or verified liquidation levels.',waiting:'Waiting for live executions',trades:'session aggTrades',l2:'Top 20 book levels',liq:'Liquidations',lowConfidence:'Not confirmed',coverage:'Data since opening page',active:'Tracking',cvd:'Session CVD',cvdUnits:'aggressive buy volume minus sell volume',buyers:'Buy',sellers:'Sell',notSure:'Not predictive probability',insights:'Signal evidence',sess:'Session only',last:'Latest evidence',noTrade:'No trades received',live:'Public live feed',oi:'Open Interest',markets:'All contracts'}};
 const t=k=>N[lang]?.[k]||k;
 const pf=n=>!Number.isFinite(+n)?'—':Number(n).toLocaleString('en-US',{maximumFractionDigits:+n>=100?2:+n>=1?4:8});
 const nf=n=>!Number.isFinite(n)?'—':Math.abs(n)>=1e6?(n/1e6).toFixed(2)+'M':Math.abs(n)>=1e3?(n/1e3).toFixed(2)+'K':n.toFixed(2);
 const median=a=>{const s=a.filter(Number.isFinite).slice().sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:0};
 let lang='vi',market='um',symbol='BTCUSDT',tf='1m',last=NaN,tradeCount=0,trades=[],liqs=[],books=[],liveWalls=[],structure=[],history=[],cvd=0,cvdTimeline=[],grossBuy=0,grossSell=0,leverage=25;
 let uiTick=0,lastRender=0,lastDepthTime=0,lastTradeTime=0,wallTracks=new Map(),flowGap=false,liveBroken=new Set(),seenLiquidations=new Set();
 let layers={zones:true,walls:true,liquidations:true,scenarios:false};
 try {const c=JSON.parse(localStorage.getItem('flow-intel-v4')||'{}');if(c.layers&&typeof c.layers==='object')layers={...layers,...c.layers};if([10,25,50].includes(+c.leverage))leverage=+c.leverage;const globalCfg=JSON.parse(localStorage.getItem('flow-terminal-preferences')||'{}');lang=globalCfg.language==='en'?'en':'vi';}catch(_e){}
 const store=()=>{try{localStorage.setItem('flow-intel-v4',JSON.stringify({layers,leverage}))}catch(_e){}};
 function clear(m,s){market=m||market;symbol=s||symbol;last=NaN;tradeCount=0;trades=[];liqs=[];books=[];liveWalls=[];structure=[];history=[];cvd=0;cvdTimeline=[];grossBuy=0;grossSell=0;lastDepthTime=0;lastTradeTime=0;wallTracks.clear();flowGap=false;liveBroken.clear();seenLiquidations.clear();render();}
 // Confirmed 2-left + 2-right pivots; displacement must happen *after* the pivot.
 // The confidence number is only a rule score, never a calibrated probability.
 function analyseHistory(rows){history=(rows||[]).filter(b=>[b.t,b.o,b.h,b.l,b.c].every(Number.isFinite)).slice(-651);if(history.length)history=history.slice(0,-1);structure=[];
  if(history.length<25){render();return;}
  const a=history,trs=a.map((b,i)=>i?Math.max(b.h-b.l,Math.abs(b.h-a[i-1].c),Math.abs(b.l-a[i-1].c)):b.h-b.l),candidate=[];
  const recentTr=median(trs.slice(-60))||median(trs)||1;
  for(let i=Math.max(3,a.length-180);i<a.length-5;i++){
   const b=a[i],before=a.slice(i-2,i),after=a.slice(i+1,i+3),follow=a.slice(i+1,i+6),atr=median(trs.slice(Math.max(0,i-20),i))||recentTr;
   const volMed=median(a.slice(Math.max(0,i-22),i).map(z=>z.v||0));
   const demand=before.every(x=>x.l>b.l)&&after.every(x=>x.l>b.l),supply=before.every(x=>x.h<b.h)&&after.every(x=>x.h<b.h);
   if(!demand&&!supply)continue;
   const strong=demand?Math.max(...follow.map(x=>x.h))-b.l:b.h-Math.min(...follow.map(x=>x.l));
   if(strong<1.15*atr)continue;
   const type=demand?'demand':'supply';
   let lo=demand?b.l:Math.max(b.o,b.c),hi=demand?Math.min(b.o,b.c):b.h;
   if(hi<=lo){lo=demand?b.l:b.h-atr*.35;hi=demand?b.l+atr*.35:b.h;}
   const buffer=Math.max((hi-lo)*.1,atr*.06);lo-=buffer;hi+=buffer;
   // A historic close beyond the other side invalidates a candidate zone.
   const broken=a.slice(i+6).some(x=>type==='demand'?x.c<lo:x.c>hi);if(broken)continue;
   const touches=a.slice(i+6).filter(x=>x.l<=hi&&x.h>=lo).length;
   const displacement=Math.min(24,Math.floor((strong/atr-1.15)*13));
   const volumePremium=(volMed>0&&b.v>volMed*1.25)?9:0;
   const score=Math.max(30,Math.min(89,52+displacement+volumePremium-Math.min(24,touches*3)));
   candidate.push({type,lo,hi,score,t:a[i+6]?.t??(a[i+5].t+(a[i+5].t-a[i+4].t)),evidence:'OHLCV',touches,displacement:strong/atr});
  }
  candidate.sort((x,y)=>y.t-x.t);
  const distinct=[];for(const x of candidate){if(distinct.length>=5)break;if(distinct.some(y=>y.type===x.type&&Math.abs((x.lo+x.h)/2-(y.lo+y.h)/2)<Math.max(x.hi-x.lo,y.hi-y.lo)*1.45))continue;distinct.push(x)}
  structure=distinct.filter(z=>!liveBroken.has(tf+':'+z.type+':'+z.t)&&(!Number.isFinite(last)||(z.type==='demand'?last>=z.lo:last<=z.hi)));render();window.dispatchEvent(new Event('flow:intelpaint'));
 }
 function onTrade(d){if(d.mode!==market||d.symbol!==symbol)return;const p=+d.p,q=+d.q,tm=+d.time;if(!(p>0&&q>0&&tm>0))return;
  tradeCount++;last=p;lastTradeTime=Date.now();structure=structure.filter(z=>{const intact=z.type==='demand'?p>=z.lo:p<=z.hi;if(!intact){liveBroken.add(tf+':'+z.type+':'+z.t);if(liveBroken.size>10000)liveBroken.delete(liveBroken.values().next().value)}return intact;});if(d.sell)grossSell+=q;else grossBuy+=q;cvd+=d.sell?-q:q;
  trades.push({p,q,tm,sell:!!d.sell});if(trades.length>5000)trades.splice(0,1000);
  if(tradeCount%5===0){cvdTimeline.push(cvd);if(cvdTimeline.length>60)cvdTimeline.shift()}
  if(Date.now()-lastRender>900){lastRender=Date.now();render()}
 }
 function onBook(d){if(d.mode!==market||d.symbol!==symbol)return;const b=d.bids||[],a=d.asks||[];if(!b.length||!a.length)return;lastDepthTime=Number(d.receiveTime)||Date.now();
  const mk=(levels,side)=>{const parsed=levels.map(x=>({p:+x.p,q:+x.q})).filter(x=>x.p>0&&x.q>0).slice(0,20);const mid=median(parsed.map(x=>x.q));return parsed.filter(x=>x.q>=Math.max(mid*2.7,0.0000001)).map(x=>({...x,side,ratio:x.q/(mid||1),t:Date.now()}))};
  const candidates=mk(b,'buy').concat(mk(a,'sell')).sort((x,y)=>y.ratio-x.ratio).slice(0,5);
  const now=Date.now(),nextTracks=new Map();for(const w of candidates){const key=w.side+':'+w.p,prev=wallTracks.get(key);const track=prev&&now-prev.t<2500?{...w,first:prev.first,count:prev.count+1}:{...w,first:now,count:1};nextTracks.set(key,track);}wallTracks=nextTracks;liveWalls=[...nextTracks.values()].filter(w=>w.count>=3&&now-w.first>=700);books.push({time:Date.now(),bestBid:+b[0].p,bestAsk:+a[0].p,bid:b.reduce((s,x)=>s+(+x.q||0),0),ask:a.reduce((s,x)=>s+(+x.q||0),0)});if(books.length>180)books.shift();
  if(Date.now()-lastRender>1400){lastRender=Date.now();render()}
 }
 function onLiquidation(d){if(d.mode!==market||d.symbol!==symbol)return;if(!Number.isFinite(+d.p)||+d.p<=0||!Number.isFinite(+d.q)||+d.q<=0)return;
  const r={p:+d.p,q:+d.q,side:String(d.side||''),n:+d.n||0,t:+d.time||Date.now()};const key=[r.t,r.side,r.p,r.q].join(':');if(seenLiquidations.has(key))return;seenLiquidations.add(key);if(seenLiquidations.size>3000)seenLiquidations.delete(seenLiquidations.values().next().value);liqs.push(r);if(liqs.length>90)liqs.shift();render();
 }
 function clusters(){const minimum=window.FLOW_STUDIO?.appearance()?.liqMin||0,a=liqs.filter(x=>x.n>=minimum).slice(-70),res=[];for(let i=0;i<a.length;i++){
  const x=a[i];if(res.some(z=>Math.abs(z.center-x.p)/x.p<.002))continue;
  const nearby=a.filter(z=>Math.abs(z.p-x.p)/x.p<.0025);if(nearby.length<2)continue;
  const notional=nearby.reduce((s,z)=>s+z.n,0);const center=nearby.reduce((s,z)=>s+z.p*z.n,0)/(notional||1);
  res.push({center,count:nearby.length,notional,time:nearby[nearby.length-1].t});
 }return res.sort((x,y)=>y.notional-x.notional).slice(0,3)}
 const scoreLabel=x=>`${t('score')} ${x.score}/100`;
 function sparkline(){const node=$('intel-spark');if(!node)return;if(cvdTimeline.length<2){node.innerHTML='<span class="spark-empty">—</span>';return}
  const a=cvdTimeline.slice(-60),min=Math.min(...a),max=Math.max(...a),span=max-min||1;
  const p=a.map((v,i)=>`${(i/Math.max(1,a.length-1)*280).toFixed(1)},${(52-(v-min)/span*45).toFixed(1)}`).join(' ');
  const up=a[a.length-1]>=a[0];node.innerHTML=`<svg viewBox="0 0 280 56" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p}" fill="none" stroke="${up?'var(--buy)':'var(--sell)'}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
 }
 function zoneEvidence(z){let buy=0,sell=0,count=0;for(const r of trades){if(r.tm<z.t||r.p<z.lo||r.p>z.hi)continue;count++;if(r.sell)sell+=r.q;else buy+=r.q;}return {buy,sell,count,delta:buy-sell,ratio:(buy+sell)>0?(buy-sell)/(buy+sell):null};}
 function render(){const list=$('intel-zone-list');if(!list)return;const valid=structure.slice(0,4),walls=liveWalls.filter(x=>Date.now()-x.t<9000).slice(0,2),cluster=clusters();
  const fmt=(x)=>pf(x),tag=(i,c)=>`<span class="zone-label ${c}">${i}</span>`;
  let html='';for(const z of valid){const ev=zoneEvidence(z);html+=`<article class="intel-zone-row ${z.type}"><div class="intel-zone-primary">${tag(z.type==='demand'?t('demand'):t('supply'),z.type)}<strong>${fmt(z.lo)} – ${fmt(z.hi)}</strong></div><div class="intel-zone-explain"><span>${t('structure')} · ${scoreLabel(z)}</span><span>↗ ${z.displacement.toFixed(1)} ATR · ${z.touches}x</span></div>${ev.count>=5?`<div class="intel-zone-explain zone-flow-evidence"><span>${lang==='vi'?'Delta tại vùng':'Observed zone delta'}: ${ev.delta>=0?'+':''}${nf(ev.delta)}</span><span>${ev.count} agg · ${flowGap?'INCOMPLETE':'OBSERVED'}</span></div>`:''}</article>`}
  for(const w of walls){html+=`<article class="intel-zone-row wall"><div class="intel-zone-primary">${tag(t(w.side==='buy'?'wallBuy':'wallSell'),w.side)}<strong>${fmt(w.p)}</strong></div><div class="intel-zone-explain"><span>${nf(w.q)} · ${w.ratio.toFixed(1)}× median</span><span>L2 · ${((w.t-w.first)/1000).toFixed(1)}s</span></div></article>`}
  list.innerHTML=html||`<div class="intel-empty">${t('noZones')}</div>`;
  const li=$('intel-liquidation-list');if(li){li.innerHTML=liqs.length?liqs.slice(-4).reverse().map(x=>`<div class="liquidation-line"><span class="${x.side==='SELL'?'negative':'positive'}">●</span><span>${pf(x.p)}</span><strong>${nf(x.n)}</strong><small>${new Date(x.t).toLocaleTimeString(lang==='vi'?'vi-VN':'en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</small></div>`).join(''):`<div class="intel-empty">${t('noLiq')}</div>`;}
  const cv=$('intel-cvd'),vol=$('intel-flow-volume'),wall=$('intel-wall-count'),cl=$('intel-cluster-count'),tr=$('intel-trade-count'),state=$('intel-feed-coverage'),since=$('intel-since');
  if(cv){cv.textContent=tradeCount?`${cvd>=0?'+':''}${nf(cvd)}`:'—';cv.classList.toggle('positive',cvd>0);cv.classList.toggle('negative',cvd<0)}
  if(vol)vol.textContent=tradeCount?`${nf(grossBuy)} / ${nf(grossSell)}`:'—';if(wall)wall.textContent=String(walls.length);if(cl)cl.textContent=String(cluster.length);if(tr)tr.textContent=tradeCount.toLocaleString('en-US');
  if(state)state.textContent=(flowGap?(lang==='vi'?'Có gián đoạn · CVD không đầy đủ':'Possible gaps · incomplete CVD'):lastDepthTime&&lastTradeTime&&Date.now()-lastDepthTime<15000&&Date.now()-lastTradeTime<30000?t('live'):(lastTradeTime?t('waiting'):t('coverage')));
  if(since)since.textContent=t('sess');
  const s=$('intel-lev-note');if(s){if(last>0){const d=last/leverage;s.textContent=`${leverage}× · ${pf(last-d)} / ${pf(last+d)}  ·  ${t('model')}`;}else s.textContent=t('waiting');}
  const a=$('intel-coverage-note');if(a)a.textContent=t('structNote')+' '+t('wallNote');
  sparkline();
 }
 function onUi(){const sel=$('intel-leverage');if(sel){sel.value=String(leverage);sel.addEventListener('change',()=>{leverage=+sel.value;store();render()})}
  document.querySelectorAll('[data-intel-layer]').forEach(el=>{const key=el.dataset.intelLayer;el.classList.toggle('enabled',!!layers[key]);el.setAttribute('aria-pressed',String(!!layers[key]));el.addEventListener('click',()=>{layers[key]=!layers[key];el.classList.toggle('enabled',!!layers[key]);el.setAttribute('aria-pressed',String(!!layers[key]));store();render();window.dispatchEvent(new Event('flow:intelpaint'))})});
  const tabs=document.querySelectorAll('[data-panel]');tabs.forEach(el=>el.addEventListener('click',()=>{tabs.forEach(x=>x.classList.toggle('is-on',x===el));document.querySelectorAll('.intel-tab-content').forEach(x=>x.classList.toggle('is-on',x.id==='panel-'+el.dataset.panel))}));
 }
 function box(g,P,cy,lo,hi,col,alpha,dashed=false,left=P.l+1){const y1=cy(hi),y2=cy(lo);if(y2<P.t||y1>P.b)return null;const top=Math.max(P.t,y1),bottom=Math.min(P.b,y2);g.save();g.fillStyle=col;g.globalAlpha=alpha;g.fillRect(left,top,Math.max(1,P.r-left-1),Math.max(2,bottom-top));g.globalAlpha=.65;g.strokeStyle=col;g.lineWidth=1;if(dashed)g.setLineDash([6,5]);g.strokeRect(left,top,Math.max(1,P.r-left-1),Math.max(2,bottom-top));g.restore();return (top+bottom)/2}
 // Called from native chart renderer. Zones are price ranges, not claims of actual passive orders.
 function underlay({g,P,cy,cx,candles,start,end,light,bucket}){if(!Number.isFinite(cy(0)))return;const st=window.FLOW_STUDIO?.appearance()||{};g.save();
  if(layers.zones){const placed=[];for(const z of structure){const idx=candles.findIndex(b=>b.t>=z.t);if(idx<0||idx>=end)continue;const left=Math.max(P.l+1,cx(idx));const col=z.type==='demand'?(st.demand||'#089981'):(st.supply||'#f23645'),y=box(g,P,cy,z.lo,z.hi,col,st.zoneOpacity??(light?.08:.13),false,left);if(y!==null){g.fillStyle=col;g.font='600 10px system-ui';g.textAlign='left';const label=(lang==='vi'?(z.type==='demand'?'CẦU':'CUNG'):(z.type==='demand'?'DEMAND':'SUPPLY'))+' · '+z.score+'/100',w=g.measureText(label).width;let ly=Math.max(P.t+12,y),n=0;/* V6.1: presentation only. Stagger a label that would overprint an earlier one; if no free slot, skip the text (the zone box and inspector stay). */const hit=yy=>placed.some(q=>Math.abs(q.y-yy)<12&&left+7<q.x2&&left+7+w>q.x1);while(hit(ly)&&n<4){ly+=12;n++}if(!hit(ly)&&ly<=P.b-4){placed.push({x1:left+7,x2:left+7+w,y:ly});g.fillText(label,left+7,ly)}}}}
  if(layers.walls&&Date.now()-lastDepthTime<9000){for(const w of liveWalls.slice(0,3)){const y=cy(w.p);if(y<P.t||y>P.b)continue;g.strokeStyle=w.side==='buy'?'#28b49c':'#f23645';g.lineWidth=1.3;g.setLineDash([3,5]);g.beginPath();g.moveTo(P.r-P.w*.3,y);g.lineTo(P.r,y);g.stroke();g.setLineDash([]);g.fillStyle=g.strokeStyle;g.font='10px system-ui';g.textAlign='right';g.fillText(`${w.side==='buy'?'BID':'ASK'} ${nf(w.q)}`,P.r-9,y-8)}}
  if(layers.liquidations){for(const c of clusters()){const idx=candles.findIndex(b=>b.t===bucket(c.time));if(idx<0||idx>=end)continue;const left=Math.max(P.l+1,cx(idx));const delta=c.center*.001;const y=box(g,P,cy,c.center-delta,c.center+delta,st.liqColor||'#e9ae63',st.zoneOpacity??(light?.075:.12),true,left);if(y!==null){g.fillStyle='#e6a64c';g.font='10px system-ui';g.textAlign='right';g.fillText('LIQ SNAP ×'+c.count,P.r-10,y-7)}}}
  if(layers.scenarios&&last>0){const move=last/leverage;for(const [price,col,txt] of [[last-move,'#4e85e8','L?'],[last+move,'#4e85e8','S?']]){const y=cy(price);if(y<P.t||y>P.b)continue;g.strokeStyle=col;g.setLineDash([7,7]);g.globalAlpha=.76;g.beginPath();g.moveTo(P.l,y);g.lineTo(P.r,y);g.stroke();g.globalAlpha=1;g.setLineDash([]);g.fillStyle=col;g.textAlign='right';g.font='10px system-ui';g.fillText(txt+' '+leverage+'× · MODEL',P.r-10,y-8)}}
  g.restore();}
 function overlay({g,P,cy,cx,candles,start,end,bucket}){if(!layers.liquidations||!liqs.length)return;g.save();const minimum=window.FLOW_STUDIO?.appearance()?.liqMin||0,events=liqs.filter(x=>x.n>=minimum).slice(-24),max=Math.max(...events.map(x=>x.n),1);for(const e of events){const i=candles.findIndex(b=>b.t===bucket(e.t));if(i<start||i>=end)continue;const x=cx(i),y=cy(e.p);if(x<P.l||x>P.r||y<P.t||y>P.b)continue;const radius=2.5+Math.min(10,Math.sqrt(e.n/max)*7);g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fillStyle=e.side==='SELL'?'rgba(242,54,69,.38)':'rgba(8,153,129,.38)';g.fill();g.strokeStyle=e.side==='SELL'?'#f23645':'#089981';g.lineWidth=1.2;g.stroke()}g.restore()}
 onUi();render();setInterval(()=>{render();window.dispatchEvent(new Event('flow:intelpaint'))},2500);
 window.addEventListener('flow:selection',e=>{tf='1m';clear(e.detail.mode,e.detail.symbol)});
 window.addEventListener('flow:gap',e=>{if(e.detail.mode===market&&e.detail.symbol===symbol){flowGap=true;wallTracks.clear();liveWalls=[];lastDepthTime=0;render();window.dispatchEvent(new Event('flow:intelpaint'))}});
 window.addEventListener('flow:trade',e=>onTrade(e.detail));window.addEventListener('flow:depth',e=>onBook(e.detail));window.addEventListener('flow:liquidation',e=>onLiquidation(e.detail));
 window.addEventListener('flow:history',e=>{if(e.detail.mode!==market||e.detail.symbol!==symbol)return;tf=e.detail.tf;analyseHistory(e.detail.candles)});
 window.addEventListener('flow:tf',e=>{tf=e.detail.tf;structure=[];render()});
 window.addEventListener('flow:config',e=>{lang=e.detail.language==='en'?'en':'vi';render()});
 window.FLOW_INTEL={underlay,overlay,getSnapshot:()=>({market,symbol,tf,structure:structure.map(x=>({...x})),liveWalls:liveWalls.map(x=>({...x})),liquidations:liqs.map(x=>({...x})),clusters:clusters(),cvd,tradeCount,layers:{...layers},leverage}),analyseHistory,onLiquidation,onTrade,onBook,clear};
})();