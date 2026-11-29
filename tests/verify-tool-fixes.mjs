import assert from 'node:assert/strict';
import { PDFDocument, degrees, PDFName, PDFDict } from 'pdf-lib';
import { chunkTranslationText, translateText } from '../lib/ai/translate.ts';
import { streamGemini } from '../lib/ai/gemini.ts';
import { encodeMultiPageTiff } from '../lib/pdf/to-tiff.ts';
import { resizePdfPages } from '../lib/pdf/resize.ts';
import { imposeNupPdf } from '../lib/pdf/nup.ts';
import { rotatePdf } from '../lib/pdf/rotate.ts';
import { extractPdfPages } from '../lib/pdf/extract.ts';
import { removePdfPages } from '../lib/pdf/remove-pages.ts';
import { organizePdf } from '../lib/pdf/organize.ts';
import { protectPDF } from '../lib/pdf/security.ts';
import { addPageNumbers } from '../lib/pdf/page-numbers.ts';
import { calcInvoice } from '../lib/business/tax.ts';
import { cartSubtotal, cartTax } from '../lib/business/pos.ts';

const text='हिन्दी తెలుగు Ω Привет '.repeat(200)+'END';
const chunks=chunkTranslationText(text);
assert.equal(chunks.join(''),text,'Translation chunks must preserve the complete document');
assert(chunks.every(c=>new TextEncoder().encode(c).length<=450),'Translation chunks must obey byte limits');
assert.throws(()=>chunkTranslationText(text,0));
const originalFetch=globalThis.fetch;
try {
 let seen='';
 globalThis.fetch=async input=>{const url=new URL(input);const q=url.searchParams.get('q');seen+=q;return Response.json({responseStatus:200,responseData:{translatedText:q}});};
 assert.equal(await translateText(text,'en','es'),text); assert.equal(seen,text,'No source text may be silently sliced away');
 globalThis.fetch=async()=>Response.json({responseStatus:429,responseDetails:'Quota exceeded',responseData:{translatedText:'untranslated'}});
 await assert.rejects(()=>translateText('test','en','es'),/Quota/);
 await assert.rejects(()=>translateText('test','auto','es'),/source language/);
 globalThis.fetch=async()=>new Response('data: '+JSON.stringify({candidates:[{content:{parts:[{text:'FINAL_TOKEN'}]}}]}));
 let output='';await streamGemini('synthetic-key','',[],'test',t=>output+=t);assert.equal(output,'FINAL_TOKEN','SSE final lines without newline must survive');
 globalThis.fetch=async()=>new Response('data: '+JSON.stringify({error:{message:'Service error'}})+'\n');
 await assert.rejects(()=>streamGemini('synthetic-key','',[],'test',()=>{}),/Service error/);
} finally { globalThis.fetch=originalFetch; }

const doc=await PDFDocument.create();const page=doc.addPage([400,500]);page.drawText('Visible',{x:100,y:200});page.setCropBox(50,100,200,300);page.setRotation(degrees(90));const bytes=await doc.save();
const resized=await PDFDocument.load(await resizePdfPages(bytes,{pageSize:'a4'}));assert(resized.getPage(0).getWidth()>resized.getPage(0).getHeight(),'Auto orientation must follow the rotated crop');
const blank=await PDFDocument.create();blank.addPage([300,400]);await resizePdfPages(await blank.save(),{pageSize:'a4'});await imposeNupPdf(await blank.save(),{cols:1,rows:1});
for(const invalid of [NaN,Infinity,-1])await assert.rejects(()=>resizePdfPages(bytes,{pageSize:'custom',customWidth:invalid,customHeight:200}),/dimensions/);
await assert.rejects(()=>imposeNupPdf(bytes,{cols:NaN,rows:1}),/whole/);
await assert.rejects(()=>imposeNupPdf(bytes,{cols:2,rows:2,marginPt:1000}),/printable/);
await assert.rejects(()=>extractPdfPages(bytes,'a.pdf',[5]),/within/);
await assert.rejects(()=>removePdfPages(bytes,[NaN]),/within/);
await assert.rejects(()=>organizePdf(bytes,[{id:'x',originalIndex:0,rotation:45}]),/90/);
const rotated=await PDFDocument.load(await rotatePdf(bytes,{0:-180}));assert.equal(rotated.getPage(0).getRotation().angle,270);
const encrypted=await protectPDF(bytes,'test-only');await assert.rejects(()=>resizePdfPages(encrypted,{pageSize:'a4'}));await assert.rejects(()=>rotatePdf(encrypted,{0:90}));

