import { PDFDocument } from "pdf-lib";
import { getPdfJs } from "./pdf-loader";
export interface RedactRect { page: number; x: number; y: number; width: number; height: number; }
export interface RedactOptions { rects?: RedactRect[]; searchTerms?: string[]; useRegex?: boolean; mode?: "safe" | "precise"; }
export interface RedactResult { bytes: Uint8Array; redactedCount: number; verified: boolean; remainingMatches: string[]; }

/** Rebuild every page from pixels so resources shared with other pages cannot retain the original content. */
export async function redactPdf(pdfBytes: Uint8Array, options: RedactOptions, onProgress?: (current: number,total: number)=>void): Promise<RedactResult> {
  const { rects=[], searchTerms=[], useRegex=false }=options;
  const terms=searchTerms.filter(t=>t.trim());
  const patterns=terms.map(t=>new RegExp(useRegex?t:t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"));
  const pdfjs=await getPdfJs(), src=await pdfjs.getDocument({data:pdfBytes.slice()}).promise;
  try {
    const all=[...rects];
    for(const r of all) if(!Number.isInteger(r.page)||r.page<0||r.page>=src.numPages||![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0) throw new Error("Redaction boxes must have positive dimensions and belong to an existing page.");
    if(patterns.length) for(let p=1;p<=src.numPages;p++) {
      const page=await src.getPage(p),content=await page.getTextContent();
      const items=(content.items as any[]).filter(i=>i.transform&&typeof i.str==="string"&&i.str.trim());
      let full="";const ranges=items.map(item=>{const start=full.length;full+=item.str.trim().replace(/\s+/g," ")+" ";return {item,start,end:full.length-1};});
      const selected=new Set<any>();
      for(const regex of patterns){regex.lastIndex=0;let match:RegExpExecArray|null;while((match=regex.exec(full))!==null){if(!match[0]){regex.lastIndex++;continue;}const end=match.index+match[0].length;for(const range of ranges)if(range.start<end&&range.end>match.index)selected.add(range.item);}}
      for(const item of selected){const t=item.transform,angle=Math.atan2(t[1],t[0]),height=Math.hypot(t[2],t[3])||item.height||12,width=item.width||item.str.length*height*.6;
        const dx=Math.cos(angle),dy=Math.sin(angle),vx=-dy*height,vy=dx*height;
        const points=[[t[4]-vx*.3,t[5]-vy*.3],[t[4]+dx*width-vx*.3,t[5]+dy*width-vy*.3],[t[4]+dx*width+vx,t[5]+dy*width+vy],[t[4]+vx,t[5]+vy]];
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);all.push({page:p-1,x:Math.min(...xs)-1,y:Math.min(...ys)-1,width:Math.max(...xs)-Math.min(...xs)+2,height:Math.max(...ys)-Math.min(...ys)+2});}
    }
    const groups=new Map<number,RedactRect[]>();for(const r of all){if(!groups.has(r.page))groups.set(r.page,[]);groups.get(r.page)!.push(r);}
    if (!all.length) throw new Error("No regions matched. Adjust the search or add a redaction box.");
    const out=await PDFDocument.create();
    for(let i=0;i<src.numPages;i++){
      const boxes=groups.get(i) ?? [];
      {
        const page=await src.getPage(i+1),vp=page.getViewport({scale:options.mode === "precise" ? 3 : 2}),size=page.getViewport({scale:1}),canvas=document.createElement("canvas");
        if(vp.width * vp.height > 16_000_000 || Math.max(vp.width, vp.height) > 16384)throw new Error("This page is too large to redact safely. Resize it first.");
        canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
        try{
          const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
          await page.render({canvasContext:ctx,viewport:vp,background:"white"}).promise;
          ctx.fillStyle="#000000";
          for(const r of boxes){const [x0,y0,x1,y1]=vp.convertToViewportRectangle([r.x,r.y,r.x+r.width,r.y+r.height]);ctx.fillRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0),Math.abs(y1-y0));}
          const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Redaction image export failed")),"image/png"));
          const image=await out.embedPng(new Uint8Array(await blob.arrayBuffer()));out.addPage([size.width,size.height]).drawImage(image,{x:0,y:0,width:size.width,height:size.height});
        }finally{canvas.width=0;canvas.height=0;}
      }
      onProgress?.(i+1,src.numPages);
    }
    const bytes=await out.save({useObjectStreams:true});
    const verification=await pdfjs.getDocument({data:bytes.slice()}).promise;
    const remaining=new Set<string>();
    try{for(let p=1;p<=verification.numPages;p++){const content=await(await verification.getPage(p)).getTextContent();const text=content.items.map((i:any)=>i.str||"").join(" ");patterns.forEach((regex,i)=>{regex.lastIndex=0;if(regex.test(text))remaining.add(terms[i]);});}}
    finally{await verification.destroy();}
    return {bytes,redactedCount:all.length,verified:remaining.size===0,remainingMatches:[...remaining]};
  }finally{await src.destroy();}
}
