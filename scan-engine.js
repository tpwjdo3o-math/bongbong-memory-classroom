// Perspective mapping is deterministic. It never redraws a student's work.
export function homography(from,to) {
  if(from.length!==4||to.length!==4)throw new Error('기준점 네 개가 필요합니다.');
  const rows=[];
  for(let i=0;i<4;i++){
    const [x,y]=from[i],[u,v]=to[i];
    rows.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);
  }
  for(let col=0;col<8;col++){
    let pivot=col;for(let r=col+1;r<8;r++)if(Math.abs(rows[r][col])>Math.abs(rows[pivot][col]))pivot=r;
    [rows[col],rows[pivot]]=[rows[pivot],rows[col]];
    const scale=rows[col][col];if(Math.abs(scale)<1e-9)throw new Error('기준점이 겹치거나 일직선입니다. 다시 지정하세요.');
    for(let j=col;j<9;j++)rows[col][j]/=scale;
    for(let r=0;r<8;r++)if(r!==col){const s=rows[r][col];for(let j=col;j<9;j++)rows[r][j]-=s*rows[col][j];}
  }
  return [...rows.map(row=>row[8]),1];
}
export function project(h,[x,y]){const z=h[6]*x+h[7]*y+1;return[(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z];}
export function diagonalCenter(corners){
  const h=homography([[0,0],[1,0],[1,1],[0,1]],corners);return project(h,[.5,.5]);
}
export function warpPixels(source,width,height,map){
  const output=new Uint8ClampedArray(width*height*4),sw=source.width,sh=source.height,src=source.data;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const z=map[6]*x+map[7]*y+1,sx=(map[0]*x+map[1]*y+map[2])/z,sy=(map[3]*x+map[4]*y+map[5])/z;
    const i=(y*width+x)*4;
    if(sx<0||sy<0||sx>=sw-1||sy>=sh-1){output[i]=output[i+1]=output[i+2]=255;output[i+3]=255;continue;}
    const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,a=(iy*sw+ix)*4,b=a+4,c=a+sw*4,d=c+4;
    for(let k=0;k<3;k++)output[i+k]=(src[a+k]*(1-fx)+src[b+k]*fx)*(1-fy)+(src[c+k]*(1-fx)+src[d+k]*fx)*fy;
    output[i+3]=255;
  }
  return output;
}
