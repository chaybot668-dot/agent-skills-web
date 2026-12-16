/* FLOW Terminal v2 — read-only Binance Futures USD-M/COIN-M + Spot live public data. No simulated prices. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const DEFAULTS = Object.freeze({language:'vi', theme:'dark', buy:'#20d5a0',sell:'#ff5268',accent:'#d6b779',heat:'#d6a34f',heatOpacity:1,windowSec:60,mode:'um',symbol:'BTCUSDT',favorites:[]});
  const I18N = {
    vi: {workstation:'Bảng điều khiển Order Flow',settings:'Tuỳ chỉnh',retry:'Thử lại',lastPrice:'GIÁ KHỚP GẦN NHẤT',spread:'CHÊNH LỆCH BID/ASK',midPrice:'GIÁ GIỮA',feedStatus:'DỮ LIỆU GẦN NHẤT',imbalance:'MẤT CÂN BẰNG SỔ LỆNH',bidLiquidity:'Bid',askLiquidity:'Ask',buyVolume:'MUA CHỦ ĐỘNG · 60 GIÂY',sellVolume:'BÁN CHỦ ĐỘNG · 60 GIÂY',tradeNotional:'Giá trị giao dịch đã khớp (USDT)',delta:'DELTA KHỐI LƯỢNG · 60 GIÂY',deltaUnit:'Khối lượng mua chủ động − bán chủ động',heatmapTitle:'Bản đồ nhiệt thanh khoản',heatmapSubtitle:'Sổ lệnh theo thời gian · 20 mức giá mỗi bên',liquidity:'Thanh khoản chờ',executions:'Giao dịch khớp',waitingData:'Đang chờ dữ liệu trực tiếp...',waitingHint:'Biểu đồ chỉ hiển thị khi nhận được dữ liệu thật từ Binance.',bookTop:'TOP 20 · dữ liệu từ Binance',tradesTitle:'Giao dịch vừa khớp',tradesSubtitle:'AggTrade trực tiếp · Giá trị USDT',time:'THỜI GIAN',side:'PHÍA CHỦ ĐỘNG',price:'GIÁ (USDT)',quantity:'KHỐI LƯỢNG',value:'GIÁ TRỊ (USDT)',waitingTrades:'Đang chờ giao dịch thực...',domTitle:'Sổ lệnh thị trường',domSubtitle:'Độ sâu thị trường · Market Depth',total:'TỔNG',sellers:'Lệnh bán',buyers:'Lệnh mua',dataIntegrity:'Minh bạch dữ liệu',dataNote:'Dữ liệu Level 2 công khai: chỉ 20 mức giá bid/ask mỗi bên. Không có thông tin từng lệnh Level 3, không có dữ liệu đặt lệnh ẩn.',source:'Nguồn',mode:'Chế độ',readOnly:'Chỉ quan sát · không đặt lệnh',key:'API Key',notNeeded:'Không cần',footnote:'Công cụ phân tích cá nhân · Không phải tín hiệu giao dịch',appearance:'Tuỳ chỉnh giao diện',theme:'Chủ đề giao diện',darkTheme:'Dark Pro',lightTheme:'Light',colors:'Màu sắc biểu đồ',buyColor:'Màu bên mua',sellColor:'Màu bên bán',accentColor:'Màu nhấn',heatColor:'Màu heatmap',heatDensity:'Cường độ heatmap',dim:'Nhẹ',bright:'Rõ',language:'Ngôn ngữ / Language',reset:'Khôi phục màu mặc định',settingsSaved:'Tuỳ chỉnh chỉ lưu trong trình duyệt thiết bị của bạn.',connecting:'ĐANG KẾT NỐI',live:'ĐANG TRỰC TIẾP',offline:'MẤT KẾT NỐI',warning:'Không kết nối được dữ liệu Binance. Có thể mạng hoặc khu vực đang chặn luồng dữ liệu. Không hiển thị dữ liệu giả.',noTrades:'Chưa có giao dịch',buySide:'MUA',sellSide:'BÁN',ageSec:'giây trước',justNow:'vừa xong',chartSamples:'khung dữ liệu',trades:'GIAO DỊCH',emptyRow:'—',marketExplorer:'Khám phá thị trường Futures',marketExplorerHint:'Danh sách hợp đồng lấy từ Binance · dữ liệu chuyên sâu chỉ tải cho mã đang chọn',filterAll:'Tất cả',filterMetals:'Vàng / Kim loại',filterNew:'Niêm yết mới',filterFav:'★ Yêu thích',instruments:'MÃ HỢP ĐỒNG',markLast:'GIÁ CUỐI',change24:'24H %',loadingMarkets:'Đang tải danh sách hợp đồng Binance...',catalogConnecting:'Đang tải dữ liệu danh mục...',onlySelected:'DOM / TAPE chỉ cho mã đang chọn · tránh quá tải thiết bị',chooseMarket:'Đổi mã ↗',markPrice:'MARK PRICE',indexPrice:'INDEX PRICE',fundingRate:'FUNDING RATE',nextFunding:'FUNDING TIẾP THEO',openInterest:'OPEN INTEREST',volume24:'VOLUME 24H',liquidations:'Thanh lý gần đây',liquidationSubtitle:'Các sự kiện được Binance phát qua luồng công khai',noLiquidation:'Chưa nhận được sự kiện thanh lý',catalogFail:'Không tải được danh sách từ Binance. Kiểm tra mạng và thử tải lại.',noResults:'Không tìm thấy mã phù hợp. Dữ liệu chỉ từ các hợp đồng đang giao dịch.',contracts:'hợp đồng',pairs:'cặp',newTag:'MỚI',catalogOK:'danh mục đang giao dịch',catalogAvailable:'Danh sách từ Binance',catalogAge:'Danh sách tải cách đây',symbolMissing:'Mã đã chọn không còn giao dịch; tự chuyển sang mã hợp lệ.',marketClosed:'Thị trường này không có phiên hoặc dữ liệu hiện thời.'},
    en: {workstation:'Order Flow Workstation',settings:'Appearance',retry:'Retry',lastPrice:'LAST TRADED PRICE',spread:'BID/ASK SPREAD',midPrice:'MID PRICE',feedStatus:'LAST MARKET UPDATE',imbalance:'ORDER BOOK IMBALANCE',bidLiquidity:'Bid',askLiquidity:'Ask',buyVolume:'AGGRESSIVE BUY · 60 SEC',sellVolume:'AGGRESSIVE SELL · 60 SEC',tradeNotional:'Executed notional (USDT)',delta:'VOLUME DELTA · 60 SEC',deltaUnit:'Aggressive buy volume − sell volume',heatmapTitle:'Liquidity Heatmap',heatmapSubtitle:'Book over time · 20 levels per side',liquidity:'Resting liquidity',executions:'Executions',waitingData:'Waiting for live market data...',waitingHint:'Charts only appear when real Binance data is received.',bookTop:'TOP 20 · sourced from Binance',tradesTitle:'Recent Executions',tradesSubtitle:'Live aggregated trades · USDT notional',time:'TIME',side:'AGGRESSOR',price:'PRICE (USDT)',quantity:'QUANTITY',value:'NOTIONAL (USDT)',waitingTrades:'Waiting for live executions...',domTitle:'Order Book',domSubtitle:'Depth of Market · Market Depth',total:'TOTAL',sellers:'Sell limits',buyers:'Buy limits',dataIntegrity:'Data transparency',dataNote:'Public Level 2 data: only 20 bid/ask price levels per side. Not order-by-order Level 3 data and not hidden orders.',source:'Source',mode:'Mode',readOnly:'Read-only · no order entry',key:'API Key',notNeeded:'Not required',footnote:'Personal market research · Not a trading signal',appearance:'Customise workspace',theme:'Appearance theme',darkTheme:'Dark Pro',lightTheme:'Light',colors:'Chart colours',buyColor:'Buy side colour',sellColor:'Sell side colour',accentColor:'Accent colour',heatColor:'Heatmap colour',heatDensity:'Heatmap intensity',dim:'Dim',bright:'Bright',language:'Language / Ngôn ngữ',reset:'Reset colours to default',settingsSaved:'Settings are saved only in this device’s browser.',connecting:'CONNECTING',live:'LIVE DATA',offline:'DISCONNECTED',warning:'Unable to connect to Binance market data. Your network or region may block the feed. No synthetic data is shown.',noTrades:'No trades yet',buySide:'BUY',sellSide:'SELL',ageSec:'sec ago',justNow:'just now',chartSamples:'snapshots',trades:'TRADES',emptyRow:'—',marketExplorer:'Futures Market Explorer',marketExplorerHint:'All trading contracts from Binance · deep feeds only for the selected symbol',filterAll:'All',filterMetals:'Gold / Metals',filterNew:'New listings',filterFav:'★ Favourites',instruments:'CONTRACT',markLast:'LAST',change24:'24H %',loadingMarkets:'Loading live Binance contract directory...',catalogConnecting:'Loading instrument catalog...',onlySelected:'DOM / TAPE only for selected symbol · lightweight by design',chooseMarket:'Choose ↗',markPrice:'MARK PRICE',indexPrice:'INDEX PRICE',fundingRate:'FUNDING RATE',nextFunding:'NEXT FUNDING',openInterest:'OPEN INTEREST',volume24:'24H VOLUME',liquidations:'Recent liquidations',liquidationSubtitle:'Public liquidation events reported by Binance',noLiquidation:'No liquidation events received',catalogFail:'Could not load Binance symbol list. Check connectivity and retry.',noResults:'No matching symbol in the live trading catalog.',contracts:'contracts',pairs:'pairs',newTag:'NEW',catalogOK:'trading instruments',catalogAvailable:'Binance instrument directory',catalogAge:'Directory last loaded',symbolMissing:'Previous symbol is no longer tradable. Switched to an available symbol.',marketClosed:'This market is outside session or not emitting live data.'}
  };
  let cfg={...DEFAULTS};try{const saved=JSON.parse(localStorage.getItem('flow-terminal-preferences')||'{}');cfg={...cfg,...saved}}catch(_e){}
  if(!['um','cm','spot'].includes(cfg.mode))cfg.mode='um';if(!Array.isArray(cfg.favorites))cfg.favorites=[];if(!cfg.lastSymbols||typeof cfg.lastSymbols!=='object')cfg.lastSymbols={};
  let mode=cfg.mode,symbol=String(cfg.symbol||'BTCUSDT').toUpperCase(),selectedMeta=null,connection='connecting';
  const SOURCES={
    um:{name:'BINANCE USDⓈ-M FUTURES',short:'USDⓈ-M PERP',rest:'https://fapi.binance.com/fapi/v1/',publicWs:'wss://fstream.binance.com/public/stream?streams=',marketWs:'wss://fstream.binance.com/market/stream?streams='},
    cm:{name:'BINANCE COIN-M FUTURES',short:'COIN-M',rest:'https://dapi.binance.com/dapi/v1/',publicWs:'wss://dstream.binance.com/stream?streams=',marketWs:'wss://dstream.binance.com/stream?streams='},
    spot:{name:'BINANCE SPOT',short:'SPOT',rest:'https://data-api.binance.vision/api/v3/',publicWs:'wss://data-stream.binance.vision/stream?streams=',marketWs:'wss://data-stream.binance.vision/stream?streams='}
  };
  let sockets={depth:null,market:null,all:null},connectToken=0,catalogToken=0,reconnectTimeout=null,watchdogTimeout=null;
  let catalog=[],catalogCache={},catalogError=false,filteredCount=0,listLimit=120,activeFilter='all',listSearch='';
  let allTickers=new Map(),marketTickerSnapshot={},lastAllDataAt=0,catalogSymbols=new Set();
  let bids=[],asks=[],lastPrice=null,lastDepthAt=0,prevPrice=null,bookHistory=[],executionHistory=[],recentTrades=[],flowBuckets=new Map(),tradeCounter=0,seenTrade=false,liquidations=[];
  let seenAggIds=new Set(),seenAggQueue=[],lastTradeAt=0,feedGap=false,lastAggId=null,lastDepthSeq=null,localBook=null,reconnectAttempt=0,lastReconnectAt=0,depthHealth='SYNCING';
  let lastBookHistoryAt=0,renderNeeded=true,lastPaintAt=0,drawInitialized=false,lastCatalogAt=0;
  const shortNum = n => !Number.isFinite(n)?'—':Math.abs(n)>=1e9?(n/1e9).toFixed(2)+'B':Math.abs(n)>=1e6?(n/1e6).toFixed(2)+'M':Math.abs(n)>=1e3?(n/1e3).toFixed(2)+'K':n.toLocaleString('en-US',{maximumFractionDigits:2});
  const fmtPrice = n => Number.isFinite(n) ? n.toLocaleString('en-US',{minimumFractionDigits:n>=1?2:Math.min(6,n>=.1?4:n>=.01?5:6),maximumFractionDigits:n>=100?2:n>=1?4:n>=.01?6:9}) : '—';
  const fmtQty = n => Number.isFinite(n) ? n.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:5}) : '—';
  const t = key => (I18N[cfg.language]||I18N.vi)[key]||key;
  const css = name => getComputedStyle(document.body).getPropertyValue('--'+name).trim();
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const save=()=>{try{localStorage.setItem('flow-terminal-preferences',JSON.stringify(cfg))}catch(_e){}};
  const displayQuote=()=>mode==='cm'?'USD':(selectedMeta?.quoteAsset||'USDT');
  const activeContractKey=()=>mode+':'+symbol;
  const favKey=s=>mode+':'+s;
  const isFav=s=>cfg.favorites.includes(favKey(s));
  const notional=(p,q)=>mode==='cm' ? q*(Number(selectedMeta?.contractSize)||0) : p*q;
  function applyModeLabels(){
    const quote=displayQuote();$('top-source-label').textContent=SOURCES[mode].name+' / L2 · SYNC / 20';$('current-source').textContent=SOURCES[mode].name+' WebSocket';
    document.querySelectorAll('[data-i18n="price"]').forEach(e=>e.textContent=(cfg.language==='vi'?'GIÁ':'PRICE')+' ('+quote+')');
    document.querySelectorAll('[data-i18n="value"]').forEach(e=>e.textContent=(cfg.language==='vi'?'GIÁ TRỊ':'NOTIONAL')+' ('+quote+')');
    document.querySelectorAll('[data-i18n="tradeNotional"]').forEach(e=>e.textContent=(cfg.language==='vi'?'Giá trị giao dịch đã khớp':'Executed notional')+' ('+quote+')');
    $('futures-stats').hidden=mode==='spot';$('liquidation-panel').hidden=mode==='spot';
    $('market-mode').value=mode;$('symbol-search').placeholder=$('symbol-search').dataset['placeholder'+(cfg.language==='vi'?'Vi':'En')];
  }
  function applySettings(){document.querySelectorAll('[data-custom-vi]').forEach(el=>{el.textContent=el.dataset[cfg.language==='en'?'customEn':'customVi']||el.textContent});
    document.body.classList.toggle('theme-light',cfg.theme==='light');document.body.classList.toggle('theme-dark',cfg.theme!=='light');
    [['buy',cfg.buy],['sell',cfg.sell],['accent',cfg.accent],['heat',cfg.heat]].forEach(([k,v])=>document.documentElement.style.setProperty('--'+k,v));
    ['buy','sell','accent','heat'].forEach(k=>{const node=$('color-'+k);if(node)node.value=cfg[k]});
    $('heat-opacity').value=cfg.heatOpacity;$('heat-level').textContent=Math.round(cfg.heatOpacity*100)+'%';
    $('theme-dark').classList.toggle('selected',cfg.theme==='dark');$('theme-light').classList.toggle('selected',cfg.theme==='light');
    $('drawer-vi').classList.toggle('selected',cfg.language==='vi');$('drawer-en').classList.toggle('selected',cfg.language==='en');
    $('lang-btn').textContent=cfg.language==='vi'?'EN':'VI';document.documentElement.lang=cfg.language;
    document.querySelectorAll('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;if(I18N[cfg.language][key])el.textContent=t(key)});
    document.querySelectorAll('[data-window]').forEach(el=>el.classList.toggle('selected',Number(el.dataset.window)===cfg.windowSec));
    document.querySelectorAll('[data-filter]').forEach(el=>el.classList.toggle('selected',el.dataset.filter===activeFilter));
    applyModeLabels();$('connection-text').textContent=connection==='live'&&feedGap?(cfg.language==='vi'?'LIVE · THIẾU DỮ LIỆU':'LIVE · INCOMPLETE'):t(connection);updateWarning();renderNeeded=true;save();window.dispatchEvent(new CustomEvent('flow:config',{detail:{...cfg}}));
  }
  function setLanguage(lang){cfg.language=lang;applySettings();document.querySelectorAll('[data-custom-vi]').forEach(el=>{el.textContent=el.dataset[lang==='en'?'customEn':'customVi']||el.textContent});renderTrades();renderList();renderQuickPicks();updateCatalogStatus();renderLiquidations()}
  function openSettings(){$('drawer-mask').hidden=false;$('settings-drawer').classList.add('open');$('settings-drawer').setAttribute('aria-hidden','false');$('close-settings').focus()}
  function closeSettings(){$('drawer-mask').hidden=true;$('settings-drawer').classList.remove('open');$('settings-drawer').setAttribute('aria-hidden','true');$('settings-btn').focus()}
  function setConnection(next){connection=next;$('connection-pill').className='connection-pill '+(next==='live'&&feedGap?'connecting':next);$('connection-text').textContent=next==='live'&&feedGap?(cfg.language==='vi'?'LIVE · THIẾU DỮ LIỆU':'LIVE · INCOMPLETE'):t(next);updateWarning();window.dispatchEvent(new CustomEvent('flow:connection',{detail:{mode,symbol,status:next,feedGap}}))}
  function updateWarning(){const failed=connection==='offline' || catalogError;$('warning').hidden=!failed;$('warning-message').textContent=catalogError?t('catalogFail'):t('warning')}
  function resetMarket(preserveIntegrity=false){
    if(!preserveIntegrity){seenAggIds.clear();seenAggQueue=[];lastAggId=null;feedGap=false;}lastTradeAt=0;lastDepthSeq=null;localBook=null;depthHealth='SYNCING';if(!preserveIntegrity)reconnectAttempt=0;
    bids=[];asks=[];lastPrice=null;prevPrice=null;lastDepthAt=0;bookHistory=[];executionHistory=[];recentTrades=[];flowBuckets.clear();tradeCounter=0;seenTrade=false;lastBookHistoryAt=0;liquidations=[];
    ['last-price','spread','mid-price','data-age','imbalance-value','buy-volume','sell-volume','delta-value','bid-share','ask-share','dom-middle','dom-spread','mark-price','index-price','funding-rate','funding-next','open-interest','volume-24h'].forEach(id=>$(id).textContent='—');
    $('split-buy').style.width='50%';$('split-sell').style.width='50%';$('heatmap-empty').hidden=false;renderBook();renderTrades();renderLiquidations();renderNeeded=true;
  }
  function closeSocket(key){const ws=sockets[key];if(ws){ws.onmessage=ws.onerror=ws.onopen=ws.onclose=null;try{ws.close(1000,'switch')}catch(_e){}}sockets[key]=null}
  function closeSelected(){++connectToken;localBook=null;depthHealth='SYNCING';clearTimeout(reconnectTimeout);clearTimeout(watchdogTimeout);closeSocket('depth');closeSocket('market')}
  function stopAll(){closeSelected();closeSocket('all')}
  async function getJson(url,timeout=12000){window.FLOW_DATA.restGuard(url);const ctl=new AbortController();const id=setTimeout(()=>ctl.abort(),timeout);try{const res=await fetch(url,{signal:ctl.signal,cache:'no-store'});if(!res.ok){const wait=window.FLOW_DATA.observeRest(url,res);const err=Error('HTTP '+res.status);err.status=res.status;err.retryAfter=Math.ceil(wait/1000);throw err;}return await res.json()}finally{clearTimeout(id)}}
  function isTradeable(s){return (mode==='spot'?s.status:s.contractStatus||s.status)==='TRADING'}
  function toMeta(s){return {symbol:s.symbol,baseAsset:s.baseAsset||s.pair||'',quoteAsset:s.quoteAsset||'USD',contractType:s.contractType||'SPOT',onboardDate:Number(s.onboardDate||s.listingDate||0),contractSize:Number(s.contractSize||0),pair:s.pair||'',filters:s.filters||[],deliveryDate:Number(s.deliveryDate||0),...window.FLOW_DATA.instrument(s)}}
  const newListing=s=>s.onboardDate>0&&Date.now()-s.onboardDate<=30*86400000;
  const isMetals=s=>/^(XAU|XAG|XPT|XPD|GOLD|SILVER|PAXG|XAUT)/i.test(s.symbol);
  function updateCatalogStatus(){const node=$('catalog-status');node.className=catalogError?'failed':catalog.length?'ok':'';node.textContent=catalogError?t('catalogFail'):catalog.length?`${catalog.length} ${t(mode==='spot'?'pairs':'contracts')} · ${t('catalogAvailable')}`:t('catalogConnecting')}
  function normalizeTicker(x){return {last:Number(x.c??x.lastPrice),open:Number(x.o??x.openPrice),quoteVolume:mode==='cm'?NaN:Number(x.q??x.quoteVolume),change:Number.isFinite(Number(x.P??x.priceChangePercent))?Number(x.P??x.priceChangePercent):NaN,time:Number(x.E??x.closeTime??Date.now())}}
  function updateTicker(x){const code=String(x.s||x.symbol||'');if(!catalogSymbols.has(code)||!window.FLOW_DATA.matching(mode,code,x))return;const v=normalizeTicker(x);if(!Number.isFinite(v.change)&&Number.isFinite(v.open)&&v.open>0&&Number.isFinite(v.last)){v.change=(v.last/v.open-1)*100}if(!Number.isFinite(v.last)||v.last<=0)return;allTickers.set(code,v);if(code===symbol){if(!seenTrade){lastPrice=v.last;$('last-price').textContent=fmtPrice(lastPrice)}$('volume-24h').textContent=shortNum(v.quoteVolume)+' '+displayQuote()}}
  async function seedTickers(token){const cfgSrc=SOURCES[mode];const m=mode;
    try{const data=await getJson(cfgSrc.rest+'ticker/24hr',18000);if(token!==catalogToken||m!==mode)return;for(const item of Array.isArray(data)?data:[]){if(item?.symbol)updateTicker(item)}renderList();}
    catch(_e){/* All market stream will fill values as they change. */}
  }
  function renderQuickPicks(){
    const picks=(mode==='cm'?['BTCUSD_PERP','ETHUSD_PERP']:['BTCUSDT','ETHUSDT','QQQUSDT','SPYUSDT','XAUUSDT','XAGUSDT','AAPLUSDT','TSMUSDT','OGUSDT','OPGUSDT']).filter(x=>catalog.some(s=>s.symbol===x));
    $('quick-picks').innerHTML=picks.map(x=>`<button type="button" data-quick="${esc(x)}" class="${x===symbol?'selected':''}">${isMetals({symbol:x})?'◆ ':''}${esc(x)}</button>`).join('');
    $('quick-picks').querySelectorAll('[data-quick]').forEach(btn=>btn.addEventListener('click',()=>selectSymbol(btn.dataset.quick)));
  }
  function getFiltered(){let items=catalog.filter(s=>{
      if(listSearch&&!s.symbol.toLowerCase().includes(listSearch)&&!s.baseAsset.toLowerCase().includes(listSearch)&&!(s.alias||'').toLowerCase().includes(listSearch))return false;
      if(activeFilter==='usdt'&&!s.symbol.endsWith('USDT'))return false;if(activeFilter==='usdc'&&!s.symbol.endsWith('USDC'))return false;
      if(activeFilter==='metals'&&!isMetals(s)&&s.category!=='metals')return false;if(activeFilter==='index'&&s.category!=='index')return false;if(activeFilter==='tradfi'&&!['index','tradfi','metals'].includes(s.category))return false;if(activeFilter==='new'&&!newListing(s))return false;
      if(activeFilter==='favorites'&&!isFav(s.symbol))return false;return true;
    });
    const pin=x=>x.symbol===symbol?-1:((x.symbol==='BTCUSDT'||x.symbol==='BTCUSD_PERP')?0:((x.symbol==='ETHUSDT'||x.symbol==='ETHUSD_PERP')?1:isMetals(x)?2:3));
    items.sort((a,b)=>activeFilter==='new' ? b.onboardDate-a.onboardDate : (pin(a)-pin(b) || (allTickers.get(b.symbol)?.quoteVolume||0)-(allTickers.get(a.symbol)?.quoteVolume||0) || a.symbol.localeCompare(b.symbol)));
    return items;
  }
  function renderList(preserveScroll=true){const el=$('market-list');const top=preserveScroll?el.scrollTop:0;
    if(catalogError){el.innerHTML=`<div class="catalog-wait">${esc(t('catalogFail'))}</div>`;return}
    if(!catalog.length){el.innerHTML=`<div class="catalog-wait">${esc(t('loadingMarkets'))}</div>`;return}
    const filtered=getFiltered();filteredCount=filtered.length;$('market-count').textContent=filtered.length+'/'+catalog.length;
    if(!filtered.length){el.innerHTML=`<div class="catalog-wait">${esc(t('noResults'))}</div>`;return}
    el.innerHTML=filtered.slice(0,listLimit).map(s=>{
      const tick=allTickers.get(s.symbol),change=tick?.change,hasChange=Number.isFinite(change),isNew=newListing(s);
      return `<div class="market-row ${s.symbol===symbol?'active':''}" role="button" tabindex="0" data-market-symbol="${esc(s.symbol)}" aria-label="${esc(s.symbol)}"><span class="market-code">${esc(s.symbol)}${isNew?`<i>${t('newTag')}</i>`:''}</span><span class="market-last">${tick&&Number.isFinite(tick.last)?fmtPrice(tick.last):'—'}</span><span class="market-change ${!hasChange?'neutral':change>=0?'positive':'negative'}">${hasChange?(change>0?'+':'')+change.toFixed(2)+'%':'—'}</span><button class="fav-symbol ${isFav(s.symbol)?'active':''}" type="button" data-fav="${esc(s.symbol)}" aria-label="Favourite ${esc(s.symbol)}">${isFav(s.symbol)?'★':'☆'}</button></div>`;
    }).join('');el.scrollTop=top;
    el.querySelectorAll('[data-market-symbol]').forEach(row=>{row.addEventListener('click',ev=>{if(ev.target.closest('[data-fav]'))return;selectSymbol(row.dataset.marketSymbol)});row.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target===row)selectSymbol(row.dataset.marketSymbol)})});
    el.querySelectorAll('[data-fav]').forEach(btn=>btn.addEventListener('click',ev=>{ev.stopPropagation();const k=favKey(btn.dataset.fav);cfg.favorites=cfg.favorites.includes(k)?cfg.favorites.filter(x=>x!==k):[...cfg.favorites,k];save();renderList()}));
  }
  function refreshVisiblePrices(){for(const el of $('market-list').querySelectorAll('[data-market-symbol]')){const tick=allTickers.get(el.dataset.marketSymbol);if(!tick)continue;
    el.querySelector('.market-last').textContent=fmtPrice(tick.last);const ch=el.querySelector('.market-change');ch.textContent=Number.isFinite(tick.change)?(tick.change>0?'+':'')+tick.change.toFixed(2)+'%':'—';ch.className='market-change '+(!Number.isFinite(tick.change)?'neutral':tick.change>=0?'positive':'negative')}
  }
  function updateSelectionUI(){
    const m=selectedMeta;if(!m)return;const base=m.baseAsset||symbol.replace(/USDT|USDC|BUSD|USD_PERP$/,'');
    $('market-name').textContent=m.alias|| (base==='XAU'?'Gold · XAU':base==='XAG'?'Silver · XAG':base==='BTC'?'Bitcoin':base==='ETH'?'Ethereum':base||symbol);
    const md=$('v6-instrument-meta');if(md)md.textContent=[m.contractType,m.alias?'Reference / ETF':m.underlying,m.deliveryDate&&m.contractType!=='PERPETUAL'?new Date(m.deliveryDate).toISOString().slice(0,10):'',m.filters.find(f=>f.filterType==='PRICE_FILTER')?.tickSize?'Tick '+m.filters.find(f=>f.filterType==='PRICE_FILTER').tickSize:'',mode==='cm'?'USD × '+m.contractSize:m.quoteAsset].filter(Boolean).join(' · ');
    $('pair-text').textContent=symbol;$('coin-icon').textContent=base==='BTC'?'₿':base==='ETH'?'Ξ':base==='XAU'?'Au':base==='XAG'?'Ag':'◈';
    $('coin-icon').style.cssText=isMetals(m)?'color:#ffd076;background:#f6ac3520;border-color:#f6ac3560':base==='ETH'?'color:#a9b6e6;background:#7886cf25;border-color:#7886cf50':'';
    $('contract-kind').textContent=mode==='spot'?'SPOT':m.contractType==='PERPETUAL'?'PERP · '+SOURCES[mode].short:SOURCES[mode].short+' · '+m.contractType;
    applyModeLabels();renderQuickPicks();renderList();
  }
  function selectSymbol(next){next=String(next).toUpperCase();const newMeta=catalog.find(s=>s.symbol===next);if(!newMeta)return;
    symbol=next;selectedMeta=newMeta;cfg.symbol=next;cfg.lastSymbols[mode]=next;save();closeSelected();resetMarket();updateSelectionUI();window.dispatchEvent(new CustomEvent('flow:selection',{detail:{mode,symbol,tickSize:Number(selectedMeta?.filters?.find(f=>f.filterType==='PRICE_FILTER')?.tickSize)||0}}));connectSelected();loadOpenInterest();
  }
  function safePickSymbol(){const previous=String(cfg.lastSymbols[mode]||cfg.symbol||'');const wanted=[previous,mode==='cm'?'BTCUSD_PERP':'BTCUSDT',mode==='cm'?'ETHUSD_PERP':'XAUUSDT'];const s=wanted.map(c=>catalog.find(x=>x.symbol===c)).find(Boolean)||catalog[0];return s?.symbol||null}
  async function refreshCatalogInPlace(){
    if(!catalog.length)return bootstrapMarket(true);
    const expectedMode=mode,token=catalogToken;lastCatalogAt=Date.now();
    try{const raw=await getJson(SOURCES[mode].rest+'exchangeInfo');if(token!==catalogToken||expectedMode!==mode)return;
      const updated=(Array.isArray(raw?.symbols)?raw.symbols:[]).filter(isTradeable).map(toMeta);
      if(!updated.length)return;
      catalog=updated;catalogSymbols=new Set(updated.map(x=>x.symbol));catalogCache[mode]={data:raw,time:Date.now()};
      if(!catalogSymbols.has(symbol)){const fallback=(mode==='cm'?'BTCUSD_PERP':'BTCUSDT');selectSymbol(catalogSymbols.has(fallback)?fallback:catalog[0].symbol)}
      else{selectedMeta=catalog.find(x=>x.symbol===symbol);updateSelectionUI()}
      updateCatalogStatus();renderList();
    }catch(_e){/* Keep last verified trading catalog; do not erase live DOM on a refresh failure. */}
  }
  async function bootstrapMarket(force=false){stopAll();resetMarket();catalogError=false;catalog=[];catalogSymbols.clear();selectedMeta=null;allTickers.clear();lastAllDataAt=0;listLimit=120;setConnection('connecting');updateCatalogStatus();renderList(false);$('market-mode').value=mode;
    const token=++catalogToken;let raw;
    try{if(catalogCache[mode]&&!force&&Date.now()-catalogCache[mode].time<10*60*1000){raw=catalogCache[mode].data}else{raw=await getJson(SOURCES[mode].rest+'exchangeInfo');if(token!==catalogToken)return;catalogCache[mode]={data:raw,time:Date.now()}}}
    catch(_e){if(token!==catalogToken)return;catalogError=true;setConnection('offline');updateCatalogStatus();renderList(false);return}
    if(token!==catalogToken)return;
    catalog=(Array.isArray(raw?.symbols)?raw.symbols:[]).filter(isTradeable).map(toMeta);catalogSymbols=new Set(catalog.map(s=>s.symbol));
    if(!catalog.length){catalogError=true;setConnection('offline');renderList(false);updateCatalogStatus();return}
    lastCatalogAt=Date.now();const next=safePickSymbol();symbol=next;selectedMeta=catalog.find(x=>x.symbol===next);cfg.symbol=symbol;cfg.lastSymbols[mode]=symbol;cfg.mode=mode;save();
    updateCatalogStatus();renderList(false);updateSelectionUI();window.dispatchEvent(new CustomEvent('flow:selection',{detail:{mode,symbol,tickSize:Number(selectedMeta?.filters?.find(f=>f.filterType==='PRICE_FILTER')?.tickSize)||0}}));startAllTickers(token);connectSelected();seedTickers(token);loadOpenInterest();
  }
  function startAllTickers(token){closeSocket('all');const url=SOURCES[mode].marketWs+'!miniTicker@arr';let ws;
    try{ws=new WebSocket(url)}catch(_e){return};sockets.all=ws;
    ws.onmessage=event=>{if(token!==catalogToken)return;let payload;try{payload=JSON.parse(event.data)}catch(_e){return};const updates=payload.data??payload; if(!Array.isArray(updates))return;for(const item of updates){if(item?.s)updateTicker(item)}lastAllDataAt=Date.now();};
    ws.onclose=()=>{if(token!==catalogToken)return;setTimeout(()=>{if(token===catalogToken && (!sockets.all||sockets.all.readyState!==WebSocket.OPEN))startAllTickers(token)},4500)};
    ws.onerror=()=>{};
  }
  function scheduleReconnect(token,reason='reconnect',minDelay=0){if(token!==connectToken)return;++connectToken;const retryToken=connectToken;feedGap=true;depthHealth='INCOMPLETE';window.dispatchEvent(new CustomEvent('flow:gap',{detail:{mode,symbol,reason,time:Date.now()}}));clearTimeout(watchdogTimeout);clearTimeout(reconnectTimeout);closeSocket('depth');closeSocket('market');resetMarket(true);setConnection('offline');depthHealth='INCOMPLETE';const delay=Math.max(minDelay,Math.min(120000,2000*2**Math.min(reconnectAttempt++,6)));reconnectTimeout=setTimeout(()=>{if(retryToken===connectToken&&selectedMeta)connectSelected()},delay)}
  function connectSelected(){if(!selectedMeta)return;closeSelected();const token=++connectToken;let gotDepth=false;setConnection('connecting');
    const sym=symbol.toLowerCase();const src=SOURCES[mode];const selectedMode=mode,selectedSymbol=symbol;const depthUrl=src.publicWs+sym+'@depth@100ms';const book=localBook=new window.FLOW_DATA.Book(mode,symbol);depthHealth='SYNCING';
    const streams=[sym+'@aggTrade'];if(mode!=='spot')streams.push(sym+'@markPrice@1s',sym+'@forceOrder');const marketUrl=src.marketWs+streams.join('/');
    let depth,market;try{depth=new WebSocket(depthUrl);market=new WebSocket(marketUrl)}catch(_e){try{depth?.close()}catch{}try{market?.close()}catch{}scheduleReconnect(token);return}
    sockets.depth=depth;sockets.market=market;
    watchdogTimeout=setTimeout(()=>{if(token===connectToken&&!gotDepth)scheduleReconnect(token,'snapshot timeout')},22000);
    function publish(){
      if(token!==connectToken||book.state!=='LIVE')return;
      const v=book.top(20);if(!v.bids.length||!v.asks.length){scheduleReconnect(token,'empty book');return;}
      bids=v.bids;asks=v.asks;lastDepthAt=Date.now();depthHealth='LIVE';gotDepth=true;clearTimeout(watchdogTimeout);
      if(lastTradeAt){if(connection!=='live')setConnection('live');if(Date.now()-lastReconnectAt>30000)reconnectAttempt=0;}
      $('heatmap-empty').hidden=true;
      window.dispatchEvent(new CustomEvent('flow:depth',{detail:{mode,symbol,time:v.exchangeTime||v.receiveTime,receiveTime:v.receiveTime,exchangeTime:v.exchangeTime,sequence:v.sequence,knownBidLevels:v.knownBidLevels,knownAskLevels:v.knownAskLevels,bids,asks}}));
      if(lastDepthAt-lastBookHistoryAt>=350){bookHistory.push({time:lastDepthAt,bids:bids.map(x=>({...x})),asks:asks.map(x=>({...x}))});if(bookHistory.length>700)bookHistory.shift();lastBookHistoryAt=lastDepthAt}renderNeeded=true;
    }
    lastReconnectAt=Date.now();
    depth.onopen=async()=>{try{const raw=await getJson(src.rest+'depth?symbol='+encodeURIComponent(selectedSymbol)+'&limit=1000',15000);if(token!==connectToken||mode!==selectedMode||symbol!==selectedSymbol)return;const result=book.snapshot(raw);if(result.status==='gap')scheduleReconnect(token,result.reason);else if(result.status==='live')publish();}catch(e){if(token===connectToken)scheduleReconnect(token,'snapshot REST failed',e.status===418?Math.max(120000,(e.retryAfter||0)*1000):e.status===429?Math.max(60000,(e.retryAfter||0)*1000):0);}};
    depth.onmessage=e=>{if(token!==connectToken)return;let data;try{data=JSON.parse(e.data)}catch(_e){scheduleReconnect(token,'invalid depth payload');return;}const d=data.data||data;const result=book.push(d,Date.now());if(result.status==='gap'){scheduleReconnect(token,result.reason);return;}if(result.status==='live')publish();};
    depth.onclose=()=>{if(token===connectToken)scheduleReconnect(token)};depth.onerror=()=>{};
    market.onmessage=e=>{if(token!==connectToken)return;let outer;try{outer=JSON.parse(e.data)}catch(_e){return}const d=outer.data||outer;if(!window.FLOW_DATA.matching(mode,symbol,d)||d.o?.s&&d.o.s!==symbol)return;
      if(d.e==='aggTrade'){const norm=window.FLOW_DATA.normalizeTrade(mode,symbol,d);if(!norm){feedGap=true;window.dispatchEvent(new CustomEvent('flow:gap',{detail:{mode,symbol,reason:'invalid trade',time:Date.now()}}));return;}const {p,q,time:stamp,sell}=norm;
        const id=Number(d.a);if(Number.isSafeInteger(id)){if(seenAggIds.has(id)||lastAggId!==null&&id<lastAggId){if(!seenAggIds.has(id)){feedGap=true;window.dispatchEvent(new CustomEvent('flow:gap',{detail:{mode,symbol,reason:'late aggregate ID',time:stamp}}));}return;}if(lastAggId!==null&&id>lastAggId+1){feedGap=true;window.dispatchEvent(new CustomEvent('flow:gap',{detail:{mode,symbol,reason:'aggregate id discontinuity',time:stamp}}));}if(connection==='live'&&feedGap)setConnection('live');lastAggId=Math.max(lastAggId??id,id);seenAggIds.add(id);seenAggQueue.push(id);if(seenAggQueue.length>20000)seenAggIds.delete(seenAggQueue.shift());}lastTradeAt=Date.now();if(gotDepth&&connection!=='live')setConnection('live');
        prevPrice=lastPrice;lastPrice=p;seenTrade=true;tradeCounter++;const trade={...norm,n:notional(p,q)};window.dispatchEvent(new CustomEvent('flow:trade',{detail:{mode,symbol,...trade}}));
        recentTrades.unshift(trade);if(recentTrades.length>32)recentTrades.length=32;
        const sec=Math.floor(stamp/1000),entry=flowBuckets.get(sec)||{buyQ:0,sellQ:0,buyN:0,sellN:0};if(sell){entry.sellQ+=q;entry.sellN+=trade.n}else{entry.buyQ+=q;entry.buyN+=trade.n}flowBuckets.set(sec,entry);
        if(trade.n>=1500 || tradeCounter%5===0){executionHistory.push(trade);if(executionHistory.length>3000)executionHistory.splice(0,executionHistory.length-3000)}renderNeeded=true;
      } else if(d.e==='markPriceUpdate'){
        const price=Number(d.p),index=Number(d.i),fund=Number(d.r),next=Number(d.T);
        $('mark-price').textContent=Number.isFinite(price)&&price>0?fmtPrice(price):'—';$('index-price').textContent=Number.isFinite(index)&&index>0?fmtPrice(index):'—';
        $('funding-rate').textContent=d.r!==undefined&&Number.isFinite(fund)?(fund*100).toFixed(4)+'%':'—';$('funding-rate').style.color=Number.isFinite(fund)?fund>0?css('sell'):fund<0?css('buy'):css('text'):css('text');
        $('funding-next').textContent=Number.isFinite(next)&&next>Date.now()?new Date(next).toLocaleTimeString(cfg.language==='vi'?'vi-VN':'en-GB',{hour:'2-digit',minute:'2-digit'}):'—';
      } else if(d.e==='forceOrder'&&d.o){const o=d.o,p=Number(o.ap)>0?Number(o.ap):Number(o.p),q=Number(o.z);if(!Number.isFinite(p)||!Number.isFinite(q)||p<=0||q<=0)return;const item={p,q,side:o.S||'',n:notional(p,q),time:Number(o.T||Date.now())};liquidations.unshift(item);liquidations.length=Math.min(8,liquidations.length);window.dispatchEvent(new CustomEvent('flow:liquidation',{detail:{mode,symbol,...item}}));renderLiquidations()}
    };
    market.onclose=()=>{if(token===connectToken)scheduleReconnect(token)};market.onerror=()=>{};
  }
  function renderLiquidations(){const el=$('liquidation-events');if(!liquidations.length){el.innerHTML='<span>'+esc(t('noLiquidation'))+'</span>';return}
    el.innerHTML=liquidations.map(o=>`<div class="liquidation-event ${o.side==='SELL'?'sell':'buy'}"><span>${new Date(o.time).toLocaleTimeString(cfg.language==='vi'?'vi-VN':'en-GB',{hour12:false})} · ${esc(o.side)}</span><strong>${shortNum(o.n)} ${esc(displayQuote())}</strong></div>`).join('');
  }
  async function loadOpenInterest(){if(!selectedMeta||mode==='spot')return;const token=connectToken,market=mode,sym=symbol;
    try{const url=SOURCES[mode].rest+'openInterest?symbol='+encodeURIComponent(sym);const d=await getJson(url,12000);if(token!==connectToken||market!==mode||sym!==symbol)return;const qty=Number(d.openInterest);$('open-interest').textContent=Number.isFinite(qty)?shortNum(qty)+(mode==='cm'?' ct':' '+(selectedMeta.baseAsset||'')):'—'}catch(_e){if(token===connectToken)$('open-interest').textContent='—'}
  }
  const normalizeSide = levels => levels.filter(x=>Array.isArray(x)&&x.length>=2).map(([p,q])=>({p:Number(p),q:Number(q)})).filter(x=>Number.isFinite(x.p)&&Number.isFinite(x.q)&&x.p>0&&x.q>0);
  function renderBook(){
    if(!bids.length||!asks.length){const skeleton=Array.from({length:12},()=>'<div class="dom-row loading"><span>—</span><span>—</span><span>—</span></div>').join('');$('asks-book').innerHTML=skeleton;$('bids-book').innerHTML=skeleton;return}
    const maxQ=Math.max(...bids.map(x=>x.q),...asks.map(x=>x.q),.000001);
    function rows(list,isAsk){let cumulative=0;const ordered=list.slice(0,12).map(x=>({...x,total:(cumulative+=x.q)}));if(isAsk)ordered.reverse();return ordered.map(o=>`<div class="dom-row ${isAsk?'ask':'bid'}"><span class="book-fill" style="width:${Math.max(1,o.q/maxQ*100).toFixed(1)}%"></span><span class="book-price">${fmtPrice(o.p)}</span><span>${fmtQty(o.q)}</span><span>${fmtQty(o.total)}</span></div>`).join('')}
    $('asks-book').innerHTML=rows(asks,true);$('bids-book').innerHTML=rows(bids,false);
    const mid=(bids[0].p+asks[0].p)/2;$('dom-middle').textContent=fmtPrice(mid);$('dom-spread').textContent=fmtPrice(asks[0].p-bids[0].p);
  }
  function renderTrades(){
    const body=$('trades-body');if(!recentTrades.length){body.innerHTML=`<tr class="empty-row"><td colspan="5">${esc(t('waitingTrades'))}</td></tr>`;return}
    body.innerHTML=recentTrades.slice(0,19).map(x=>`<tr><td>${new Date(x.time).toLocaleTimeString(cfg.language==='vi'?'vi-VN':'en-GB',{hour12:false})}</td><td class="side-cell ${x.sell?'sell':'buy'}">${t(x.sell?'sellSide':'buySide')}</td><td>${fmtPrice(x.p)}</td><td>${fmtQty(x.q)}</td><td>${shortNum(x.n)}</td></tr>`).join('');
    $('trade-count').textContent=tradeCounter.toLocaleString('en-US')+' '+t('trades');
  }
  function renderStats(){
    if(!bids.length||!asks.length)return;
    const bidQ=bids.reduce((s,x)=>s+x.q,0),askQ=asks.reduce((s,x)=>s+x.q,0),imbalance=100*bidQ/(bidQ+askQ);
    $('imbalance-value').textContent=imbalance.toFixed(1)+'%';$('imbalance-value').style.color=imbalance>=50?css('buy'):css('sell');
    $('bid-share').textContent=imbalance.toFixed(1)+'%';$('ask-share').textContent=(100-imbalance).toFixed(1)+'%';
    $('split-buy').style.width=imbalance.toFixed(2)+'%';$('split-sell').style.width=(100-imbalance).toFixed(2)+'%';
    const mid=(bids[0].p+asks[0].p)/2;
    $('mid-price').textContent=fmtPrice(mid);$('spread').textContent=fmtPrice(asks[0].p-bids[0].p)+' '+displayQuote();
    if(lastPrice!==null){$('last-price').textContent=fmtPrice(lastPrice);$('last-price').style.color=prevPrice===null?css('text'):lastPrice>prevPrice?css('buy'):lastPrice<prevPrice?css('sell'):css('text')}
    const boundary=Math.floor((Date.now()-60000)/1000);let bq=0,sq=0,bn=0,sn=0;
    for(const [sec,b] of flowBuckets){if(sec<boundary){flowBuckets.delete(sec);continue}bq+=b.buyQ;sq+=b.sellQ;bn+=b.buyN;sn+=b.sellN}
    if(seenTrade){$('buy-volume').textContent=shortNum(bn);$('sell-volume').textContent=shortNum(sn);$('delta-value').textContent=(bq-sq>0?'+':'')+fmtQty(bq-sq)+' '+(mode==='cm'?'contracts':(selectedMeta?.baseAsset||symbol.replace(/USDT|USDC$/i,'')));$('delta-value').style.color=bq>=sq?css('buy'):css('sell')}
  }
  const c=$('heatmap-canvas'),ctx=c.getContext('2d',{alpha:false});
  function rgba(hex,alpha){const m=/^#([0-9a-f]{6})$/i.exec(hex);if(!m)return `rgba(255,170,50,${alpha})`;const v=m[1];return `rgba(${parseInt(v.slice(0,2),16)},${parseInt(v.slice(2,4),16)},${parseInt(v.slice(4,6),16)},${alpha})`}
  function draw(){
    if(!ctx)return;
    const rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(c.width!==pw||c.height!==ph){c.width=pw;c.height=ph}ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle=css('bg');ctx.fillRect(0,0,w,h);
    const plot={l:14,t:16,r:w-77,b:h-29};if(plot.r<=plot.l+30)return;
    const phh=plot.b-plot.t, pww=plot.r-plot.l,now=Date.now(),start=now-cfg.windowSec*1000;
    ctx.font='10px ui-monospace, Menlo, Consolas, monospace';ctx.lineWidth=1;
    // Faint time grid; the time axis is true elapsed time, not arbitrary columns.
    const ticks=cfg.windowSec<=30?5:cfg.windowSec<=60?10:30;
    for(let s=0;s<=cfg.windowSec;s+=ticks){const x=plot.r-s/cfg.windowSec*pww;ctx.strokeStyle=css('line-soft');ctx.beginPath();ctx.moveTo(x,plot.t);ctx.lineTo(x,plot.b);ctx.stroke();ctx.fillStyle=css('muted');const label=s===0?'NOW':'-'+s+'s';ctx.fillText(label,Math.max(plot.l,x-15),h-10)}
    if(!bookHistory.length){drawInitialized=true;return}
    const mostRecent=bookHistory[bookHistory.length-1];
    const all=[...mostRecent.bids,...mostRecent.asks];let bottom=Math.min(...all.map(x=>x.p)),top=Math.max(...all.map(x=>x.p));
    const span=Math.max(top-bottom,mostRecent.asks[0].p*.000005);
    bottom-=span*.12;top+=span*.12;
    function y(p){return plot.t+(top-p)/(top-bottom)*phh}
    for(let i=0;i<=6;i++){const yy=plot.t+phh*i/6;ctx.strokeStyle=css('line-soft');ctx.beginPath();ctx.moveTo(plot.l,yy);ctx.lineTo(plot.r,yy);ctx.stroke();ctx.fillStyle=css('muted');ctx.fillText(fmtPrice(top-(top-bottom)*i/6),plot.r+5,yy+3)}
    const active=bookHistory.filter(x=>x.time>=start);if(!active.length){drawInitialized=true;return}
    let maxQ=0;for(const snap of active.slice(-450)){for(const z of snap.bids)maxQ=Math.max(maxQ,z.q);for(const z of snap.asks)maxQ=Math.max(maxQ,z.q)}maxQ=Math.max(1e-9,maxQ);
    const width=Math.max(2,pww/Math.max(1,cfg.windowSec*2.5));
    for(const snap of active){const x=plot.r-(now-snap.time)/(cfg.windowSec*1000)*pww;if(x<plot.l||x>plot.r)continue;
      for(const level of snap.bids.concat(snap.asks)){
        const yy=y(level.p);if(yy<plot.t||yy>plot.b)continue;
        const intensity=Math.min(1,Math.sqrt(level.q/maxQ));const alpha=Math.min(.93,(.07+intensity*.78)*cfg.heatOpacity);
        ctx.fillStyle=rgba(cfg.heat,alpha);ctx.fillRect(x,Math.max(plot.t,yy-2.7),width,5.4);
      }
    }
    for(const trade of executionHistory){if(trade.time<start)continue;const x=plot.r-(now-trade.time)/(cfg.windowSec*1000)*pww,yy=y(trade.p);if(x<plot.l||x>plot.r||yy<plot.t||yy>plot.b)continue;
      const r=Math.max(1.8,Math.min(10,Math.sqrt(trade.n/5000)*2.8));ctx.fillStyle=rgba(trade.sell?cfg.sell:cfg.buy,.74);ctx.beginPath();ctx.arc(x,yy,r,0,Math.PI*2);ctx.fill();
    }
    const mid=(mostRecent.bids[0].p+mostRecent.asks[0].p)/2,midY=y(mid);
    if(midY>plot.t&&midY<plot.b){ctx.strokeStyle=rgba(cfg.accent,.65);ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(plot.l,midY);ctx.lineTo(plot.r,midY);ctx.stroke();ctx.setLineDash([])}
    $('chart-meta').textContent=active.length.toLocaleString('en-US')+' '+t('chartSamples');drawInitialized=true;
  }
  function frame(ts){if(renderNeeded && ts-lastPaintAt>=190){renderBook();renderTrades();renderStats();draw();renderNeeded=false;lastPaintAt=ts}requestAnimationFrame(frame)}

  function wire(){
    const explorer=document.querySelector('.market-explorer');if(explorer){const heading=explorer.querySelector('.explorer-identity');if(heading)heading.addEventListener('click',()=>explorer.classList.toggle('is-collapsed'));}

    $('settings-btn').addEventListener('click',openSettings);$('sidebar-settings').addEventListener('click',openSettings);$('close-settings').addEventListener('click',closeSettings);$('drawer-mask').addEventListener('click',closeSettings);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('settings-drawer').classList.contains('open'))closeSettings()});
    $('lang-btn').addEventListener('click',()=>setLanguage(cfg.language==='vi'?'en':'vi'));
    $('drawer-vi').addEventListener('click',()=>setLanguage('vi'));$('drawer-en').addEventListener('click',()=>setLanguage('en'));
    $('theme-dark').addEventListener('click',()=>{cfg.theme='dark';applySettings()});$('theme-light').addEventListener('click',()=>{cfg.theme='light';applySettings()});
    ['buy','sell','accent','heat'].forEach(k=>$('color-'+k).addEventListener('input',e=>{cfg[k]=e.target.value;applySettings()}));
    $('heat-opacity').addEventListener('input',e=>{cfg.heatOpacity=Number(e.target.value);applySettings()});
    $('reset-settings').addEventListener('click',()=>{Object.assign(cfg,{buy:DEFAULTS.buy,sell:DEFAULTS.sell,accent:DEFAULTS.accent,heat:DEFAULTS.heat,heatOpacity:1});applySettings()});
    document.querySelectorAll('[data-window]').forEach(node=>node.addEventListener('click',()=>{cfg.windowSec=Number(node.dataset.window);applySettings()}));
    $('market-mode').addEventListener('change',e=>{mode=e.target.value;cfg.mode=mode;cfg.symbol=cfg.lastSymbols[mode]||(mode==='cm'?'BTCUSD_PERP':'BTCUSDT');activeFilter='all';$('symbol-search').value='';listSearch='';applySettings();bootstrapMarket()});
    $('symbol-search').addEventListener('input',e=>{listSearch=e.target.value.toLowerCase().trim();listLimit=120;renderList(false)});
    document.querySelectorAll('[data-filter]').forEach(node=>node.addEventListener('click',()=>{activeFilter=node.dataset.filter;listLimit=120;applySettings();renderList(false)}));
    $('market-list').addEventListener('scroll',()=>{const el=$('market-list');if(el.scrollTop+el.clientHeight>=el.scrollHeight-80&&listLimit<filteredCount){listLimit+=120;renderList()}});
    $('symbol-select').addEventListener('click',()=>{document.querySelector('.market-explorer')?.classList.remove('is-collapsed');document.querySelector('.market-explorer')?.scrollIntoView({behavior:'smooth',block:'start'});$('symbol-search').focus()});
    $('reload-symbols').addEventListener('click',()=>bootstrapMarket(true));
    $('retry-btn').addEventListener('click',()=>{if(catalogError)return bootstrapMarket(true);if(selectedMeta){feedGap=true;window.dispatchEvent(new CustomEvent('flow:gap',{detail:{mode,symbol,reason:'manual reconnect',time:Date.now()}}));resetMarket(true);connectSelected();}});
    window.addEventListener('resize',()=>{renderNeeded=true});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&selectedMeta&&connection==='offline')connectSelected();renderNeeded=true});
    if(window.ResizeObserver)new ResizeObserver(()=>{renderNeeded=true}).observe(c);
    setInterval(()=>{
      const qnode=$('feed-quality');if(qnode){const now=Date.now(),dAge=lastDepthAt?Math.floor((now-lastDepthAt)/1000):null,tAge=lastTradeAt?Math.floor((now-lastTradeAt)/1000):null;qnode.textContent=`L2 ${dAge!==null&&dAge>14?'STALE':depthHealth} ${dAge===null?'—':dAge+'s'} · Tape ${tAge===null?'—':tAge+'s'} · ${feedGap?(cfg.language==='vi'?'Có gián đoạn':'Gap possible'):(cfg.language==='vi'?'Chưa thấy gián đoạn':'No gap detected')}`;qnode.dataset.state=feedGap||dAge===null||dAge>14||tAge===null||tAge>30?'warn':'ok';}if(lastDepthAt){const age=Math.round((Date.now()-lastDepthAt)/1000);$('data-age').textContent=age===0?t('justNow'):age+' '+t('ageSec');if(connection==='live'&&(!lastTradeAt||Date.now()-lastTradeAt>30000))setConnection('connecting');if(age>14 && (connection==='live'||connection==='connecting'))scheduleReconnect(connectToken,'stale depth')}
      if(Date.now()-lastCatalogAt>15*60*1000 && lastCatalogAt&&!catalogError)refreshCatalogInPlace();
      refreshVisiblePrices();renderNeeded=true;
    },3000);
    setInterval(loadOpenInterest,60000);
    setInterval(()=>{if(lastAllDataAt&&Date.now()-lastAllDataAt>20000&&sockets.all?.readyState===WebSocket.OPEN){closeSocket('all');startAllTickers(catalogToken)}},15000);
  }
  wire();applySettings();resetMarket();bootstrapMarket();requestAnimationFrame(frame);
})();