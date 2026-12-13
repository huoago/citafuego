export interface RestoreOptions {
 strength?:number; damage?:number; detail?:number; tone?:number; denoise?:number; monochrome?:boolean; neural?:boolean; deblur?:boolean;
}
export function restorePixels(data:Uint8ClampedArray,width:number,height:number,options?:RestoreOptions,report?:(progress:number)=>void):{pixels:Uint8ClampedArray;repaired:number};
