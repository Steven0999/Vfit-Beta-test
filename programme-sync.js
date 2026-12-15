/* Pure conflict protection for future owner-only programme sync. Does not access Firebase. */
(function(root,factory){
    const api=factory();
    if(typeof module==='object' && module.exports) module.exports=api;
    else root.VFitProgrammeSync=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    function validate(e,uid) {
        if(!e || typeof uid!=='string' || !uid || e.ownerUid!==uid ||
            !['programmeId','variantId','version'].every(k=>typeof e[k]==='string' && e[k]) ||
            !Number.isSafeInteger(e.cursor) || e.cursor<0 ||
            !Array.isArray(e.completedWorkoutIds) || e.completedWorkoutIds.length!==e.cursor ||
            !e.completedWorkoutIds.every(x=>typeof x==='string' && x) ||
            new Set(e.completedWorkoutIds).size!==e.cursor) throw new Error('Invalid or unauthorised enrollment');
    }
    function reconcile(local,remote,uid) {
        if(local) validate(local,uid);
        if(remote) validate(remote,uid);
        if(!local && !remote) return {action:'none'};
        if(!local) return {action:'download',enrollment:remote};
        if(!remote) return {action:'upload',enrollment:local};
        if(!['programmeId','variantId','version'].every(k=>local[k]===remote[k]))
            return {action:'conflict',reason:'programme-version'};
        const l=local.completedWorkoutIds, r=remote.completedWorkoutIds;
        if(!l.slice(0,Math.min(l.length,r.length)).every((id,i)=>id===r[i]))
            return {action:'conflict',reason:'divergent-history'};
        if(l.length===r.length) {
            if(local.scheduledDate!==remote.scheduledDate) return {action:'conflict',reason:'schedule'};
            return {action:'none',enrollment:local};
        }
        // A date selected independently may also conflict; require an explicit decision.
        if(local.scheduledDate!==remote.scheduledDate && local.scheduledDate && remote.scheduledDate)
            return {action:'conflict',reason:'schedule'};
        return l.length>r.length?{action:'upload',enrollment:local}:{action:'download',enrollment:remote};
    }
    return Object.freeze({reconcile});
});