const pixels=Uint8Array.from({length:900},(_,i)=>i<300?255:(i%30));
const tiff=encodeMultiPageTiff([{width:100,height:3,samplesPerPixel:3,bitsPerSample:[8,8,8],photometric:2,pixels}],150,'packbits');
const v=new DataView(tiff.buffer);const start=v.getUint32(4,true),count=v.getUint16(start,true);const tags=new Map();for(let i=0;i<count;i++){const at=start+2+i*12;tags.set(v.getUint16(at,true),v.getUint32(at+8,true));}
assert.equal(tags.get(259)&65535,32773);
const compressed=tiff.subarray(tags.get(273),tags.get(273)+tags.get(279));const restored=[];for(let i=0;i<compressed.length;){const n=compressed[i++];if(n<=127){for(let j=0;j<=n;j++)restored.push(compressed[i++]);}else if(n!==128){const value=compressed[i++];for(let j=0;j<257-n;j++)restored.push(value);}}
assert.deepEqual(new Uint8Array(restored),pixels,'An independent PackBits decoder must recover every pixel');
assert.throws(()=>encodeMultiPageTiff([{width:5,height:3,samplesPerPixel:1,bitsPerSample:[8],photometric:1,pixels:new Uint8Array(1)}],150),/buffer/);
const product={id:'p',name:'Product',sku:'P',price:10,gstRate:18,hsn:'',unit:'pcs',stock:5,category:''};
assert.equal(cartSubtotal([{product,qty:1,discount:100}]),0);assert.equal(cartTax([{product,qty:1,discount:100}]),0);
console.log('Tool fix regressions passed: complete multilingual translation chunks, SSE final/error frames, page geometry, invalid selections, encrypted inputs, blank pages, PackBits decoding, and discount floors.');
import { buildSrgbIccProfile } from '../lib/pdf/srgb-profile.ts';
const profile=buildSrgbIccProfile(),iv=new DataView(profile.buffer);assert.equal(iv.getUint32(0),profile.length);assert.equal(new TextDecoder().decode(profile.subarray(36,40)),'acsp');
for(let i=0;i<iv.getUint32(128);i++){const at=132+i*12,offset=iv.getUint32(at+4),size=iv.getUint32(at+8);assert(offset%4===0&&offset+size<=profile.length,'ICC tags must be aligned and in bounds');}
import { speechChunks } from '../lib/audio/speech.ts';
const speech='A long document. '.repeat(2000)+'END';const utterances=speechChunks(speech);assert(utterances.every(t=>t.length<=1800));assert.equal(utterances.join(' ').replace(/\s/g,''),speech.replace(/\s/g,''));
import { summarizeDocument } from '../lib/ai/summarize.ts';
try{const requests=[];globalThis.fetch=async(input,options)=>{requests.push(JSON.parse(options.body));return new Response('data: '+JSON.stringify({candidates:[{content:{parts:[{text:'SUMMARY'}]}}]})+'\n');};let out='';const longDoc='a'.repeat(150000)+'DOCUMENT_TAIL';await summarizeDocument('synthetic-key',longDoc,'detailed',t=>out+=t);assert(requests.some(r=>r.contents.at(-1).parts[0].text.includes('DOCUMENT_TAIL')),'Summarization must include the document tail');assert(out.includes('Section 3 of 3'));}finally{globalThis.fetch=originalFetch;}
console.log('ICC tag admission, long speech chunking and complete-document summarization checks passed.');
