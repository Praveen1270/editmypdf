import {
  PDFDocument,
  PDFTextField,
  PDFCheckBox,
  PDFRadioGroup,
  PDFDropdown,
  PDFOptionList,
} from "pdf-lib";

export interface FormFieldInfo {
  name: string;
  type: "PDFTextField" | "PDFCheckBox" | "PDFRadioGroup" | "PDFDropdown" | "PDFOptionList" | "Other";
  value: string;
  options?: string[];
  isReadOnly?: boolean;
}

export async function listFormFields(pdfBytes: Uint8Array): Promise<FormFieldInfo[]> {
  const doc = await PDFDocument.load(pdfBytes.slice(), { ignoreEncryption: false });
  const form = doc.getForm();
  const fields = form.getFields();

  return fields.map((f) => {
    let type: FormFieldInfo["type"] = "Other";
    let options: string[] | undefined;
    let isReadOnly = false;

    try {
      isReadOnly = f.isReadOnly();
    } catch {
      /* ignore */
    }

    if (f instanceof PDFTextField) {
      type = "PDFTextField";
    } else if (f instanceof PDFCheckBox) {
      type = "PDFCheckBox";
    } else if (f instanceof PDFRadioGroup) {
      type = "PDFRadioGroup";
      try {
        options = f.getOptions();
      } catch {
        /* ignore */
      }
    } else if (f instanceof PDFDropdown) {
      type = "PDFDropdown";
      try {
        options = f.getOptions();
      } catch {
        /* ignore */
      }
    } else if (f instanceof PDFOptionList) {
      type = "PDFOptionList";
      try {
        options = f.getOptions();
      } catch {
        /* ignore */
      }
    }

    let value = "";
    try {
      if (f instanceof PDFTextField) {
        value = f.getText() || "";
      } else if (f instanceof PDFCheckBox) {
        value = f.isChecked() ? "true" : "false";
      } else if (f instanceof PDFRadioGroup) {
        value = f.getSelected() || "";
      } else if (f instanceof PDFDropdown) {
        value = f.getSelected()?.join(", ") || "";
      } else if (f instanceof PDFOptionList) {
        value = f.getSelected()?.join(", ") || "";
      }
    } catch {
      /* ignore */
    }

    return { name: f.getName(), type, value, options, isReadOnly };
  });
}


import { PDFContentStream, PDFArray, PDFName, rgb } from "pdf-lib";
import { createTextLayout } from "./text-layout";
export async function fillForm(pdfBytes: Uint8Array, values: Record<string,string>): Promise<Uint8Array> {
  const doc=await PDFDocument.load(pdfBytes.slice()), form=doc.getForm();
  const {StandardFonts}=await import("pdf-lib"), font=await doc.embedFont(StandardFonts.Helvetica);
  for(const [name,value] of Object.entries(values)) {
    const field=form.getFieldMaybe(name);
    if(!field)throw new Error(`Form field “${name}” was not found.`);
    if(field.isReadOnly())continue;
    try {
      if(field instanceof PDFTextField) {
        field.setText(value);
        let standard=true;try{font.encodeText(value);}catch{standard=false;}
        if(standard)field.updateAppearances(font);
        else {
          const layout=await createTextLayout(doc,value);
          for(const widget of field.acroField.getWidgets()) {
            const {width,height}=widget.getRectangle(),padding=3;
            if(width<=padding*2||height<=padding*2)throw new Error("The form field is too small to display text.");
            let size=Math.min(Number(field.acroField.getDefaultAppearance()?.match(/([\d.]+)\s+Tf/)?.[1])||12,height-padding*2);
            let lines=field.isMultiline()?layout.wrap(value,width-padding*2,size):[value.replace(/\r?\n/g," ")];
            while(size>1&&(lines.length*(size+2)>height-padding*2||lines.some(line=>layout.measure(line,size)>width-padding*2))){size=Math.max(1,size-.5);lines=field.isMultiline()?layout.wrap(value,width-padding*2,size):lines;}
            const temp=doc.addPage([width,height]);
            temp.drawRectangle({x:0,y:0,width,height,color:rgb(1,1,1),borderWidth:1,borderColor:rgb(.6,.6,.6)});
            for(let i=0;i<lines.length;i++){
              const line=lines[i],alignment=field.getAlignment(),tw=layout.measure(line,size);
              const x=alignment===1?(width-tw)/2:alignment===2?width-padding-tw:padding;
              layout.draw(temp,line,x,height-padding-size-i*(size+2),size);
            }
            const array=temp.node.Contents() as PDFArray;
            const chunks=Array.from({length:array.size()},(_,i)=>(doc.context.lookup(array.get(i)) as PDFContentStream).getUnencodedContents());
            const bytes=new Uint8Array(chunks.reduce((n,b)=>n+b.length,0));let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
            const appearance=doc.context.stream(bytes,{Type:"XObject",Subtype:"Form",BBox:[0,0,width,height],Resources:temp.node.Resources()!});
            widget.setNormalAppearance(doc.context.register(appearance));doc.removePage(doc.getPageCount()-1);
          }
          form.markFieldAsClean(field.ref);
        }
      } else if(field instanceof PDFCheckBox) {
        if(["true","1","yes","on"].includes(value.toLowerCase()))field.check();else field.uncheck();
      } else if(field instanceof PDFRadioGroup||field instanceof PDFDropdown||field instanceof PDFOptionList)field.select(value);
    }catch(error:any){throw new Error(`Could not fill “${name}”: ${error?.message||"Invalid field value"}`);}
  }
  form.updateFieldAppearances(font);
  return doc.save();
}
