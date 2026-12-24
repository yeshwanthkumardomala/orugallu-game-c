// Which part of Orugallu is loaded: the temple of chapter one, or the fort. Changing place reloads the page.
let p = 'temple';
try { p = new URLSearchParams(location.search).get('place') || sessionStorage.getItem('orugallu.place') || 'temple'; } catch { /* storage blocked: start at the temple */ }
export const FORT = p === 'fort';
export function travel(place, go) { sessionStorage.setItem('orugallu.place', place); if (go) sessionStorage.setItem('orugallu.go', go); location.reload(); }
