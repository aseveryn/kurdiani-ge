// Russian and English side by side: t(['по-русски','in English']) gives the one in use.
let en=false; try{ en=localStorage.getItem('planes-lang')==='en'; }catch{}
// Russian typography: a short word stays with the next one, a unit with its number
const tie=s=>s.replace(/(^|[\s(«])([А-Яа-яЁё]{1,2}) (?=\S)/g,'$1$2\u00a0').replace(/(\d) (?=(?:м²|м³|м|см|%|кВт|тысяч|лари)(?![а-яё]))/g,'$1\u00a0').replace(/(за) (м²)/g,'$1\u00a0$2').replace(/(\d) (\d{3})/g,'$1\u202f$2');
export const t=a=>Array.isArray(a)?en?a[1]:tie(a[0]):a, isEn=()=>en;
export const setEn=v=>{ en=v; try{localStorage.setItem('planes-lang',v?'en':'ru');}catch{} };
export const num=(n,d=1)=>{ const s=n.toFixed(d); return en?s:s.replace('.',','); };
export const m2=(n,d=1)=>num(n,d)+(en?'\u00a0m²':'\u00a0м²');
