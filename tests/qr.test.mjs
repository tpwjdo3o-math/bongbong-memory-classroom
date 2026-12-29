// Tests the ACTUAL vendored browser decoder against rasterized user PDF cards.
// Optional fixture files: run tools/make_qr_fixtures.py before this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {matchQrSet} from '../scan-layout.js';
import {qrRegions,readRegion,collectDetection} from '../qr-detect.js';
const lib={module:{exports:{}},exports:{},Uint8ClampedArray,Uint8Array,Int32Array,Uint32Array};
vm.runInNewContext(await readFile(new URL('../vendor/jsQR.js',import.meta.url),'utf8'),lib);
const jsQR=lib.module.exports;
const layout=JSON.parse(await readFile(new URL('../assets/scan-layout.json',import.meta.url),'utf8'));
const hasFixtures=existsSync(new URL('../tmp/pdfs/qr-1-card.rgba',import.meta.url));
for(let page=1;page<=5;page++)for(const variant of ['card','rotated','sheet']){
 test(`real jsQR: template ${page}, ${variant}`,{skip:!hasFixtures},async()=>{
  const base=new URL(`../tmp/pdfs/qr-${page}-${variant}`,import.meta.url);
  let meta,buffer;
  try{meta=JSON.parse(await readFile(new URL(base.href+'.json'),'utf8'));buffer=await readFile(new URL(base.href+'.rgba'));}catch(error){throw new Error('Generate QR fixtures first: tools/make_qr_fixtures.py');}
  const {width,height}=meta,data=new Uint8ClampedArray(buffer),detections=[];
  for(const region of qrRegions(width,height))collectDetection(detections,readRegion({width,height,data},region,jsQR));
  const found=detections.map(d=>d.payload);
  if(variant==='sheet'){assert.equal(found.length,8);assert.throws(()=>matchQrSet(found,layout));}
  else{assert.equal(found.length,4);assert.equal(matchQrSet(found,layout).id,`BBH0${page}`);}
 });
}
