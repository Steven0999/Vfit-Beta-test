/* VFit programme engine: pure, dependency-free helpers. No commercial content or entitlement decisions. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.VFitProgramme = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const id = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value);
    function validDate(value) {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const parsed = new Date(value + 'T00:00:00Z');
        return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }
    function validateProgramme(p) {
        if (!p || p.schemaVersion !== 1 || !id(p.programmeId) || !id(p.variantId) ||
            typeof p.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(p.version) ||
            !Array.isArray(p.sessions) || ![2, 3, 4].includes(p.sessionsPerCycle) ||
            p.sessions.length !== p.sessionsPerCycle) throw new Error('Invalid programme definition');
        const seen = new Set();
        for (const session of p.sessions) {
            if (!session || !id(session.sessionId) || seen.has(session.sessionId) ||
                typeof session.name !== 'string' || !session.name.trim() ||
                !Array.isArray(session.exercises) || !session.exercises.length) throw new Error('Invalid session');
            seen.add(session.sessionId);
            for (const ex of session.exercises) {
                if (!ex || !id(ex.exerciseId) || !Number.isInteger(ex.sets) || ex.sets < 1 ||
                    !Number.isInteger(ex.repMin) || ex.repMin < 1 || !Number.isInteger(ex.repMax) ||
                    ex.repMax < ex.repMin || !Number.isInteger(ex.targetRIR) || ex.targetRIR < 0 || ex.targetRIR > 10 ||
                    !Number.isInteger(ex.restSeconds) || ex.restSeconds < 0 ||
                    !Number.isInteger(ex.reducedSets) || ex.reducedSets < 1 || ex.reducedSets > ex.sets ||
                    !Array.isArray(ex.alternatives) || !ex.alternatives.every(id)) throw new Error('Invalid exercise prescription');
            }
        }
        return true;
    }
    function createEnrollment(p) {
        validateProgramme(p);
        return { programmeId: p.programmeId, variantId: p.variantId, version: p.version,
            cursor: 0, scheduledDate: null, completedWorkoutIds: [] };
    }
    function checkEnrollment(p, e) {
        validateProgramme(p);
        if (!e || e.programmeId !== p.programmeId || e.variantId !== p.variantId || e.version !== p.version ||
            !Number.isSafeInteger(e.cursor) || e.cursor < 0 || !Array.isArray(e.completedWorkoutIds) ||
            e.completedWorkoutIds.length !== e.cursor ||
            !e.completedWorkoutIds.every(x => typeof x === 'string' && x.length > 0) ||
            new Set(e.completedWorkoutIds).size !== e.cursor ||
            (e.scheduledDate !== null && !validDate(e.scheduledDate))) throw new Error('Invalid enrollment');
    }
    function nextSession(p, e) {
        checkEnrollment(p, e);
        return { session: p.sessions[e.cursor % p.sessions.length], cycle: Math.floor(e.cursor / p.sessions.length) + 1 };
    }
    function reschedule(p, e, date) {
        checkEnrollment(p, e);
        if (date !== null && !validDate(date)) throw new Error('Invalid date');
        return { ...e, scheduledDate: date };
    }
    function completeSession(p, e, workout) {
        checkEnrollment(p, e);
        if (!workout || typeof workout.id !== 'string' || !workout.id) throw new Error('Invalid workout ID');
        if (e.completedWorkoutIds.includes(workout.id)) return e;
        if (workout.sessionId !== nextSession(p, e).session.sessionId || workout.cursor !== e.cursor)
            throw new Error('Workout does not match the current session');
        return { ...e, cursor: e.cursor + 1, scheduledDate: null,
            completedWorkoutIds: [...e.completedWorkoutIds, workout.id] };
    }
    function prescription(session, reduced = false) {
        return session.exercises.map(ex => ({ ...ex, alternatives: [...ex.alternatives], sets: reduced ? ex.reducedSets : ex.sets }));
    }
    // Conservative double progression: all prescribed working sets must reach
    // the upper rep target with the specified reserve before suggesting a change.
    function suggestLoad(sets, target, options = {}) {
        const number = v => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
        if (!Array.isArray(sets) || !sets.length || !target || !Number.isInteger(target.sets) || target.sets < 1 ||
            !Number.isInteger(target.repMax) || target.repMax < 1 || !Number.isInteger(target.targetRIR) ||
            target.targetRIR < 0 || target.targetRIR > 10) return null;
        const last = number(sets[sets.length - 1].weight);
        if (!Number.isFinite(last) || last < 0) return null;
        const increment = options.increment === undefined ? 0.5 : options.increment;
        const eligible = !options.reduced && !options.recovery && last > 0 &&
            Number.isFinite(increment) && increment > 0 &&
            sets.length >= target.sets && sets.every(s => {
                const reps = number(s.reps), rir = number(s.rir), weight = number(s.weight);
                return weight === last && Number.isInteger(reps) && reps >= target.repMax &&
                    Number.isInteger(rir) && rir >= target.targetRIR && rir <= 10;
            });
        const suggested = eligible ? Math.max(0, last + (options.assisted ? -increment : increment)) : last;
        return { last, suggested, bumped: suggested !== last };
    }
    return Object.freeze({ validateProgramme, createEnrollment, nextSession, reschedule, completeSession, prescription, suggestLoad });
});
