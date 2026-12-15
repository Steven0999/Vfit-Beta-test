'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../programme-engine.js');
function fixture(n = 2) {
    return { schemaVersion: 1, programmeId: 'test-programme', variantId: 'test-' + n,
        version: '1.0.0', sessionsPerCycle: n,
        sessions: Array.from({length:n}, (_, i) => ({ sessionId: 'session-' + i, name: 'Test session ' + i,
            exercises: [{exerciseId:'test-exercise', sets:3, repMin:6, repMax:10, targetRIR:2,
                restSeconds:120, reducedSets:2, alternatives:['test-alternative']}] })) };
}
test('all supported frequencies advance and wrap independently of dates', () => {
    for (const n of [2,3,4]) {
        const p = fixture(n);
        let e = engine.createEnrollment(p);
        for (let i=0;i<n;i++) {
            const next = engine.nextSession(p,e);
            assert.equal(next.session.sessionId,'session-'+i);
            e = engine.completeSession(p,e,{id:'workout-'+i,sessionId:next.session.sessionId,cursor:e.cursor});
        }
        assert.equal(engine.nextSession(p,e).cycle,2);
        assert.equal(engine.nextSession(p,e).session.sessionId,'session-0');
    }
});
test('rescheduling preserves history and sequence', () => {
    const p=fixture(), e=engine.createEnrollment(p);
    const moved=engine.reschedule(p,engine.reschedule(p,e,'2026-12-15'),'2027-01-01');
    assert.equal(moved.cursor,0);
    assert.deepEqual(moved.completedWorkoutIds,[]);
    assert.equal(moved.scheduledDate,'2027-01-01');
    assert.equal(e.scheduledDate,null);
});
test('rejects invalid dates and permits removing a schedule', () => {
    const p=fixture(),e=engine.createEnrollment(p);
    assert.throws(()=>engine.reschedule(p,e,'2026-02-30'));
    assert.equal(engine.reschedule(p,engine.reschedule(p,e,'2028-02-29'),null).scheduledDate,null);
});
test('completion is idempotent and rejects stale or incorrect sessions', () => {
    const p=fixture(),e=engine.createEnrollment(p);
    const w={id:'one',sessionId:'session-0',cursor:0};
    const done=engine.completeSession(p,e,w);
    assert.equal(engine.completeSession(p,done,w),done);
    assert.throws(()=>engine.completeSession(p,done,{id:'two',sessionId:'session-0',cursor:0}));
    assert.throws(()=>engine.completeSession(p,done,{id:'two',sessionId:'session-1',cursor:0}));
});
test('reduced volume is optional and leaves original content intact', () => {
    const s=fixture().sessions[0];
    assert.equal(engine.prescription(s,true)[0].sets,2);
    assert.equal(engine.prescription(s)[0].sets,3);
    assert.equal(s.exercises[0].sets,3);
});
test('invalid prescriptions and version mismatches are rejected', () => {
    const p=fixture(),e=engine.createEnrollment(p);
    assert.throws(()=>engine.nextSession({...p,version:'2.0.0'},e));
    p.sessions[0].exercises[0].reducedSets=4;
    assert.throws(()=>engine.validateProgramme(p));
});

test('progression requires all prescribed sets and adequate reserve', () => {
    const t={sets:2,repMax:10,targetRIR:2};
    const sets=[{weight:'50',reps:'10',rir:'2'},{weight:'50',reps:'10',rir:'3'}];
    assert.equal(engine.suggestLoad(sets,t,{increment:2.5}).suggested,52.5);
    assert.equal(engine.suggestLoad(sets,t,{assisted:true,increment:2.5}).suggested,47.5);
    assert.equal(engine.suggestLoad(sets,t,{recovery:true}).suggested,50);
    assert.equal(engine.suggestLoad(sets,t,{reduced:true}).suggested,50);
    assert.equal(engine.suggestLoad(sets.slice(0,1),t).suggested,50);
    assert.equal(engine.suggestLoad([{...sets[0],rir:''},sets[1]],t).suggested,50);
    assert.equal(engine.suggestLoad([{...sets[0],reps:9},sets[1]],t).suggested,50);
});
test('serialised enrollment retains owner, schedule and cursor', () => {
    const p=fixture();
    let e={...engine.createEnrollment(p),ownerUid:'synthetic-user'};
    e=engine.completeSession(p,e,{id:'one',sessionId:'session-0',cursor:0});
    e=engine.reschedule(p,e,'2027-01-01');
    const restored=JSON.parse(JSON.stringify(e));
    assert.equal(restored.ownerUid,'synthetic-user');
    assert.equal(restored.scheduledDate,'2027-01-01');
    assert.equal(engine.nextSession(p,restored).session.sessionId,'session-1');
    assert.equal(engine.completeSession(p,restored,{id:'one',sessionId:'session-0',cursor:0}),restored);
});
