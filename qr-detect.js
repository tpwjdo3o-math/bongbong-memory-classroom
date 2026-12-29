// jsQR searches for ONE QR. Partitioning avoids mixing finder patterns of
// different corner markers. Retain physical duplicates to reject uncut sheets.
export function qrRegions(width,height){
 const regions=[];
 for(const [columns,rows] of [[2,2],[4,2],[2,4]])for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  const left=Math.floor(x*width/columns),top=Math.floor(y*height/rows),right=Math.ceil((x+1)*width/columns),bottom=Math.ceil((y+1)*height/rows);
  regions.push({left,top,width:right-left,height:bottom-top});
 }
 return regions;
}
export function readRegion(image,region,decode){
 const {left,top,width,height}=region,data=new Uint8ClampedArray(width*height*4);
 for(let row=0;row<height;row++)data.set(image.data.subarray(((top+row)*image.width+left)*4,((top+row)*image.width+left+width)*4),row*width*4);
 const code=decode(data,width,height,{inversionAttempts:'dontInvert'});if(!code)return null;
 const l=code.location;
 return {payload:code.data,corners:[l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner].map(p=>[p.x+left,p.y+top])};
}
export function collectDetection(found,detection){
 if(!detection)return;
 const middle=detection.corners.reduce((p,q)=>[p[0]+q[0]/4,p[1]+q[1]/4],[0,0]);
 if(!found.some(d=>d.payload===detection.payload&&Math.hypot(d.middle[0]-middle[0],d.middle[1]-middle[1])<15))found.push({...detection,middle});
}
