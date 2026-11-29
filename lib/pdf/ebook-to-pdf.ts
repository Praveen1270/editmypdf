import JSZip from "jszip";
import { htmlToPdf } from "./html-to-pdf";
export interface EbookToPdfOptions { pageSize?: "a4" | "letter"; fontSize?: number; }
export async function ebookToPdf(file: File, options: EbookToPdfOptions = {}): Promise<Uint8Array> {
  if (/\.(mobi|azw3?)$/i.test(file.name)) throw new Error("Convert DRM-free MOBI/AZW books to EPUB first.");
  const zip=await JSZip.loadAsync(await file.arrayBuffer()),parser=new DOMParser();
  const xml=(value:string)=>{const doc=parser.parseFromString(value,"application/xml");if(doc.querySelector("parsererror"))throw new Error("Invalid EPUB XML metadata.");return doc;};
  const elements=(doc:Document,name:string)=>Array.from(doc.getElementsByTagName("*")).filter(el=>el.localName===name);
  const container=zip.file("META-INF/container.xml");if(!container)throw new Error("Invalid EPUB: missing container.xml");
  const opfPath=elements(xml(await container.async("string")),"rootfile")[0]?.getAttribute("full-path");
  if(!opfPath)throw new Error("Invalid EPUB: missing book rootfile.");
  const opf=zip.file(opfPath);if(!opf)throw new Error("Invalid EPUB: missing book manifest.");
  const meta=xml(await opf.async("string")),manifest=new Map(elements(meta,"item").map(el=>[el.getAttribute("id"),el.getAttribute("href")]));
  const spine=elements(meta,"itemref").filter(el=>el.getAttribute("linear")!=="no");
  if(!spine.length)throw new Error("Invalid EPUB: no reading-order chapters.");
  const resolve=(href:string,base:string)=>{
    const url=new URL(href,"https://epub.invalid/"+base);
    if(url.origin!=="https://epub.invalid")throw new Error("The EPUB refers to an external chapter or resource.");
    return decodeURIComponent(url.pathname.slice(1));
  };
  const esc=(v:string)=>v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  let html=`<h1>${esc(elements(meta,"title")[0]?.textContent||file.name)}</h1>`;
  for(const entry of spine){
    const href=manifest.get(entry.getAttribute("idref"));if(!href)throw new Error("An EPUB chapter is missing from its manifest.");
    const path=resolve(href,opfPath),chapter=zip.file(path);if(!chapter)throw new Error(`EPUB chapter is missing: ${path}`);
    const document=parser.parseFromString(await chapter.async("string"),"text/html");
    for(const img of Array.from(document.querySelectorAll("img"))){
      const src=img.getAttribute("src")||"";if(src.startsWith("data:"))continue;
      let imagePath:string;try{imagePath=resolve(src,path);}catch{img.removeAttribute("src");continue;}
      const image=zip.file(imagePath),type=/\.png$/i.test(imagePath)?"image/png":/\.jpe?g$/i.test(imagePath)?"image/jpeg":null;
      if(image&&type)img.setAttribute("src",`data:${type};base64,${await image.async("base64")}`);else img.removeAttribute("src");
    }
    html+=document.body.innerHTML;
  }
  return htmlToPdf(html,{pageSize:options.pageSize??"a4",fontSize:options.fontSize??11});
}
