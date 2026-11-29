"use client";
import { useState } from "react";
import { PDFDocument, PDFName, PDFString, degrees, rgb } from "pdf-lib";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import { mergePDFs } from "@/lib/pdf/merge";
import { splitPDF } from "@/lib/pdf/split";
import { rotatePdf } from "@/lib/pdf/rotate";
import { organizePdf } from "@/lib/pdf/organize";
import { extractPdfPages } from "@/lib/pdf/extract";
import { removePdfPages } from "@/lib/pdf/remove-pages";
import { compressPDF } from "@/lib/pdf/compress";
import { protectPDF, unlockPDF } from "@/lib/pdf/security";
import { addPageNumbers } from "@/lib/pdf/page-numbers";
import { addWatermark } from "@/lib/pdf/watermark";
import { addTextToPdf } from "@/lib/pdf/add-text";
import { cropPdf } from "@/lib/pdf/crop";
import { resizePdfPages } from "@/lib/pdf/resize";
import { updatePdfMetadata, readPdfMetadata } from "@/lib/pdf/metadata";
import { inspectPdfProperties } from "@/lib/pdf/properties";
import { flattenPdf } from "@/lib/pdf/flatten";
import { scanPdfPrivacy } from "@/lib/pdf/privacy-scan";
import { redactPdf } from "@/lib/pdf/redact";
import { convertPdfToImages } from "@/lib/pdf/to-images";
import { convertImagesToPdf } from "@/lib/pdf/images-to-pdf";
import { extractTextFromPdf } from "@/lib/pdf/text-extract";
import { convertPdfToGrayscale } from "@/lib/pdf/grayscale";
import { invertPdfColors } from "@/lib/pdf/invert";
import { repairPdf } from "@/lib/pdf/repair";
import { csvToPdf } from "@/lib/pdf/csv-to-pdf";
import { excelToPdf } from "@/lib/pdf/excel-to-pdf";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { markdownToPdf } from "@/lib/pdf/markdown-to-pdf";
import { wordToPdf } from "@/lib/pdf/word-to-pdf";
import { pdfToWord } from "@/lib/pdf/pdf-to-word";
import { ebookToPdf } from "@/lib/pdf/ebook-to-pdf";
import { convertPdfToEpub } from "@/lib/pdf/pdf-to-epub";
import { pdfToExcel } from "@/lib/pdf/pdf-to-excel";
import { pdfToMarkdown } from "@/lib/pdf/pdf-to-markdown";
import { convertPdfToHtml } from "@/lib/pdf/pdf-to-html";
import { pdfToPptx } from "@/lib/pdf/pdf-to-pptx";
import { powerpointToPdf } from "@/lib/pdf/powerpoint-to-pdf";
import { addHeadersFooters } from "@/lib/pdf/headers-footers";
import { fingerprintPdf, verifyFingerprint } from "@/lib/pdf/fingerprint";
import { fillForm, listFormFields } from "@/lib/pdf/forms";
import { signPdf } from "@/lib/pdf/sign-pdf";
import { scanToPdf } from "@/lib/pdf/scan-to-pdf";
import { comparePdfDocuments } from "@/lib/pdf/compare";
import { ocrPdf } from "@/lib/pdf/ocr";
import { generateResumePdf } from "@/lib/pdf/generate-resume-pdf";
import { generateInvoicePdf } from "@/lib/business/invoice";
import { generateReceiptPdf } from "@/lib/business/pos";
import { exportEditedPdf } from "@/lib/pdf/edit-pdf/save";
import { downloadBytes } from "@/lib/files/download";


import { txtToPdf } from "@/lib/pdf/txt-to-pdf";
import { pdfToTiff } from "@/lib/pdf/to-tiff";
import { analyzePdfSize } from "@/lib/pdf/size-analyzer";
import { alternateMixPdfs } from "@/lib/pdf/alternate-mix";
import { flipPdf } from "@/lib/pdf/flip";
import { imposeNupPdf } from "@/lib/pdf/nup";
import { applyBatesNumbering } from "@/lib/pdf/bates";
import { findTextSplitPoints, findBookmarkSplitPoints, exportSplitSectionsZip, splitPdfInHalf, splitPdfBySize } from "@/lib/pdf/split-advanced";
import { scanPdfForPii, applyAutoRedactPii } from "@/lib/pdf/auto-redact";
import { checkPdfRedactions } from "@/lib/pdf/redaction-checker";
import { extractEmbeddedPdfImages } from "@/lib/pdf/extract-images";
import { prepareGstFilingPdfs } from "@/lib/pdf/gst-filing-prep";
import { renderTextToHandwritingCanvases, canvasesToPdf } from "@/lib/pdf/handwriting";
import { convertToPdfA } from "@/lib/pdf/pdf-to-pdfa";
import { renderPageToCanvas } from "@/lib/pdf/pdf-loader";

