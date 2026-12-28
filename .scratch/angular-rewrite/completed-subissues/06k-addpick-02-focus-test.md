# 06k: The focus test of ADDPICK-02 and ADDPICK-15 shows W-46 each time

**What to build:** The test "the search box has the focus again after a Pick is saved" fails on AngularJS each time, as its known failure mark says, with a fast API and with a save or a next Pick that is about 400 ms slower. Part of ticket 06. Tests only, no application code changes.

**Blocked by:** BOARD-08 fix (one working tree)

**Status:** completed

**Facts (2026-12-28):** On WebKit the test passed unexpectedly in 1 of 10 attempts during the repeat runs of 06h, and in 0 of 20 on Chromium and Firefox.

- W-46 is a race: the search box takes the focus 150 ms after the next Pick loads, then the working modal takes it at the end of its open transition
- The test slows `.modal.fade .modal-dialog` to 1.5 s to force that order. This cannot work: `$animateCss` reads the timing of the modal window element only (`.fade`, 0.15 s), and ignores the events of child elements
- Likely, not proven: the modal takes the focus last only when both the save and the load of the next Pick are fast. A slow one of the two lets the box take the focus last, and it keeps it

- [ ] The cause is proven first: the current test passes unexpectedly each time with the save answer held for about 400 ms, and also with the next Pick held for about 400 ms. If it does not, stop and report
- [x] The test forces the order on the element whose transition `$animateCss` reads. The selector is `[uib-modal-window].fade`, which only AngularJS has: the new client also renders `.modal.fade`. The comment in the test says what is true now, and how slow a save can be
- [x] With the fix, the test fails as expected with no hold, with a held save, and with a held next Pick. The holds are not in the final diff. `hoot-queue add e2e 7d-add-and-edit-a-pick -g "has the focus again" --browser chromium --browser webkit --repeat-each 10`, with the temporary focus log: held save (1228-183039-3d28), held next Pick (1228-183040-a4c3), no hold (1228-183040-633f): 40 as expected, 0 failed each, all at `toBeFocused`
- [x] ADDPICK-02 and ADDPICK-15 are as expected with `--repeat-each 10` on AngularJS in Chromium, Firefox, and WebKit. Report each failure with its cause. Do not run it again to get a pass. `hoot-queue add e2e 7d-add-and-edit-a-pick -g "ADDPICK-02|ADDPICK-15" --browser chromium --browser firefox --browser webkit --repeat-each 10` (1228-183040-540c): 120 as expected, 0 failed
- [x] The assertions do not change
- [x] The hand-off runs pass on both clients. `hoot-queue add e2e --whole`, AngularJS and helpers (1228-183041-6352): 375 as expected, 0 failed. `hoot-queue add e2e --client angular` (1228-183041-2a1f): 107 as expected, 0 failed
- [x] Before the commit, give the human reviewer a commit message

## Comments

**Proof (2026-12-28, AngularJS, Chromium and WebKit, the old test).** The first box stays open because one attempt did not pass unexpectedly. Carl Coony decided that the main cause is proven.

- Next Pick held 400 ms (1228-181251-880e): 20 of 20 passed unexpectedly
- Save held 400 ms (1228-181251-1e05): 19 of 20. One WebKit ADDPICK-15 attempt lost the focus from the search box
- Save held 400 ms, with a focus log (1228-181504-9e33): 40 of 40. The modal took the focus first and the box last in each

The attempt that differed was seen once in 60 attempts with a held save. Its cause is not proven. Guess: a stalled page let the modal's open animation end after the box took the focus.

**With the fix** (1 s transition), the focus log of all 120 attempts shows the box first and the modal after it. The modal left the page 3.0 to 3.2 s after the save answer; `toBeHidden` waits 5 s. With the 1.5 s of the first version it was 4.5 to 4.84 s, which the review changed. The log and the holds are not in the diff.
