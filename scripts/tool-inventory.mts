import { PDF_TOOLS } from '../lib/tools-data.ts';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const rows = PDF_TOOLS.map(t => { const path = `app${t.href.split('?')[0]}/page.tsx`; const s=readFileSync(path,'utf8'); return {id:t.id,route:t.href, imports:[...s.matchAll(/from ["'](@\/lib\/[^"']+)["']/g)].map(m=>m[1]),accept:[...s.matchAll(/accept="([^"]+)"/g)].map(m=>m[1]),errorState:s.includes('errorMessage')||s.includes('error')||s.includes('Error'),lines:s.split('\n').length}; });
console.log(JSON.stringify(rows,null,2));
