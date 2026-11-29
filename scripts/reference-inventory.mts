import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { PDF_TOOLS } from '../lib/tools-data.ts';

// Public shipped assets are evidence only. Never import or execute downloaded code.
const origin = 'https://www.ihatepdf.cv';
const directory = new URL('../.audit/ihatepdf/', import.meta.url);
await mkdir(directory, { recursive: true });
const assets = new Map<string, { url: string; sha256: string; bytes: number }>();
async function capture(path: string) {
  const url = new URL(path, origin);
  if (url.origin !== origin) throw new Error('Unexpected reference origin');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const filename = path === '/' ? 'index.html' : url.pathname.split('/').at(-1)!;
  await writeFile(new URL(filename, directory), bytes);
  assets.set(path, { url: url.href, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length });
  return new TextDecoder().decode(bytes);
}
const html = await capture('/');
const entry = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
if (!entry) throw new Error('Reference entry bundle was not found');
const main = await capture(entry);
const chunks = [...new Set(main.match(/[\w-]+-[\w-]{8}\.js/g) ?? [])];
// Bound concurrency and retain every download failure in the resulting inventory.
const failures: { asset: string; error: string }[] = [];
for (let i = 0; i < chunks.length; i += 4) {
  await Promise.all(chunks.slice(i, i + 4).map(async name => {
    try { await capture('/assets/' + name); }
    catch (error) { failures.push({ asset: name, error: String(error) }); }
  }));
}
const local = await Promise.all(PDF_TOOLS.map(async tool => {
  const route = tool.href.split('?')[0];
  let source = '';
  try { source = await readFile(new URL(`../app${route}/page.tsx`, import.meta.url), 'utf8'); } catch {}
  return { id: tool.id, route: tool.href, pageExists: !!source,
    engines: [...source.matchAll(/from ["'](@\/lib\/[^"']+)["']/g)].map(m => m[1]),
    status: 'Runtime parity unverified' };
}));
await writeFile(new URL('inventory.json', directory), JSON.stringify({
  capturedAt: new Date().toISOString(), origin, evidenceType: 'Ordinary HTTP static capture; not REA Evidence or runtime execution',
  entry, assets: [...assets.values()], failures, local,
  limitations: ['Only chunks named by the entry bundle are captured; transitive imports may be absent.', 'Chunk names indicate candidate features, not verified behavior.', 'Website marketing claims are not output-quality evidence.'],
}, null, 2));
console.log(`Captured ${assets.size} public assets; ${failures.length} failures. Inventoried ${local.length} local entries. See .audit/ihatepdf/inventory.json.`);
