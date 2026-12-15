'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const engine=require('../programme-engine.js');
const source=fs.readFileSync(path.join(__dirname,'../App.js'),'utf8');
const start=source.indexOf('function finalizeWorkoutSave(skipAll) {');
const end=source.indexOf('\n    /**',start);
assert.equal(start>=0 && end>start,true);
const build=new Function('state','window','document','currentUser','saveState','showToast','ownProgrammeEnrollment','activeProgrammeDefinition','pushMemberDataToCloud','recordExerciseRating','sendWorkoutFeedbackToCoach','exitWizardMode','renderDashboard','renderProgrammePanel', 'let pendingWorkout=state.pending, workoutAccumulatedSeconds=0, workoutStartTime=null, currentWorkoutContext=null, showAllExercisesInPicker=false;\n'+source.slice(start,end)+'\nreturn {finish:finalizeWorkoutSave,pending:()=>pendingWorkout};');
function fixture(){
 const p={schemaVersion:1,programmeId:'test',variantId:'two',version:'1.0.0',sessionsPerCycle:2,sessions:['a','b'].map(sessionId=>({sessionId,name:sessionId,exercises:[{exerciseId:'squat',sets:2,repMin:6,repMax:10,targetRIR:2,restSeconds:60,reducedSets:1,alternatives:[]}]}))};
 const e={...engine.createEnrollment(p),ownerUid:'a'};
 const w={id:1,exercises:[{name:'squat',sets:[]}],programme:{ownerUid:'a',programmeId:'test',variantId:'two',version:'1.0.0',sessionId:'a',cursor:0}};
 const state={workoutHistory:[],activeWorkout:{title:'test'},programmeEnrollment:e,pending:w};
 const calls={cloud:0,toasts:[]}; let fail=true;
 const node={style:{},classList:{add(){},remove(){}}};
 const api=build(state,{VFitProgramme:engine},{querySelectorAll:()=>[],getElementById:()=>node},{uid:'a'},()=>!fail,t=>calls.toasts.push(t),()=>state.programmeEnrollment,()=>p,()=>calls.cloud++,()=>{},()=>{},()=>{},()=>{},()=>{});
 return {state,calls,api,allow:()=>{fail=false;}};
}
test('failed storage write retains workout and programme cursor',()=>{
 const f=fixture();f.api.finish(true);
 assert.equal(f.state.workoutHistory.length,0);
 assert.equal(f.state.programmeEnrollment.cursor,0);
 assert.equal(f.state.activeWorkout.title,'test');
 assert.equal(f.api.pending().id,1);
 assert.equal(f.calls.cloud,0);
});
test('retry saves exactly once and advances programme once',()=>{
 const f=fixture();f.api.finish(true);f.allow();f.api.finish(true);f.api.finish(true);
 assert.equal(f.state.workoutHistory.length,1);
 assert.equal(f.state.programmeEnrollment.cursor,1);
 assert.equal(f.state.activeWorkout,undefined);
 assert.equal(f.api.pending(),null);
 assert.equal(f.calls.cloud,1);
});
test('wrong owner cannot advance or write workout',()=>{
 const f=fixture();f.allow();f.state.pending.programme.ownerUid='b';f.api.finish(true);
 assert.equal(f.state.workoutHistory.length,0);
 assert.equal(f.state.programmeEnrollment.cursor,0);
 assert.equal(f.calls.cloud,0);
});
