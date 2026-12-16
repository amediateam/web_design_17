// Independent candidate; explicit integer-zero rectangle policy only.
// Preserve native conversion, negative extents, out-of-bounds behavior and errors otherwise.
export function readback(ctx,x,y,w,h){
 if(typeof w==='number'&&typeof h==='number'&&Number.isInteger(w)&&Number.isInteger(h)&&w>=-2147483648&&w<=2147483647&&h>=-2147483648&&h<=2147483647&&(w===0||h===0))
  return {status:'SKIPPED_ZERO_EXTENT',image:null};
 return {status:'READ',image:ctx.getImageData(x,y,w,h)};
}
