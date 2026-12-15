'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../account-storage.js');
function fixture() {
    const map = new Map([['fittrack_state','{"private":"legacy"}']]);
    return {getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,v)};
}
test('account data stays separate',()=>{
    const storage=fixture();
    api.write(storage,'a',{history:[1]});
    api.write(storage,'b',{history:[2]});
    assert.deepEqual(api.read(storage,'a'),{history:[1]});
    assert.deepEqual(api.read(storage,'b'),{history:[2]});
    assert.equal(api.read(storage,'c'),null);
});
test('legacy data is not silently adopted or overwritten',()=>{
    const storage=fixture();
    api.write(storage,'a',{});
    assert.equal(api.legacyStatus(storage),true);
    assert.equal(storage.getItem('fittrack_state'),'{"private":"legacy"}');
});
test('notification namespaces are separate',()=>{
    const storage=fixture();
    api.write(storage,'a',['n1'],'seen-notifs');
    assert.equal(api.read(storage,'b','seen-notifs'),null);
    assert.equal(api.read(storage,'a','dismissed-notifs'),null);
    assert.deepEqual(api.read(storage,'a','seen-notifs'),['n1']);
});
test('rejects missing identity and invalid namespaces',()=>{
    assert.throws(()=>api.key(''));
    assert.throws(()=>api.key('a','unknown'));
    assert.equal(api.key('a:b')===api.key('a','seen-notifs'),false);
});
