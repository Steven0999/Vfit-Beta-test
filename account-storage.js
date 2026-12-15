/* Account-scoped browser storage helpers. Legacy data is never claimed implicitly. */
(function(root,factory){
    const api=factory();
    if(typeof module==='object' && module.exports) module.exports=api;
    else root.VFitAccountStorage=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    function key(uid, namespace='state') {
        if(typeof uid!=='string' || !uid.trim()) throw new Error('Authenticated account required');
        if(!['state','seen-notifs','dismissed-notifs'].includes(namespace)) throw new Error('Invalid namespace');
        return 'vfit:v1:'+encodeURIComponent(uid)+':'+namespace;
    }
    function read(storage,uid,namespace='state') {
        const raw=storage.getItem(key(uid,namespace));
        return raw===null ? null : JSON.parse(raw);
    }
    function write(storage,uid,value,namespace='state') {
        storage.setItem(key(uid,namespace),JSON.stringify(value));
    }
    function legacyStatus(storage) {
        return storage.getItem('fittrack_state')!==null;
    }
    return Object.freeze({key,read,write,legacyStatus});
});
