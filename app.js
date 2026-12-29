import { Exhibition } from './exhibition.js';
import { validateLayout } from './scan-layout.js';
import { decodePhoto, detectCard, extractCutouts } from './scanner.js';
import { CameraScanner } from './camera.js';
const $ = id => document.getElementById(id);
let exhibition = new Exhibition();
let objectUrls = [];
let previousIntro = null, scanSource=null, pendingCutouts=null, manualPoints=[], demoMode=false;
let camera=null;
$('guides').hidden=true;
const positions = Array.from({length:25},(_,i)=>{
  const row=Math.floor(i/5),scale=.76+row*.055;
  return{x:800+(i%5-2)*252*scale,y:510+row*68,scale};
});
positions.push(...Array.from({length:5},(_,i)=>({x:1430,y:510+i*67,scale:.78+i*.055})));
for (const [index,{x,y}] of positions.entries()) {
  if(index<25){
    const desk=new Image();desk.src='assets/student-desk-v2.png';desk.alt='';desk.className='desk-sprite';desk.dataset.seat=String(index+1);
    desk.style.left=`${x/16}%`;desk.style.top=`${(y+20)/9}%`;desk.style.width=`${11.8*positions[index].scale}%`;desk.style.zIndex=String(Math.floor(index/5)*10+1);$('furniture').append(desk);
  }
  const guide = document.createElement('span');
  guide.className = `guide ${index>=25?'walker':''}`;
  guide.style.left = `${x/16}%`; guide.style.top = `${(y-18)/9}%`;
  guide.textContent = String(index+1).padStart(2,'0'); $('guides').append(guide);
}
function changePage(name) {
  const allowed = ['classroom','templates','scan','admin'];
  if (!allowed.includes(name)) name = 'classroom';
  if(name!=='scan'&&camera){camera.stop();$('camera-controls').hidden=true;}
  for (const page of document.querySelectorAll('.page')) page.hidden = page.id !== name;
  for (const button of document.querySelectorAll('[data-page]')) {
    if (button.dataset.page === name) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }
}
for (const button of document.querySelectorAll('[data-page]')) button.addEventListener('click',()=>{location.hash=button.dataset.page;});
addEventListener('hashchange',()=>changePage(location.hash.slice(1))); changePage(location.hash.slice(1));
$('show-guides').addEventListener('change',event=>{$('guides').hidden=!event.target.checked;});
$('motion').addEventListener('change',event=>{$('scene').classList.toggle('still',!event.target.checked);});
$('fullscreen').addEventListener('click',async()=>{
  try {
    if (!document.fullscreenEnabled) throw new Error('이 브라우저는 전체화면을 지원하지 않습니다. TV 브라우저의 전체화면 메뉴를 사용하세요.');
    await $('exhibition-shell').requestFullscreen();
  } catch(error) { $('status').textContent = error.message; }
});
$('preview-form').addEventListener('submit',async event=>{
  event.preventDefault(); const button=$('extract-work'); button.disabled=true;pendingCutouts=null;manualPoints=[];$('cutout-preview').hidden=true;
  try {
    $('scan-status').textContent='카드 사진에서 QR을 찾고 있어요…';
    scanSource=await decodePhoto($('character-file').files[0]);
    $('manual-area').hidden=true; drawManual();
    const {points,template}=await detectCard(scanSource,globalThis.BONGBONG_LAYOUT,count=>{$('scan-status').textContent=`QR ${count}개 확인 중…`;});
    await finishExtraction(points,template);
  } catch(error) {if(scanSource){$('manual-area').hidden=false;drawManual();}$('scan-status').textContent=`${error.message} 아래에서 도안을 고르고 QR 중심 네 점을 수동 지정할 수 있습니다.`;}
  finally {button.disabled=false;}
});
async function finishExtraction(points,template){
  $('scan-status').textContent=`${template.name} · 원근 보정 후 봉봉이와 말풍선의 누끼를 따고 있어요…`;
  await new Promise(resolve=>requestAnimationFrame(resolve));
  pendingCutouts=await extractCutouts(scanSource,points,template,globalThis.BONGBONG_LAYOUT);
  $('cutout-character').src=pendingCutouts.character;$('cutout-speech').src=pendingCutouts.speech;
  $('cutout-preview').hidden=false;$('manual-area').hidden=true;
  $('scan-status').textContent=`${template.id} · 종이 배경과 QR을 제외했습니다. 흰 부분·손글씨·발·장식이 잘 보이는지 확인하세요.`;
}
camera=new CameraScanner($('camera-video'),globalThis.BONGBONG_LAYOUT,{
 onStatus:message=>{$('camera-status').textContent=message;},
 isPaused:()=>!!pendingCutouts||$('extract-work').disabled,
 onCapture:async(source,result,isCurrent)=>{
  $('extract-work').disabled=true;
  try{
   const cutouts=await extractCutouts(source,result.points,result.template,globalThis.BONGBONG_LAYOUT);
   if(!isCurrent())return;
   scanSource=source;pendingCutouts=cutouts;$('cutout-character').src=cutouts.character;$('cutout-speech').src=cutouts.speech;
   $('cutout-preview').hidden=false;$('manual-area').hidden=true;
   $('scan-status').textContent=`${result.template.name} 자동 촬영 완료 · 봉봉이와 손글씨 말풍선만 추출했어요. 확인 후 아래 버튼을 누르세요.`;
  }finally{$('extract-work').disabled=false;}
 }
});
$('start-camera').addEventListener('click',async()=>{
 $('start-camera').disabled=true;$('camera-controls').hidden=false;
 try{await camera.start();}
 catch(error){camera.stop();$('camera-controls').hidden=true;$('camera-status').textContent=error.name==='NotAllowedError'?'카메라 권한을 허용해 주세요. 허용할 수 없으면 아래 사진 업로드를 사용하세요.':`카메라를 열지 못했어요: ${error.message}`;}
 finally{$('start-camera').disabled=false;}
});
$('stop-camera').addEventListener('click',()=>{camera.stop();$('camera-controls').hidden=true;$('camera-status').textContent='카메라를 껐어요.';});
$('capture-camera').addEventListener('click',async()=>{
 if(!camera.stream||$('extract-work').disabled)return;
 $('extract-work').disabled=true;pendingCutouts=null;$('cutout-preview').hidden=true;
 try{
  camera.gate.locked=true;scanSource=camera.frame();manualPoints=[];
  const result=await detectCard(scanSource,globalThis.BONGBONG_LAYOUT);await finishExtraction(result.points,result.template);
 }catch(error){if(scanSource){$('manual-area').hidden=false;drawManual();}$('scan-status').textContent=`${error.message} QR 중심을 직접 지정할 수도 있어요.`;}
 finally{$('extract-work').disabled=false;}
});
addEventListener('pagehide',()=>camera?.stop());
function drawManual(){
  const c=$('manual-canvas');c.width=scanSource.width;c.height=scanSource.height;const ctx=c.getContext('2d');ctx.drawImage(scanSource,0,0);
  for(const [i,[x,y]] of manualPoints.entries()){ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fillStyle='#d54d28';ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 20px sans-serif';ctx.fillText(['TL','TR','BL','BR'][i],x+16,y);}
}
$('manual-canvas').addEventListener('pointerdown',async event=>{
  if(!scanSource||manualPoints.length>=4)return;
  const c=event.currentTarget,box=c.getBoundingClientRect();manualPoints.push([(event.clientX-box.left)*c.width/box.width,(event.clientY-box.top)*c.height/box.height]);drawManual();
  $('scan-status').textContent=`QR 중심 ${manualPoints.length}/4개 지정. 순서: TL → TR → BL → BR (도안의 방향 기준)`;
  if(manualPoints.length===4){try{const template=globalThis.BONGBONG_LAYOUT.templates.find(t=>t.id===$('manual-template').value);await finishExtraction(manualPoints,template);}catch(error){$('scan-status').textContent=error.message;}}
});
$('manual-reset').addEventListener('click',()=>{manualPoints=[];if(scanSource)drawManual();});
$('rescan').addEventListener('click',()=>{pendingCutouts=null;manualPoints=[];$('cutout-preview').hidden=true;$('preview-form').reset();$('scan-status').textContent='다른 카드 사진을 선택하세요.';});
$('add-work').addEventListener('click',()=>{
  if(!pendingCutouts)return;
  if(demoMode){exhibition=new Exhibition();demoMode=false;}
  if(exhibition.archive.size>=100){$('scan-status').textContent='로컬 미리보기 100개 제한입니다. 초기화 후 다시 확인하세요.';return;}
  exhibition.enqueue({id:crypto.randomUUID(),...pendingCutouts});pendingCutouts=null;
  $('cutout-preview').hidden=true;$('preview-form').reset();manualPoints=[];if(!camera.stream)location.hash='classroom';
  $('scan-status').textContent='이 기기 미리보기에 추가했어요. 카드를 치운 뒤 다음 카드를 놓아 주세요. TV 실시간 전송은 아직 연결되지 않았습니다.';
  $('status').textContent='봉봉이와 말풍선 누끼만 교실에 넣었어요. 이 기기에서만 확인하는 미리보기입니다.';render();
});
$('show-demo').addEventListener('click',()=>{
  exhibition=new Exhibition();demoMode=true;
  for(let i=0;i<30;i++){const t=globalThis.BONGBONG_LAYOUT.templates[i%5],id=`demo-${i}`;exhibition.archive.set(id,{id,character:globalThis.BONGBONG_MASKS[t.id].original,sample:true});exhibition.active.push({id,slot:i,enteredAt:performance.now()});}
  $('status').textContent='색칠 전 원본 도안의 누끼를 반복 배치한 30자리 예시입니다. 등록된 학생 작품은 아닙니다.';render();
});
$('reset').addEventListener('click',()=>{
  exhibition=new Exhibition(); previousIntro=null;demoMode=false;pendingCutouts=null;manualPoints=[];
  objectUrls.forEach(url=>URL.revokeObjectURL(url)); objectUrls=[];
  $('preview-form').reset();$('cutout-preview').hidden=true; $('intro-character').removeAttribute('src'); $('intro-speech').removeAttribute('src');
  $('status').textContent='미리보기를 초기화했어요. 파일은 서버에 저장되지 않았습니다.'; render();
});
function render() {
  exhibition.tick(performance.now());
  const intro=exhibition.introducing;
  const visible=new Set(exhibition.active.filter(item=>item.id!==intro?.id).map(item=>item.id));
  for (const node of [...$('actors').children]) if (!visible.has(node.dataset.id)) node.remove();
  for (const item of exhibition.active) {
    if (item.id===intro?.id) continue;
    let node=[...$('actors').children].find(node=>node.dataset.id===item.id);
    if (!node) {
      node=document.createElement('div');node.className=`actor ${item.slot>=25?'walker':''}`;node.dataset.id=item.id;
      const img=new Image();img.src=exhibition.archive.get(item.id).character;img.alt='';node.append(img);$('actors').append(node);
      node.style.setProperty('--delay',`${-(item.slot%4)}s`);node.style.width=`${9.2*positions[item.slot].scale}%`;node.style.zIndex=String(item.slot<25?Math.floor(item.slot/5)*10+3:60);
    }
    const pos=positions[item.slot];
    // Dedicated right aisle; no desk or wall crossing. More varied paths are a later stage.
    const moving=$('motion').checked && !matchMedia('(prefers-reduced-motion: reduce)').matches && item.slot>=25;
    node.style.left=`${(pos.x+(moving?Math.sin(performance.now()/3500+item.slot)*35:0))/16}%`;
    node.style.top=`${(pos.y+18)/9}%`;
  }
  $('intro').hidden=!intro;
  if (intro && previousIntro!==intro.id) {
    const work=exhibition.archive.get(intro.id);$('intro-character').src=work.character;
    $('intro-speech').hidden=!work.speech;
    if (work.speech) $('intro-speech').src=work.speech;
  }
  previousIntro=intro?.id??null;
  const active=exhibition.active.length,queue=exhibition.queue.length;
  $('scene-count').textContent=`교실 ${active} / 30 · 대기 ${queue}`;
  $('local-total').textContent=exhibition.archive.size;$('local-active').textContent=active;$('local-queue').textContent=queue;
}
render();setInterval(render,200);
async function loadLayout() {
  try {
    const layout=validateLayout(globalThis.BONGBONG_LAYOUT);
    for (const [index,template] of layout.templates.entries()) {
      const figure=document.createElement('figure');figure.className='template-card';
      const img=new Image();img.src=`assets/template-${index+1}.png`;img.alt=`${template.name} A4 2분할 원본 도안 미리보기`;img.loading='lazy';img.width=1400;img.height=990;
      const caption=document.createElement('figcaption');caption.textContent=template.name;
      const small=document.createElement('small');small.textContent=`${template.id} · PDF ${index+1}쪽`;caption.append(small);figure.append(img,caption);$('template-gallery').append(figure);
    }
    const facts=[['인쇄 용지',`${layout.print_page_mm.join(' × ')} mm / A4 가로 / 2장`],['카드 한 장',`${layout.page_mm.join(' × ')} mm`],['마커','QR Code / 네 모서리 / 바깥 상자 22 mm (여백 포함)'],['캐릭터 영역',layout.character_rect_mm.join(', ')],['말풍선 영역',layout.speech_bubble_rect_mm.join(', ')],['손글씨 영역',layout.speech_text_rect_mm.join(', ')],...Object.entries(layout.marker_center_xy_mm).map(([corner,point])=>[`${corner} QR 중심`,point.join(', ')])];
    for(const [name,value] of facts){const tr=document.createElement('tr');const th=document.createElement('th');th.scope='row';th.textContent=name;const td=document.createElement('td');td.textContent=value;tr.append(th,td);$('layout-details').append(tr);}
    $('layout-status').textContent='half-a4-v2 JSON의 크기·영역·중심·식별 정보가 내부 검사를 통과했습니다. 실제 카메라 QR 인식은 아직 미검증입니다.';
  }catch(error){$('layout-status').textContent=`규격 확인 실패: ${error.message} 로컬 서버로 실행했는지 확인하세요.`;}
}
loadLayout();
