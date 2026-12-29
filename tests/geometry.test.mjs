import test from 'node:test';
import assert from 'node:assert/strict';
import {homography,project,diagonalCenter,warpPixels} from '../scan-engine.js';
test('projective transform maps all four labels, including rotation',()=>{
 const a=[[16,16],[132.5,16],[16,194],[132.5,194]],b=[[650,900],[100,870],[700,100],[50,50]];
 const h=homography(a,b);for(let i=0;i<4;i++)project(h,a[i]).forEach((v,k)=>assert.ok(Math.abs(v-b[i][k])<1e-6));
});
test('QR perspective center is the intersection of diagonals',()=>{
 const q=[[0,0],[4,0],[3,2],[1,2]],p=diagonalCenter(q);
 assert.ok(Math.abs(p[0]-2)<1e-9);assert.ok(Math.abs(p[1]-4/3)<1e-9);
 assert.notEqual(p[1],q.reduce((s,p)=>s+p[1],0)/4);
});
test('identity resampling preserves white AND colored image pixels',()=>{
 const data=new Uint8ClampedArray(4*4*4);for(let i=0;i<16;i++)data.set([37,121,232,255],i*4);data.set([255,255,255,255],0);
 const out=warpPixels({width:4,height:4,data},3,3,[1,0,0,0,1,0,0,0,1]);
 assert.deepEqual([...out.slice(0,4)],[255,255,255,255]);assert.deepEqual([...out.slice(4,8)],[37,121,232,255]);
});
test('invalid manual calibration fails instead of inventing a scan',()=>assert.throws(()=>homography([[0,0],[0,0],[0,0],[0,0]],[[0,0],[1,0],[0,1],[1,1]])));
