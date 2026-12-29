import {canvasOf,detectCard} from './scanner.js';
// A card must be stable in two successive readings. After capture, no second
// capture is allowed until TWO readings contain no QR at all.
export class CaptureGate {
 constructor(){this.locked=false;this.previous=null;this.empty=0;}
 observe(result,count,width,height){
  if(this.locked){this.empty=count===0?this.empty+1:0;if(this.empty>=2){this.locked=false;this.previous=null;}return false;}
  if(!result){this.previous=null;return false;}
  const current={id:result.template.id,points:result.points.map(([x,y])=>[x/width,y/height])};
  const stable=this.previous?.id===current.id&&current.points.every((p,i)=>Math.hypot(p[0]-this.previous.points[i][0],p[1]-this.previous.points[i][1])<.012);
  this.previous=current;if(stable){this.locked=true;this.empty=0;return true;}return false;
 }
}
export class CameraScanner {
 constructor(video,layout,{onStatus,onCapture,isPaused}){Object.assign(this,{video,layout,onStatus,onCapture,isPaused});this.gate=new CaptureGate();this.version=0;this.stream=null;}
 async start(){
  this.stop();const version=this.version;
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('카메라는 HTTPS에서 지원 브라우저로 열어 주세요. 사진 업로드도 사용할 수 있습니다.');
  const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}}});
  if(version!==this.version){stream.getTracks().forEach(t=>t.stop());return;}
  this.stream=stream;this.video.srcObject=stream;await this.video.play();
  if(version!==this.version)return;
  this.onStatus('카메라가 켜졌어요. 자른 카드 한 장의 QR 네 개가 모두 보이게 놓아 주세요.');this.loop(version);
 }
 stop(){this.version++;clearTimeout(this.timer);this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.srcObject=null;this.gate=new CaptureGate();}
 frame(){
  const scale=Math.min(1,1200/Math.max(this.video.videoWidth,this.video.videoHeight));
  const c=canvasOf(Math.round(this.video.videoWidth*scale),Math.round(this.video.videoHeight*scale));
  if(!c.width||!c.height)throw new Error('카메라 영상을 준비하고 있어요. 잠시 뒤 다시 촬영하세요.');
  c.getContext('2d').drawImage(this.video,0,0,c.width,c.height);return c;
 }
 async loop(version){
  if(version!==this.version||!this.stream)return;
  try{
   if(!this.isPaused()){
    const frame=this.frame();let result=null,count=0;
    try{result=await detectCard(frame,this.layout,n=>{count=n;});}catch{/* missing, mixed or duplicate markers must never auto-capture */}
    if(version!==this.version)return;
    const capture=this.gate.observe(result,count,frame.width,frame.height);
    this.onStatus(this.gate.locked?'촬영한 카드를 치워 주세요. 같은 종이는 다시 자동 촬영하지 않아요.':result?'QR 네 개 확인 · 흔들림을 확인하고 있어요…':`QR ${count}/4개 확인 · 카드 네 모서리를 보여 주세요.`);
    if(capture)await this.onCapture(frame,result,()=>version===this.version);
   }
  }catch(error){if(version===this.version)this.onStatus(`자동 스캔 재시도 중: ${error.message}`);}
  if(version===this.version)this.timer=setTimeout(()=>this.loop(version),500);
 }
}
