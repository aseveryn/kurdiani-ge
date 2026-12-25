// Russian, English and Georgian side by side: t(['по-русски','in English','ქართულად']) gives the one in use.
const ALL=['ru','en','ka'], ask=new URLSearchParams(location.search).get('lang'); let l=0, saved=null; try{ saved=localStorage.getItem('planes-lang'); }catch{}
l=ALL.indexOf(ask); if(l<0)l=ALL.indexOf(saved); if(l<0)l=/^ka\b/i.test(navigator.language||'')?2:0;
// typography: a short Russian word stays with the next one, a unit with its number
const unit=s=>s.replace(/(\d) (?=(?:м²|м³|м|см|%|кВт|тысяч|лари|მ²|მ³|მ|სმ|კვტ|ათასი|ლარი)(?![а-яёა-ჰ]))/g,'$1\u00a0').replace(/(за) (м²)/g,'$1\u00a0$2').replace(/(\d) (\d{3})/g,'$1\u202f$2');
const tie=s=>unit(s.replace(/(^|[\s(«])([А-Яа-яЁё]{1,2}) (?=\S)/g,'$1$2\u00a0'));
export const t=a=>Array.isArray(a)?l===1?a[1]:l===2?unit(a[2]??a[1]):tie(a[0]):a, lang=()=>ALL[l];
export const setLang=v=>{ l=Math.max(0,ALL.indexOf(v)); try{localStorage.setItem('planes-lang',ALL[l]);}catch{} };
export const num=(n,d=1)=>{ const s=(Math.round(n*10**d+1e-6)/10**d).toFixed(d); return l===1?s:s.replace('.',','); };
export const m2=(n,d=1)=>num(n,d)+['\u00a0м²','\u00a0m²','\u00a0მ²'][l];
