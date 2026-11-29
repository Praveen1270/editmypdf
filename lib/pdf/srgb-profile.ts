/** ICC v2 RGB matrix/TRC profile, using sampled IEC sRGB transfer curves and D50 primaries. */
export function buildSrgbIccProfile(): Uint8Array {
  const ascii = (s: string) => Uint8Array.from(s, c => c.charCodeAt(0));
  const xyz = (x: number, y: number, z: number) => {
    const b = new Uint8Array(20), v = new DataView(b.buffer); b.set(ascii("XYZ "));
    [x,y,z].forEach((n,i) => v.setInt32(8+i*4,Math.round(n*65536))); return b;
  };
  const description = "sRGB IEC61966-2.1\0", desc = new Uint8Array(90+description.length);
  desc.set(ascii("desc")); new DataView(desc.buffer).setUint32(8,description.length); desc.set(ascii(description),12);
  const copyright = ascii("text\0\0\0\0Public domain sRGB matrix and transfer function\0");
  const count = 4096, curve = new Uint8Array(12+count*2), cv = new DataView(curve.buffer);
  curve.set(ascii("curv")); cv.setUint32(8,count);
  for (let i=0;i<count;i++) { const v=i/(count-1); const linear=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4); cv.setUint16(12+i*2,Math.round(linear*65535)); }
  const tags: [string,Uint8Array][] = [["desc",desc],["wtpt",xyz(.9642,1,.8249)],["rXYZ",xyz(.4360747,.2225045,.0139322)],["gXYZ",xyz(.3850649,.7168786,.0971045)],["bXYZ",xyz(.1430804,.0606169,.7141733)],["rTRC",curve],["gTRC",curve],["bTRC",curve],["cprt",copyright]];
  let size=132+tags.length*12; const offsets=new Map<Uint8Array,number>();
  for (const [,bytes] of tags) if (!offsets.has(bytes)) { offsets.set(bytes,size); size+=bytes.length; size=(size+3)&~3; }
  const out = new Uint8Array(size), view = new DataView(out.buffer);
  view.setUint32(0,size); view.setUint32(8,0x02100000);
  out.set(ascii("mntrRGB XYZ "),12); view.setUint16(24,2026);view.setUint16(26,1);view.setUint16(28,1);
  out.set(ascii("acsp"),36);view.setUint32(64,1);
  [.9642,1,.8249].forEach((n,i)=>view.setInt32(68+i*4,Math.round(n*65536)));
  view.setUint32(128,tags.length);
  tags.forEach(([tag,bytes],i)=>{const at=132+i*12;out.set(ascii(tag),at);view.setUint32(at+4,offsets.get(bytes)!);view.setUint32(at+8,bytes.length);out.set(bytes,offsets.get(bytes)!);});
  return out;
}
