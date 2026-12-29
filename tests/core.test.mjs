import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Exhibition } from '../exhibition.js';
import { validateLayout, matchQrSet, rectPixels } from '../scan-layout.js';
const layout=JSON.parse(await readFile(new URL('../assets/scan-layout.json',import.meta.url),'utf8'));
test('provided half-A4 geometry is consistent; exact crops at 8 px/mm',()=>{
  assert.equal(validateLayout(layout),layout);
  assert.deepEqual(rectPixels(layout.character_rect_mm),[106,488,976,976]);
  assert.deepEqual(rectPixels(layout.speech_bubble_rect_mm),[162,240,864,240]);
  assert.deepEqual(rectPixels(layout.speech_text_rect_mm),[202,272,784,144]);
  assert.deepEqual(layout.page_mm.map(n=>n*8),[1188,1680]);
});
test('all five QR sets match regardless of orientation/order',()=>{
  for(const template of layout.templates) assert.equal(matchQrSet(Object.values(template.qr_payloads).reverse(),layout).id,template.id);
});
test('reject missing corners, duplicate corners, mixed templates, and a full uncut A4 sheet',()=>{
  const qr=Object.values(layout.templates[0].qr_payloads);
  assert.throws(()=>matchQrSet(qr.slice(0,3),layout));
  assert.throws(()=>matchQrSet([qr[0],qr[0],qr[2],qr[3]],layout));
  assert.throws(()=>matchQrSet([...qr.slice(0,3),'BBH02-BR'],layout));
  assert.throws(()=>matchQrSet([...qr,...qr],layout));
});
test('reject a crop outside the card and an incorrect center',()=>{
  const bad=structuredClone(layout);bad.character_rect_mm[2]=150;assert.throws(()=>validateLayout(bad));
  const center=structuredClone(layout);center.marker_center_xy_mm.BL[1]=193;assert.throws(()=>validateLayout(center));
});
test('same template accepts distinct submissions, same work ID cannot be requeued',()=>{
  const e=new Exhibition();assert.equal(e.enqueue({id:'one',template:'BBH01'}),true);
  assert.equal(e.enqueue({id:'two',template:'BBH01'}),true);assert.equal(e.enqueue({id:'one'}),false);
  assert.equal(e.queue.length,2);
});
test('introduction counts toward 30 and 31st waits until minimum residence',()=>{
  const e=new Exhibition({intro:0});for(let i=0;i<31;i++)e.enqueue({id:String(i)});
  for(let i=0;i<30;i++)e.tick(0);
  assert.equal(e.active.length,30);assert.equal(e.queue.length,1);e.tick(59999);
  assert.equal(e.active.length,30);assert.equal(e.queue.length,1);e.tick(60000);
  assert.equal(e.active.length,30);assert.equal(e.queue.length,0);assert.equal(e.active.some(w=>w.id==='0'),false);
  assert.equal(new Set(e.active.map(w=>w.slot)).size,30);
  assert.equal(e.archive.size,31);
});
test('each work is introduced for 5 seconds and residence starts on appearance',()=>{
  const e=new Exhibition();e.enqueue({id:'one'});e.enqueue({id:'two'});
  e.tick(100000);assert.equal(e.active[0].enteredAt,100000);assert.equal(e.introducing.id,'one');
  e.tick(104999);assert.equal(e.queue.length,1);e.tick(105000);assert.equal(e.introducing.id,'two');
  e.tick(280000);assert.equal(e.active.some(w=>w.id==='one'),false);assert.equal(e.archive.size,2);
});
test('recycling does not duplicate active works and queued new work takes priority',()=>{
  const e=new Exhibition({intro:0});e.enqueue({id:'one'});e.tick(0);e.tick(5000,true);assert.equal(e.active.length,1);
  e.tick(180001,true);assert.equal(e.active[0].id,'one');e.enqueue({id:'two'});e.tick(180002,true);
  assert.equal(e.active[1].id,'two');assert.equal(new Set(e.active.map(w=>w.id)).size,e.active.length);
});
