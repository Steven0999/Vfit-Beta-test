/* Stable programme exercise IDs mapped to existing gym display names.
   Never rename an ID when changing display labels. This is a starter registry. */
(function(root,factory){
    const api=factory();
    if(typeof module==='object' && module.exports) module.exports=api;
    else root.VFitProgrammeAdapter=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
    'use strict';
    const names=Object.freeze({
    "barbell-squat": "Barbell Squat",
    "weighted-machine-leg-press": "Weighted Machine Leg Press",
    "pin-machine-leg-press": "Pin Machine Leg Press",
    "romanian-deadlift": "Romanian Deadlift",
    "deadlift": "Deadlift",
    "bench-press": "Bench Press",
    "db-bench-press": "DB Bench Press",
    "chest-press-machine": "Chest Press Machine",
    "overhead-press": "Overhead Press",
    "shoulder-press-machine": "Shoulder Press Machine",
    "lat-pulldown": "Lat Pulldown",
    "barbell-row": "Barbell Row",
    "dumbbell-row": "Dumbbell Row",
    "seated-row-cable-machine": "Seated Row Cable Machine",
    "bulgarian-split-squat": "Bulgarian Split Squat",
    "reverse-lunges": "Reverse Lunges",
    "leg-extension": "Leg Extension",
    "seated-leg-curl": "Seated Leg Curl",
    "lying-leg-curl": "Lying Leg Curl",
    "standing-calf-raise": "Standing Calf Raise",
    "dumbbell-lateral-raise": "Dumbbell Lateral Raise",
    "tricep-pushdown": "Tricep Pushdown",
    "dumbbell-bicep-curl": "Dumbbell Bicep Curl",
    "assisted-pull-ups": "Assisted Pull Ups"
});
    function resolveExercise(id, available) {
        if(!Object.prototype.hasOwnProperty.call(names,id)) return null;
        const name=names[id];
        return available.has(name)?name:null;
    }
    function prepareSession(engine, programme, enrollment, available, reduced=false) {
        const next=engine.nextSession(programme,enrollment);
        const exercises=engine.prescription(next.session,reduced).map(ex=>{
            const selected=[ex.exerciseId,...ex.alternatives].find(id=>resolveExercise(id,available));
            if(!selected) throw new Error('No available exercise for '+ex.exerciseId);
            return {...ex, selectedExerciseId:selected, name:resolveExercise(selected,available)};
        });
        return {sessionId:next.session.sessionId, title:next.session.name, cycle:next.cycle,
            cursor:enrollment.cursor, scheduledDate:enrollment.scheduledDate, reduced, exercises};
    }
    return Object.freeze({names,resolveExercise,prepareSession});
});
