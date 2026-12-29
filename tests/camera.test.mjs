import test from 'node:test';
import assert from 'node:assert/strict';
import {CaptureGate} from '../camera.js';
const card={template:{id:'BBH01'},points:[[10,10],[90,10],[10,90],[90,90]]};
test('camera requires two stable reads and locks after capture',()=>{
 const g=new CaptureGate();assert.equal(g.observe(card,4,100,100),false);assert.equal(g.observe(card,4,100,100),true);
 assert.equal(g.observe(card,4,100,100),false);assert.equal(g.locked,true);
});
test('one missing reading or partial QR cannot unlock a captured card',()=>{
 const g=new CaptureGate();g.observe(card,4,100,100);g.observe(card,4,100,100);g.observe(null,0,100,100);g.observe(null,1,100,100);assert.equal(g.locked,true);
 g.observe(null,0,100,100);assert.equal(g.locked,true);g.observe(null,0,100,100);assert.equal(g.locked,false);
 assert.equal(g.observe(card,4,100,100),false);assert.equal(g.observe(card,4,100,100),true);
});
test('movement and template changes restart stability check',()=>{
 const g=new CaptureGate();g.observe(card,4,100,100);const moved={...card,points:card.points.map(([x,y])=>[x+10,y])};
 assert.equal(g.observe(moved,4,100,100),false);assert.equal(g.observe({...moved,template:{id:'BBH02'}},4,100,100),false);
});
