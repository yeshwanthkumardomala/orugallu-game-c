// Everything lies on one map now. The only choice kept between loads is whom free play is walked as: Mouli, or Rudrama Devi.
let as = 'mouli';
try { as = new URLSearchParams(location.search).get('as') || sessionStorage.getItem('orugallu.as') || 'mouli'; } catch { /* storage blocked: Mouli */ }
export const QUEEN = as === 'rudrama';
// The far places (Ramappa, Ghanpur, Laknavaram, Pakhal) are maps of their own. Which one to load is asked for once, by travel(); a plain reload always comes home.
let area = null;
try { const go = sessionStorage.getItem('orugallu.go') ?? ''; area = new URLSearchParams(location.search).get('area') || (go.startsWith('area:') ? go.slice(5) : null); } catch { /* storage blocked: home */ }
export const AREA_ID = area;
export function travel(id) { try { sessionStorage.setItem('orugallu.go', id ? 'area:' + id : 'roam'); } catch { /* nothing kept */ } location.reload(); }
export function playAs(who, go) { try { sessionStorage.setItem('orugallu.as', who); if (go) sessionStorage.setItem('orugallu.go', go); } catch { /* the choice is simply not kept */ } location.reload(); }