type Result = { tool: string; passed: boolean; detail: string };
function check(ok: unknown, message: string) { if (!ok) throw new Error(message); }
async function pdf(bytes: Uint8Array, pages?: number) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  check(doc.getPageCount() === (pages ?? doc.getPageCount()) && doc.getPageCount() > 0, "Page count mismatch");
  return doc;
}
export default function BrowserToolSmoke() {
  const [preview,setPreview] = useState<string>("");
  const [results,setResults] = useState<Result[]>([]);
  const [status,setStatus] = useState("Ready");
  const [busy,setBusy] = useState(false);
  async function run() {
    setBusy(true); setResults([]);
    const out: Result[] = [];
    async function test(tool: string, fn: () => Promise<unknown>) {
      setStatus(tool);
      try { await fn(); out.push({tool,passed:true,detail:"Sample output verified"}); }
      catch(e) { out.push({tool,passed:false,detail:String(e)}); }
      setResults([...out]);
    }
    try {
      const source = await PDFDocument.create();
      source.setAuthor("QA Author");
      for(let i=0;i<2;i++) { const p=source.addPage([400,600]); p.drawText("EDITMYPDF TEST DOCUMENT",{x:30,y:540,size:20}); p.drawText("Name             Amount",{x:30,y:490,size:12}); p.drawText("Sample              100",{x:30,y:460,size:12}); }
      const base = await source.save();
      const imageCanvas=document.createElement("canvas"); imageCanvas.width=400; imageCanvas.height=160;
      const ctx=imageCanvas.getContext("2d")!; ctx.fillStyle="white";ctx.fillRect(0,0,400,160);ctx.fillStyle="black";ctx.font="30px Arial";ctx.fillText("HELLO PDF TEST",20,80);
      const png = new Uint8Array(await (await fetch(imageCanvas.toDataURL())).arrayBuffer());
      const file = new File([png as BlobPart],"sample.png",{type:"image/png"});
      const docx = await pdfToWord(base);
      const epub = await convertPdfToEpub(base);
      const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([["Name","Amount"],["Sample",100]]),"Data");
      let encrypted: Uint8Array;
      await test("merge",async()=>{await pdf(await mergePDFs([{name:"a.pdf",bytes:base},{name:"b.pdf",bytes:base}]),4);});
      await test("split", async () => {
        const marked = await PDFDocument.load(base);
        marked.getPages().forEach((page, index) => page.drawText(`Marker ${index + 1}`, { x: 25, y: 200 }));
        const result = await splitPDF(await marked.save(), "sample.pdf", "extract-single", "2");
        await pdf(result.bytes, 1);
        const { fullText } = await extractTextFromPdf(result.bytes);
        check(fullText.includes("Marker 2") && !fullText.includes("Marker 1"), "Wrong page extracted");
      });
      await test("organize",async()=>{await pdf(await organizePdf(base,[{id:"b",originalIndex:1,rotation:90},{id:"a",originalIndex:0,rotation:0}]),2);});
      await test("rotate",async()=>{const d=await pdf(await rotatePdf(base,[90,180]));check(d.getPage(0).getRotation().angle===90,"Rotation missing");});
      await test("extract",async()=>{await pdf((await extractPdfPages(base,"sample.pdf",[1])).bytes,1);});
      await test("remove-pages",async()=>{await pdf(await removePdfPages(base,[0]),1);});
      await test("compress", async () => {
        const loose = await source.save({ useObjectStreams: false });
        const compact = await compressPDF(loose, "low");
        check(compact.bytes.length < loose.length, "Uncompressed fixture did not become smaller");
        const before = document.createElement("canvas");
        const after = document.createElement("canvas");
        try {
          await renderPageToCanvas(loose, 1, before, 1);
          await renderPageToCanvas(compact.bytes, 1, after, 1);
          check(before.toDataURL() === after.toDataURL(), "Lossless compression changed rendered pixels");
        } finally {
          before.width = after.width = 0;
        }
        for (const preset of ["recommended", "high"] as const) {
          const result = await compressPDF(base, preset);
          await pdf(result.bytes, 2);
          check(result.bytes.length <= base.length, "Result grew");
        }
      });
      await test("protect", async () => {
        encrypted = await protectPDF(base, "qa-password");
        let opensWithoutPassword = true;
        try { await PDFDocument.load(encrypted); } catch { opensWithoutPassword = false; }
        check(!opensWithoutPassword, "Encrypted output opens without a password");
        let acceptsWrongPassword = true;
        try { await unlockPDF(encrypted, "incorrect"); } catch { acceptsWrongPassword = false; }
        check(!acceptsWrongPassword, "Decryption accepted a wrong password");
      });
      await test("unlock",async()=>{await pdf(await unlockPDF(encrypted!,"qa-password"),2);});
      await test("page-numbers",async()=>{const b=await addPageNumbers(base,{position:"bottom",alignment:"center",skipFirstPage:false,startNumber:1,format:"Page {n} of {total}",fontSize:12,margin:24});check((await extractTextFromPdf(b)).fullText.includes("Page"),"Numbers missing");});
      await test("watermark",async()=>{const b=await addWatermark(base,{text:"QA WATERMARK",opacity:.5,fontSize:24,rotation:0,colorHex:"#444444",preset:"center",allPages:true});check((await extractTextFromPdf(b)).fullText.includes("QA WATERMARK"),"Watermark missing");});
      await test("add-text",async()=>{const b=await addTextToPdf(base,{text:"QA ADDED",x:30,y:300,fontSize:14,colorHex:"#000000",positionPreset:"custom",pageIndices:[0,1]});check((await extractTextFromPdf(b)).fullText.includes("QA ADDED"),"Text missing");});
      await test("crop",async()=>{const b=await cropPdf(base,{margins:{top:10,bottom:10,left:10,right:10}});await pdf(b);});
      await test("resize",async()=>{await pdf(await resizePdfPages(base,{pageSize:"a4"}),2);});
      await test("metadata-editor",async()=>{const b=await updatePdfMetadata(base,{},true);const m=await readPdfMetadata(b);check(!m.author&&!m.creationDate&&!m.modificationDate,"Personal metadata remains");});
      await test("page-counter",async()=>{check((await inspectPdfProperties(base,"sample.pdf")).pageCount===2,"Count mismatch");});
      await test("pdf-to-images",async()=>{const r=await convertPdfToImages(base,"sample.pdf",{format:"png",scale:1,quality:.9});check(r.length===2&&r[0].blob.size>0,"Image missing");r.forEach(i=>URL.revokeObjectURL(i.dataUrl));});
      await test("images-to-pdf",async()=>{await pdf(await convertImagesToPdf([{id:"a",file,name:file.name,size:file.size,type:file.type,previewUrl:""}],{pageSize:"a4",orientation:"auto",margin:"normal",fit:"contain"}),1);});
      await test("pdf-to-text",async()=>{check((await extractTextFromPdf(base)).fullText.includes("EDITMYPDF"),"Text missing");check(base.length>0,"Input buffer detached");await extractTextFromPdf(base);});
      await test("pdf-to-grayscale",async()=>{await pdf(await convertPdfToGrayscale(base),2);check(base.length>0,"Input buffer detached");});
      await test("invert",async()=>{await pdf(await invertPdfColors(base,{mode:"sepia",dpi:72}),2);});
      await test("repair",async()=>{await pdf((await repairPdf(base)).bytes,2);});
      await test("csv-to-pdf",async()=>{await pdf(await csvToPdf('Name,Amount\n"Sample, one",100'));});
      await test("excel-to-pdf",async()=>{await pdf(await excelToPdf(new File([XLSX.write(workbook,{type:"array",bookType:"xlsx"})],"sample.xlsx")));});
      await test("html-to-pdf",async()=>{await pdf(await htmlToPdf("<h1>Sample</h1><p>Body <b>bold</b></p>"));});
      await test("markdown-to-pdf",async()=>{await pdf(await markdownToPdf("# Sample\n\nBody **bold**"));});
      await test("word-to-pdf",async()=>{await pdf(await wordToPdf(new File([docx as BlobPart],"sample.docx")));});
      await test("pdf-to-word",async()=>{const zip=await JSZip.loadAsync(docx);check((await zip.file("word/document.xml")!.async("string")).includes("EDITMYPDF"),"DOCX text missing");});
      await test("ebook-to-pdf",async()=>{await pdf(await ebookToPdf(new File([epub as BlobPart],"sample.epub")));});
      await test("pdf-to-epub",async()=>{const z=await JSZip.loadAsync(epub);check((await z.file("OEBPS/chap1.xhtml")!.async("string")).includes("EDITMYPDF"),"EPUB text missing");});
      await test("pdf-to-excel",async()=>{const wb=XLSX.read(await pdfToExcel(base),{type:"array"});check(wb.SheetNames.length===2,"Sheets missing");});
      await test("pdf-to-markdown",async()=>{check((await pdfToMarkdown(base)).includes("EDITMYPDF"),"Markdown text missing");});
      await test("pdf-to-html",async()=>{check((await convertPdfToHtml(base)).includes("EDITMYPDF"),"HTML text missing");});
      let pptx: Uint8Array;
      await test("pdf-to-powerpoint",async()=>{pptx=await pdfToPptx(base);const z=await JSZip.loadAsync(pptx);check((await z.file("ppt/slides/slide1.xml")!.async("string")).includes("EDITMYPDF"),"Slide text missing");});
      await test("powerpoint-to-pdf",async()=>{await pdf(await powerpointToPdf(pptx!),2);});
      await test("headers-footers",async()=>{const b=await addHeadersFooters(base,{slots:{headerLeft:"TEST HEADER",footerCenter:"{page}/{pages}"}});check((await extractTextFromPdf(b)).fullText.includes("TEST HEADER"),"Header missing");});
      await test("fingerprint",async()=>{const r=await fingerprintPdf(base,{recipients:[{name:"Sample"}]});const z=await JSZip.loadAsync(r.zip);const b=await z.file(Object.keys(z.files)[0])!.async("uint8array");check((await verifyFingerprint(b,r.table)).matched.length===1,"Fingerprint missing");});
      await test("pdf-forms",async()=>{const d=await PDFDocument.load(base);const field=d.getForm().createTextField("Name");field.addToPage(d.getPage(0),{x:30,y:250,width:100,height:24});const b=await fillForm(await d.save(),{Name:"QA VALUE"});check((await listFormFields(b))[0].value==="QA VALUE","Field value missing");});
      await test("flatten",async()=>{const d=await PDFDocument.load(base);d.addJavaScript("qa","void(0)");d.getPage(0).node.set(PDFName.of("Annots"),d.context.obj([{Type:"Annot",Subtype:"Text",Rect:[10,10,30,30],Contents:PDFString.of("private")} ]));const r=await flattenPdf(await d.save());const output=await pdf(r.bytes);check(!output.getPage(0).node.has(PDFName.of("Annots"))&&r.report.annotationsRemoved===1&&r.report.scriptsRemoved,"Cleanup did not remove annotations/scripts");});
      await test("privacy-scan",async()=>{const d=await PDFDocument.load(base);await d.attach(new Uint8Array([1,2,3]),"private.txt");d.addJavaScript("qa","void(0)");const r=await scanPdfPrivacy(await d.save(),{clean:true});check(r.findings.some(f=>f.id==="attachments")&&r.findings.some(f=>f.id==="javascript"),"Hidden data was missed");const again=await scanPdfPrivacy(r.cleanedBytes!);check(!again.findings.some(f=>["attachments","javascript","meta-author","meta-dates"].includes(f.id)),"Hidden data remains");});
      await test("redact",async()=>{const d=await PDFDocument.load(base);d.getPage(0).setRotation(degrees(90));const r=await redactPdf(await d.save(),{searchTerms:["EDITMYPDF"]});check(r.redactedCount===2&&r.verified,"Redaction verification failed");check(!(await extractTextFromPdf(r.bytes)).fullText.includes("EDITMYPDF"),"Original text remains");});
      await test("sign-pdf",async()=>{await pdf(await signPdf(base,png,"png"),2);});
      await test("scan-to-pdf",async()=>{await pdf(await scanToPdf([{dataUrl:imageCanvas.toDataURL()}]),1);});
      await test("compare",async()=>{const r=await comparePdfDocuments({name:"a",bytes:base},{name:"b",bytes:base});check(r.isIdentical&&r.sizeA>0&&r.sizeB>0,"Comparison lost source bytes");});
      await test("create-pdf",async()=>{check((await extractTextFromPdf(await htmlToPdf("<h1>My document</h1><p>QA CREATED</p>"))).fullText.includes("QA CREATED"),"Created content missing");});
      await test("latex-resume",async()=>{await pdf(await generateResumePdf({name:"QA Person",title:"Engineer",email:"qa@example.test",phone:"",location:"",links:"",summary:"Test summary",experience:[],education:[],projects:[],skills:"TypeScript"}));});
      await test("gst-invoice",async()=>{const r=await generateInvoicePdf({id:"qa",number:"QA-1",date:"2026-11-14",seller:{name:"Sample Shop",address:"Test address",gstin:"",state:"36"},buyer:{name:"Sample Buyer",address:"Test",state:"36"},items:[{description:"Sample",hsn:"",qty:1,unit:"pcs",rate:100,discount:0,gstRate:18}]});await pdf(r.bytes);check(r.totals.grandTotal===118,"Invoice total mismatch");});
      await test("pos-billing",async()=>{await pdf(await generateReceiptPdf({id:"qa",number:"QA-1",date:"2026-11-14",lines:[{name:"Sample",sku:"Q",qty:1,rate:100,gstRate:18,discount:0}],subtotal:100,tax:18,total:118,payment:"cash",paid:118,change:0},"QA Shop"));});
      await test("edit-pdf",async()=>{const b=await exportEditedPdf({originalBytes:base,pages:[{key:"blank",src:{kind:"blank",width:400,height:600},width:400,height:600,srcRotation:0,rotateDelta:90}],overlays:[],fills:[],blockBoxById:new Map(),embeddedBytesByBlock:new Map()});check((await pdf(b)).getPage(0).getRotation().angle===90,"Blank page rotation missing");});

      await test("txt-to-pdf",async()=>{const text="LONG_TOKEN_"+"x".repeat(3000)+"_END";const b=await txtToPdf(text);const t=(await extractTextFromPdf(b)).fullText.replace(/\s/g,"");check(t.includes(text),"Long unbroken text was lost");});
      await test("unicode-text-export",async()=>{const b=await txtToPdf("Café Ω Привет हिन्दी తెలుగు");const t=(await extractTextFromPdf(b)).fullText;check(t.includes("Café")&&t.includes("Привет")&&!t.includes("?"),"Unicode text was replaced");});
      await test("html-long-table",async()=>{const value="TABLE_BODY_"+"word ".repeat(3000)+"TABLE_END";const b=await htmlToPdf("<h1>Table</h1><table><tr><th>Header</th></tr><tr><td>"+value+"</td></tr></table>");const t=(await extractTextFromPdf(b)).fullText;check(t.includes("TABLE_END"),"Long table tail missing");check((await PDFDocument.load(b)).getPageCount()>1,"Tall table must paginate");});
      await test("markdown-long-table",async()=>{const b=await markdownToPdf("| Heading |\n| --- |\n| "+"word ".repeat(300)+"MD_END |");check((await extractTextFromPdf(b)).fullText.includes("MD_END"),"Markdown table truncated");});
      await test("markdown-formatting",async()=>{const b=await markdownToPdf("# Heading\n\nThis is **bold** and *italic*.\n\n- one\n- two");const t=(await extractTextFromPdf(b)).fullText;check(t.includes("bold")&&!t.includes("**"),"Inline markup leaked");});
      await test("html-embedded-image",async()=>{const b=await htmlToPdf('<p>Embedded image</p><img src="'+imageCanvas.toDataURL()+'">');check((await extractEmbeddedPdfImages(b)).length>0,"Embedded HTML image lost");});
      await test("pdf-to-excel-combined",async()=>{const wb=XLSX.read(await pdfToExcel(base,{oneSheetPerPage:false}),{type:"array"});check(wb.SheetNames.length===1,"Combined export created multiple sheets");});
      await test("pdf-to-tiff",async()=>{const r=await pdfToTiff(base,{dpi:72,colorMode:"bw",compression:"packbits"});check(r.pageCount===2&&r.bytes[0]===73&&r.bytes[2]===42,"Invalid TIFF output");});
      await test("pdf-size-analyzer",async()=>{check((await analyzePdfSize(base)).pageCount===2,"Analysis count incorrect");});
      await test("alternate-mix",async()=>{await pdf((await alternateMixPdfs([{name:"a",bytes:base},{name:"b",bytes:base}])).bytes,4);});
      await test("flip-pdf",async()=>{await pdf(await flipPdf(base,"both"),2);});
      await test("multiple-pages-per-sheet",async()=>{await pdf((await imposeNupPdf(base,{cols:2,rows:1})).bytes,1);});
      await test("bates-numbering",async()=>{const r=await applyBatesNumbering([{name:"a.pdf",bytes:base}],{prefix:"DOC-",suffix:"",startNumber:1,digits:4,position:"bottom-right"});check((await extractTextFromPdf(r.bytes)).fullText.includes("DOC-0002"),"Bates continuation missing");});
      await test("split-by-text",async()=>{const sections=await findTextSplitPoints(base,"EDITMYPDF");const z=await JSZip.loadAsync(await exportSplitSectionsZip(base,sections,"a.pdf"));check(Object.keys(z.files).length===2,"Text sections missing");});
      await test("split-by-bookmarks",async()=>{const d=await PDFDocument.load(base);const item=d.context.obj({Title:PDFString.of("Chapter two"),Dest:[d.getPage(1).ref,PDFName.of("Fit")]});const ref=d.context.register(item);const root=d.context.obj({Type:"Outlines",First:ref,Last:ref,Count:1});const rootRef=d.context.register(root);item.set(PDFName.of("Parent"),rootRef);d.catalog.set(PDFName.of("Outlines"),rootRef);const sections=await findBookmarkSplitPoints(await d.save());check(sections.length===2&&sections[0].startPage===1&&sections[1].startPage===2,"Bookmark introduction or destination missing");});
      await test("split-in-half",async()=>{await pdf((await splitPdfInHalf(base,"slice-vertical","a.pdf")).bytes,4);});
      await test("split-by-size",async()=>{const r=await splitPdfBySize(base,1024*1024,"a.pdf");check(r.parts.length===1,"Size split missing");});
      await test("text-to-handwriting",async()=>{const cs=renderTextToHandwritingCanvases("Sample handwritten text");await pdf(await canvasesToPdf(cs),1);cs.forEach(c=>{c.width=0;c.height=0;});});
      await test("pdf-to-handwriting",async()=>{const cs=renderTextToHandwritingCanvases((await extractTextFromPdf(base)).fullText);await pdf(await canvasesToPdf(cs));cs.forEach(c=>{c.width=0;c.height=0;});});
      await test("extract-images", async () => {
        const b = await scanToPdf([{ dataUrl: imageCanvas.toDataURL() }]);
        const images = await extractEmbeddedPdfImages(b);
        check(images.length === 1, "Embedded JPEG image not found");
        check(images[0].width === 400 && images[0].height === 160, "Extracted image dimensions differ");
        const image = new Image();
        image.src = images[0].dataUrl;
        await image.decode();
        const out = document.createElement("canvas");
        out.width = 400; out.height = 160;
        const ctx = out.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, 400, 160).data;
        check(pixels[0] > 240 && pixels.some((v, i) => i % 4 === 0 && v < 40), "Extracted PNG lost the printed text");
      });
      await test("auto-redact-pii",async()=>{const d=await PDFDocument.create();d.addPage([400,600]).drawText("Email qa@example.test",{x:30,y:500,size:16});const b=await d.save();const matches=await scanPdfForPii(b,new Set(["email"]));check(matches.length===1,"PII email missed");const result=await applyAutoRedactPii(b,matches);check(!(await extractTextFromPdf(result.bytes)).fullText.includes("qa@example.test"),"PII text remains");});
      await test("redaction-checker",async()=>{check((await checkPdfRedactions(base)).pageCount===2,"Redaction audit failed");});
      await test("gst-filing-prep",async()=>{const r=await prepareGstFilingPdfs([{name:"a.pdf",bytes:base}],{preset:"custom",maxMbPerPart:1,maxParts:5,compressFirst:false});check(r.parts.length>0&&r.zipBytes.length>0,"GST filing bundle missing");});
      await test("pdf-to-pdfa",async()=>{const r=await convertToPdfA(base,{mode:"archival-raster",dpi:72});await pdf(r.bytes,2);check(r.checks.length>0,"Archival checks missing");});
      await test("large-invoice",async()=>{const items=Array.from({length:100},(_,i)=>({description:"Product "+i+" long description with the full item text preserved",hsn:"",qty:1,unit:"pcs",rate:100,discount:0,gstRate:18}));const r=await generateInvoicePdf({id:"q",number:"LONG",date:"2026-11-29",seller:{name:"Shop",address:"Address",gstin:"",state:"36"},buyer:{name:"Buyer",address:"Address",state:"36"},items});const t=(await extractTextFromPdf(r.bytes)).fullText;check(t.includes("Product 99")&&t.includes("Authorised Signatory"),"Invoice dropped items or totals");});
      await test("long-receipt",async()=>{const lines=Array.from({length:100},(_,i)=>({name:"Receipt product "+i,sku:"Q",qty:1,rate:1,gstRate:0,discount:0}));const b=await generateReceiptPdf({id:"q",number:"LONG",date:"2026-11-29",lines,subtotal:100,tax:0,total:100,payment:"cash",paid:100,change:0},"QA shop");check((await extractTextFromPdf(b)).fullText.includes("Receipt product 99"),"Receipt dropped items");});
      await test("crop-rotation-resize-render",async()=>{for(const angle of [0,90,180,270]){const d=await PDFDocument.create();const p=d.addPage([400,500]);p.drawRectangle({x:70,y:110,width:50,height:50,color:(await import("pdf-lib")).rgb(1,0,0)});p.drawRectangle({x:200,y:300,width:30,height:70,color:(await import("pdf-lib")).rgb(0,0,1)});p.setCropBox(50,100,220,300);p.setRotation(degrees(angle));const b=await d.save();const w=angle%180?300:220,h=angle%180?220:300;const resized=await resizePdfPages(b,{pageSize:"custom",customWidth:w,customHeight:h});const a=document.createElement("canvas"),c=document.createElement("canvas");await renderPageToCanvas(b,1,a,1);await renderPageToCanvas(resized,1,c,1);check(a.width===c.width&&a.height===c.height,"Visible dimensions changed at "+angle);const aa=a.getContext("2d")!.getImageData(0,0,w,h).data,cc=c.getContext("2d")!.getImageData(0,0,w,h).data;let error=0;for(let i=0;i<aa.length;i++)error+=Math.abs(aa[i]-cc[i]);check(error/aa.length<2,"Visible pixels changed at "+angle);a.width=c.width=0;}});


      await test("redact-rendered-pixels", async () => {
        const input = await PDFDocument.create();
        const sheet = input.addPage([300, 400]);
        sheet.setCropBox(20, 30, 250, 320);
        sheet.setRotation(degrees(90));
        sheet.drawText("Private gyp", { x: 40, y: 180, size: 23, color: rgb(1, 0, 0) });
        sheet.drawRectangle({ x: 40, y: 100, width: 30, height: 18, color: rgb(0, 0, 1) });
        const source = await input.save();
        const output = await redactPdf(source, { searchTerms: ["Private gyp"] });
        const countColors = async (bytes: Uint8Array) => {
          const canvas = document.createElement("canvas");
          try {
            await renderPageToCanvas(bytes, 1, canvas, 1);
            const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
            let red = 0, blue = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] - data[i+1] > 30 && data[i] - data[i+2] > 30) red++;
              if (data[i+2] - data[i] > 100 && data[i+2] - data[i+1] > 100) blue++;
            }
            return { red, blue };
          } finally { canvas.width = canvas.height = 0; }
        };
        const before = await countColors(source), after = await countColors(output.bytes);
        check(before.red > 80 && after.red === 0, "Original colored text pixels survived redaction or were absent in the input");
        check(after.blue > 400, "Redaction removed the unrelated page marker");
      });
      await test("redact-across-text-items",async()=>{const d=await PDFDocument.create();const p=d.addPage([400,600]);p.drawText("secret",{x:30,y:500,size:12});p.drawText("value",{x:75,y:500,size:12,font:await d.embedFont((await import("pdf-lib")).StandardFonts.HelveticaBold)});const r=await redactPdf(await d.save(),{searchTerms:["secret value"]});check(r.redactedCount>=2&&r.verified,"A phrase spanning text items was missed");});
      await test("custom-pii-empty-match",async()=>{const r=await scanPdfForPii(base,new Set(["custom"]),"^|$");check(r.length===0,"Empty matches must not generate redaction boxes");});
      await test("unicode-form-values",async()=>{const d=await PDFDocument.load(base);const field=d.getForm().createTextField("Hindi");field.addToPage(d.getPage(0),{x:30,y:250,width:250,height:30});const b=await fillForm(await d.save(),{Hindi:"हिन्दी"});check((await listFormFields(b))[0].value==="हिन्दी","Unicode form value was lost");});
      await test("epub-attribute-order",async()=>{const z=new JSZip();z.file("META-INF/container.xml","<container><rootfiles><rootfile full-path='book/content.opf'/></rootfiles></container>");z.file("book/content.opf","<package><metadata><dc:title xmlns:dc='http://purl.org/dc/elements/1.1/'>Title</dc:title></metadata><manifest><item href='chapters/one.xhtml' media-type='application/xhtml+xml' id='one'/></manifest><spine><itemref idref='one'/></spine></package>");z.file("book/chapters/one.xhtml","<html><body><p>CHAPTER_SURVIVED</p></body></html>");const b=await ebookToPdf(new File([await z.generateAsync({type:"uint8array"}) as BlobPart],"book.epub"));check((await extractTextFromPdf(b)).fullText.includes("CHAPTER_SURVIVED"),"Valid EPUB attribute order or single quotes rejected");});
      await test("image-export-dimensions",async()=>{const pages=await convertPdfToImages(base,"a.pdf",{format:"png",scale:1,quality:1});check(pages[0].width===400&&pages[0].height===600,"Image dimensions not reported");pages.forEach(p=>URL.revokeObjectURL(p.dataUrl));});
      await test("scanned-pptx",async()=>{const scanned=await scanToPdf([{dataUrl:imageCanvas.toDataURL()}]);const bytes=await pdfToPptx(scanned);const zip=await JSZip.loadAsync(bytes);check(Object.keys(zip.files).some(p=>p.startsWith("ppt/media/")&&!zip.files[p].dir),"Scanned page produced an empty slide");});
      await test("pdfa-named-content",async()=>{const d=await PDFDocument.load(base);d.addJavaScript("test","void(0)");await d.attach(new Uint8Array([1,2]),"attachment.txt");const r=await convertToPdfA(await d.save(),{mode:"vector-sanitize"});await pdf(r.bytes,2);check(!r.allPassed,"Structural checks must not certify PDF/A conformance");});
      await test("render-output-preview",async()=>{const sample=await htmlToPdf("<h1>Export verification</h1><p>Inline <strong>bold</strong> and <em>italic</em> stay on the same line.</p><p>Café Ω Привет हिन्दी తెలుగు</p><table><tr><th>Item</th><th>Details</th></tr><tr><td>Complete text</td><td>"+"Long content wraps without clipping. ".repeat(10)+"END OF CELL</td></tr></table>");const canvas=document.createElement("canvas");await renderPageToCanvas(sample,1,canvas,1);setPreview(canvas.toDataURL());canvas.width=0;canvas.height=0;});

      await test("ocr",async()=>{const scanned=await scanToPdf([{dataUrl:imageCanvas.toDataURL()}],{pageSize:"fit"});const r=await ocrPdf(scanned,{dpi:150});check(r.text.includes("HELLO"),"OCR recognition missing");check((await extractTextFromPdf(r.bytes!)).fullText.includes("HELLO"),"Searchable text layer missing");});
      setStatus("Complete");
    } catch(e) { setStatus("Setup failed: "+String(e)); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-4xl p-8"><h1 className="text-2xl font-bold">Browser engine verification</h1><p>Synthetic documents only. This checks output structure and content, not every layout.</p><button className="primary-button my-4" disabled={busy} onClick={run}>Run browser checks</button><button className="ml-4 underline" disabled={!results.length} onClick={()=>downloadBytes(new TextEncoder().encode(JSON.stringify(results,null,2)),"browser-tool-results.json","application/json")}>Download results</button><p role="status">{status} · {results.filter(r=>r.passed).length}/{results.length} passed</p>{preview && <img src={preview} alt="Text and layout output preview" className="my-4 max-w-full border border-border" />}<table className="w-full text-left text-sm"><thead><tr><th>Tool</th><th>Result</th><th>Evidence</th></tr></thead><tbody>{results.map(r=><tr key={r.tool}><td className="py-2">{r.tool}</td><td>{r.passed?"PASS":"FAIL"}</td><td>{r.detail}</td></tr>)}</tbody></table></div>;
}
