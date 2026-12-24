// Everything lies on one map now. The only choice kept between loads is whom free play is walked as: Mouli, or Rudrama Devi.
let as = 'mouli';
try { as = new URLSearchParams(location.search).get('as') || sessionStorage.getItem('orugallu.as') || 'mouli'; } catch { /* storage blocked: Mouli */ }
export const QUEEN = as === 'rudrama';
export function playAs(who, go) { try { sessionStorage.setItem('orugallu.as', who); if (go) sessionStorage.setItem('orugallu.go', go); } catch { /* the choice is simply not kept */ } location.reload(); }
