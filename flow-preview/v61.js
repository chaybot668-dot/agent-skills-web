/* FLOW V6.1: tablet/mobile navigation. Presentation only: moves no data, opens no sockets, re-renders nothing.
   At <=1100px the watchlist rail and the intelligence rail become bottom sheets opened from a tab bar. */
(()=>{'use strict';
const mq=matchMedia('(max-width:1100px)');const market=document.querySelector('.instrument-rail'),insight=document.querySelector('.insight-rail');if(!market||!insight)return;
let lang=document.documentElement.lang==='en'?'en':'vi';const T={vi:{chart:'Biểu đồ',market:'Danh sách mã',insight:'Phân tích',close:'Đóng',nav:'Điều hướng chính'},en:{chart:'Chart',market:'Watchlist',insight:'Analysis',close:'Close',nav:'Main navigation'}};
const t=k=>T[lang][k];
const bar=document.createElement('nav');bar.className='v61-tabs';bar.setAttribute('aria-label',t('nav'));
const mk=(id,label)=>{const b=document.createElement('button');b.type='button';b.dataset.sheet=id;b.setAttribute('aria-expanded','false');b.textContent=label;return b};
const bChart=mk('chart',t('chart')),bMarket=mk('market',t('market')),bInsight=mk('insight',t('insight'));bChart.setAttribute('aria-expanded','true');bChart.setAttribute('aria-pressed','true');
bar.append(bChart,bMarket,bInsight);
const mask=document.createElement('div');mask.className='v61-mask';mask.hidden=true;
document.body.append(mask,bar);
market.id=market.id||'v61-sheet-market';insight.id=insight.id||'v61-sheet-insight';
let open=null,lastFocus=null;
const sheets={market:[market,bMarket],insight:[insight,bInsight]};
function set(name){
  if(name==='chart'||!mq.matches)name=null;
  if(name===open)return;
  const prev=open;open=name;
  for(const [k,[el,btn]] of Object.entries(sheets)){const on=k===name;document.body.classList.toggle('v61-sheet-'+k,on);btn.setAttribute('aria-expanded',String(on));el.setAttribute('role',on?'dialog':'');if(on)el.setAttribute('aria-label',t(k));else el.removeAttribute('aria-label')}
  bChart.setAttribute('aria-pressed',String(!name));bChart.setAttribute('aria-expanded',String(!name));mask.hidden=!name;
  if(name){lastFocus=document.activeElement;requestAnimationFrame(()=>{const f=sheets[name][0].querySelector('input,button,select,[tabindex]');(f||sheets[name][0]).focus?.({preventScroll:true})})}
  else if(prev&&lastFocus&&lastFocus.focus){lastFocus.focus({preventScroll:true});lastFocus=null}
}
bar.addEventListener('click',e=>{const b=e.target.closest('button[data-sheet]');if(!b)return;const id=b.dataset.sheet;set(id===open?'chart':id)});
mask.addEventListener('click',()=>set('chart'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();set('chart')}});
market.addEventListener('click',e=>{if(e.target.closest('[data-market-symbol]'))set('chart')});
mq.addEventListener('change',()=>{if(!mq.matches)set('chart')});
window.addEventListener('flow:config',e=>{lang=e.detail&&e.detail.language==='en'?'en':'vi';bar.setAttribute('aria-label',t('nav'));bChart.textContent=t('chart');bMarket.textContent=t('market');bInsight.textContent=t('insight');if(open)sheets[open][0].setAttribute('aria-label',t(open))});
window.__FLOW_V61__={open:()=>open,set};
})();
