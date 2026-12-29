import { homography, diagonalCenter, warpPixels } from './scan-engine.js';
import { matchQrSet, CORNERS, rectPixels } from './scan-layout.js';
import { qrRegions, readRegion, collectDetection } from './qr-detect.js';
export function canvasOf(width,height){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
export async function decodePhoto(file){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('PNG, JPG 또는 WebP 카드 사진을 선택하세요.');
  if(file.size>20*1024*1024)throw new Error('사진은 20MB 이하로 넣어 주세요.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    if(img.naturalWidth*img.naturalHeight>48000000)throw new Error('사진을 4,800만 화소 이하로 줄여 주세요.');
    const scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
    const c=canvasOf(Math.round(img.naturalWidth*scale),Math.round(img.naturalHeight*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;
  }finally{URL.revokeObjectURL(url);}
}
export async function detectCard(source,layout,onProgress=()=>{}){
  if(typeof globalThis.jsQR!=='function')throw new Error('QR 판독 파일을 읽지 못했습니다.');
  const pixels=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,source.width,source.height),found=[];
  for(const region of qrRegions(source.width,source.height)){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    collectDetection(found,readRegion(pixels,region,globalThis.jsQR));onProgress(found.length);
  }
  const detections=found.map(d=>({payload:d.payload,point:diagonalCenter(d.corners)}));
  const template=matchQrSet(detections.map(d=>d.payload),layout);
  return {template,points:CORNERS.map(corner=>detections.find(d=>d.payload===template.qr_payloads[corner]).point)};
}
export async function extractCutouts(source,points,template,layout){
  const target=CORNERS.map(corner=>layout.marker_center_xy_mm[corner].map(v=>v*8));
  const map=homography(target,points);
  const input=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,source.width,source.height);
  const corrected=canvasOf(1188,1680);corrected.getContext('2d').putImageData(new ImageData(warpPixels(input,1188,1680,map),1188,1680),0,0);
  function crop(rect){const [x,y,w,h]=rectPixels(rect);const c=canvasOf(w,h);c.getContext('2d').drawImage(corrected,x,y,w,h,0,0,w,h);return c;}
  const character=crop(layout.character_rect_mm),context=character.getContext('2d');
  const mask=new Image();mask.src=globalThis.BONGBONG_MASKS[template.id].mask;await mask.decode();
  context.globalCompositeOperation='destination-in';context.drawImage(mask,0,0,character.width,character.height);context.globalCompositeOperation='source-over';
  const speech=crop(layout.speech_bubble_rect_mm),s=speech.getContext('2d');
  // Fixed template silhouette: white paper OUTSIDE the bubble is transparent.
  // Rounded body at x=20.25..128.25, y=30..55; tail tip y=60, base y=55.
  const bubbleMask=canvasOf(speech.width,speech.height),m=bubbleMask.getContext('2d');
  m.fillStyle='#fff';m.beginPath();m.roundRect(0,0,speech.width,25*8,7*8);m.fill();
  m.beginPath();m.moveTo(48.75*8,24.7*8);m.lineTo(54*8,30*8);m.lineTo(60.75*8,24.7*8);m.closePath();m.fill();
  s.globalCompositeOperation='destination-in';s.drawImage(bubbleMask,0,0);s.globalCompositeOperation='source-over';
  return{templateId:template.id,character:character.toDataURL('image/png'),speech:speech.toDataURL('image/png')};
}
