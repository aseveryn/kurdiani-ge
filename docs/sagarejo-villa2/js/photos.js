// The photographs: one in each part of the text, the outdoor ones by day and in the evening. A click shows a picture over the whole window.
// Files come from model/brochure.py: pics/NAME-960.webp and pics/NAME-2400.webp, in the evening NAME-eve-…; it checks that EVE is right.
import {t} from './lang.js';
export const EVE=new Set(['front','brick','corner','terrace','loggia','gate','arrival','garden','vines','sauna','above','north']);
const mood=new Map(), file=(n,w)=>`pics/${n}${mood.get(n)?'-eve':''}-${w}.webp`, D3=['Открыть в 3D','Open in 3D','3D-ში გახსნა'];
const sw=n=>`<span class="sw" role="group" aria-label="${t(['Время дня','Time of day','დღის მონაკვეთი'])}">${[['День','Day','დღე'],['Вечер','Evening','საღამო']].map((w,k)=>`<button data-t="${k}" aria-pressed="${k===(mood.get(n)||0)}">${t(w)}</button>`).join('')}</span>`;
const press=(box,n)=>box.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.t===(mood.get(n)||0)));
export function figure(s,i){ const n=s.pic, go=`<button class="go" data-go="${i}">${t(D3)}</button>`;
  if(s.draw)return `<figure class="pic draw"><button class="im" data-go="${i}" aria-label="${t(D3)}"><img src="pics/${n}${t(['','_en','_ka'])}.webp" alt="" loading="lazy" width="1200" height="675"></button><div class="row">${go}</div></figure>`;
  if(!mood.has(n))mood.set(n,s.eve||0);
  return `<figure class="pic${EVE.has(n)?'':' one'}" data-n="${n}"><button class="im" data-photo="${i}" aria-label="${t(['Показать крупно','View large','გადიდება'])}: ${t(s.h)}"><img src="${file(n,960)}" alt="" loading="lazy" width="960" height="540"></button><div class="row">${go}${EVE.has(n)?sw(n):''}</div></figure>`; }
export function viewer(PARTS,pages,go){ const big=document.querySelector('#big'), im=big.querySelector('img'), pan=big.querySelector('.pan'), all=PARTS.map((s,i)=>i).filter(i=>!PARTS[i].draw); let at=0, from=0, ask=0;
  const small=n=>pages.querySelector(`[data-n="${n}"]`);
  async function show(same){ const s=PARTS[at], n=s.pic, me=++ask, x=pan.scrollLeft; im.src=file(n,960); im.alt=t(s.h); big.querySelector('p').textContent=t(s.h); const box=big.querySelector('.when'); box.innerHTML=EVE.has(n)?sw(n):''; pan.scrollLeft=same?x:(pan.scrollWidth-pan.clientWidth)/2;
    const f=file(n,2400), full=new Image(); full.src=f; try{await full.decode();}catch{return;} if(me===ask)im.src=f; }
  function turn(n,k){ mood.set(n,k); const f=small(n); if(!f)return; press(f,n); const i=f.querySelector('img'), next=new Image(), src=file(n,960); next.src=src; next.decode().catch(()=>{}).then(()=>{ if(file(n,960)===src)i.src=src; }); }
  const move=d=>{ at=all[(all.indexOf(at)+d+all.length)%all.length]; show(); };
  big.onclick=e=>{ const b=e.target.closest('button'); if(!b)return; if(b.dataset.t){turn(PARTS[at].pic,+b.dataset.t);show(true);big.querySelector(`[data-t="${b.dataset.t}"]`)?.focus();} else if(b.dataset.d)move(+b.dataset.d); else if(b.dataset.x==='3d'){from=at;big.close();go(at);} else big.close(); };
  big.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);} });
  big.addEventListener('close',()=>{ ask++; if(at!==from){const f=small(PARTS[at].pic); f?.scrollIntoView({block:'center'}); f?.querySelector('.im').focus({preventScroll:true});} });
  return e=>{ const p=e.target.closest('[data-photo]'), k=e.target.closest('[data-t]'); if(p){ at=from=+p.dataset.photo; const W={'[data-x="3d"]':D3,'[data-x=close]':['Закрыть','Close','დახურვა']}, L={'[data-d="-1"]':['Предыдущая картинка','Previous picture','წინა სურათი'],'[data-d="1"]':['Следующая картинка','Next picture','შემდეგი სურათი']}; for(const q in W)big.querySelector(q).textContent=t(W[q]); for(const q in L)big.querySelector(q).setAttribute('aria-label',t(L[q])); big.showModal(); show(); return true; }
    if(k){ turn(k.closest('.pic').dataset.n,+k.dataset.t); return true; } return false; }; }
