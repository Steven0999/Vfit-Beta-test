# VFit release blockers and verification plan

Status: development branch only. Do not deploy or use production customer accounts for tests.

## Shift Strong
The catalogue is intentionally empty until the founder approves the programme definitions, exercise alternatives, progression and recovery guidance. Use programme-engine.js schema v1 and programme-adapter.js identifiers. Keep guide and app content on the same programme version. Do not expose a paid programme merely by adding it to the public JavaScript catalogue: commercial content and entitlement enforcement require a separate approved delivery mechanism.

## Account storage and cloud
Existing fittrack_state is a shared browser storage key. Snapshot ownership checks are not sufficient to isolate all data. Before migrating, inventory local state, IndexedDB photos, notification keys, logout and authentication transitions. Do not silently assign legacy data to a different account. Preserve backups and test migration using synthetic data. Programme enrolments currently live on the device only.
Cloud sync must use authenticated owner-specific records, conflict detection and transactional completion; do not overwrite a newer cursor or treat a local save as a successful cloud save. Verify deployed Firestore rules before enabling writes to any new collection.

## Account deletion
Inventory user documents, nested collections, coach links, notes, notifications, photos, local storage, and authentication records. Specify retention requirements and verify ownership. Use a trusted, authorised deletion workflow with recent reauthentication, idempotent cleanup and error handling. Deleting only Firebase Authentication is not complete account deletion. Do not implement destructive production actions until the backend and rules are reviewed.

## Acceptance tests
- Two distinct synthetic accounts on the same browser: no data or photo leakage.
- Interrupted programme workout: restore prescription, date, sets and zero values; complete exactly once.
- Failed local storage write: retain pending workout and do not claim success.
- Concurrent devices: no silent loss of progression.
- Firestore emulator: deny unauthenticated reads and writes, cross-account reads and writes, unauthorised coach access and role escalation.
- iOS Safari and Android Chrome: login, exercise logging, shift rescheduling, recovery, accessibility and interruption tests.
- Account deletion: confirm complete authorised cleanup including related records, and test retry after partial failure.

No production security rules, paid services, or deployment are authorised by this document.
