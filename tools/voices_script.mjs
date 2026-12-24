import {TALK,NARR,BARK} from '/home/claude/ORUGALLU/src/game/content.js';import fs from 'fs';
const o=[];const go=q=>{if(Array.isArray(q))q.forEach(go);else if(q&&typeof q==='object'){if(q.v)o.push({id:q.v,who:q.who,en:q.en,te:q.te});for(const k of['options','reply'])if(q[k])go(q[k])}};
Object.values(TALK).forEach(go);Object.values(BARK).forEach(go);for(const[k,q]of Object.entries(NARR))o.push({id:k,who:'narr',en:q.en,te:q.te});fs.writeFileSync('/home/claude/voices/script.json',JSON.stringify(o));console.log(o.length,o.map(x=>x.id).join(' '));
