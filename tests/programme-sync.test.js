'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {reconcile}=require('../programme-sync.js');
const e=(ids=[],date=null)=>({ownerUid:'a',programmeId:'test',variantId:'two',version:'1.0.0',cursor:ids.length,completedWorkoutIds:ids,scheduledDate:date});
test('newer matching history wins without losing progress',()=>{
 assert.equal(reconcile(e(['one']),e(['one','two']),'a').action,'download');
 assert.equal(reconcile(e(['one','two']),e(['one']),'a').action,'upload');
});
test('divergent histories and schedules are not overwritten',()=>{
 assert.equal(reconcile(e(['one']),e(['other']),'a').action,'conflict');
 assert.equal(reconcile(e([],'2027-01-01'),e([],'2027-01-02'),'a').action,'conflict');
});
test('reject other owners and malformed progress',()=>{
 assert.throws(()=>reconcile(e(),{...e(),ownerUid:'b'},'a'));
 assert.throws(()=>reconcile({...e(),cursor:1},null,'a'));
});
test('programme version conflicts and empty states',()=>{
 assert.equal(reconcile(e(),{...e(),version:'2.0.0'},'a').action,'conflict');
 assert.equal(reconcile(null,null,'a').action,'none');
 assert.equal(reconcile(null,e(),'a').action,'download');
 assert.equal(reconcile(e(),null,'a').action,'upload');
});
