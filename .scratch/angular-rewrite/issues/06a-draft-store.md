# 06a: Draft store

**What to build:** The draft store and the "draft updates" source, with no screen. Its own pull request, before the route groups of phase 6. See `AngularRewrite.md`, Section 2.1, items 5 and 6, and `docs/adr/0004-angular-client-architecture.md`. Part of ticket 06.

**Blocked by:** 03, 05

**Status:** awaiting-human-review

- [x] A draft store (SignalStore) that replaces `app/features/shared/services/draft.service.js`: it loads a Draft by the `:draft_id` of the route, holds its status (loading, loaded, not found, locked by a Draft Password, error), and exposes signals to the screens
- [x] A "draft updates" source interface with one implementation, polling, each 2.75 seconds. Polling runs only while the Draft is In Progress and is not locked by a Draft Password. A Setting Up Draft is not polled (W-11). The store does not know that the source is polling
- [x] Polling stops when the viewer leaves the Draft routes (DRAFT-13). After each failed poll, the warning toast shows. After five failures, the store reports a connection problem and polling stops (DRAFT-12)
- [x] The store has one subscription to the source, however many screens read it (W-13)
- [x] The store reacts to a change of the Draft status, not only of the Draft counter. After a reset to Setting Up, the screens get the Setting Up Draft, and polling stops (W-39)
- [x] The store gives the screens the Commissioner of the Draft, so that ticket 07a can add the W-02 redirect
- [x] Unit tests, written test-first: start and stop of polling, a Draft change, a status change to Complete, a reset to Setting Up, the Draft Password lock and unlock, a new `:draft_id`, a failed poll, five failed polls
- [x] Fix the screenshot report: since pull request 156, "Register, Registration Almost Complete" and "Lost Password, Reset Password Email Sent" time out at 30 seconds in CI (run 50524848893, Chromium shard 1). They passed in the CI of 05d. Find the cause, so that later pull requests of phase 6 get a whole report
