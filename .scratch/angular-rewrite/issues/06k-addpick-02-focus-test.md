# 06k: The focus test of ADDPICK-02 and ADDPICK-15 shows W-46 each time

**What to build:** The test "the search box has the focus again after a Pick is saved" fails on AngularJS each time, as its known failure mark says, with a fast API and with a save or a next Pick that is about 400 ms slower. Part of ticket 06. Tests only, no application code changes.

**Blocked by:** BOARD-08 fix (one working tree)

**Status:** ready-for-agent

**Facts (2026-12-28):** On WebKit the test passed unexpectedly in 1 of 10 attempts during the repeat runs of 06h, and in 0 of 20 on Chromium and Firefox.

- W-46 is a race: the search box takes the focus 150 ms after the next Pick loads, then the working modal takes it at the end of its open transition
- The test slows `.modal.fade .modal-dialog` to 1.5 s to force that order. This cannot work: `$animateCss` reads the timing of the modal window element only (`.fade`, 0.15 s), and ignores the events of child elements
- Likely, not proven: the modal takes the focus last only when both the save and the load of the next Pick are fast. A slow one of the two lets the box take the focus last, and it keeps it

- [ ] The cause is proven first: the current test passes unexpectedly each time with the save answer held for about 400 ms, and also with the next Pick held for about 400 ms. If it does not, stop and report
- [ ] The test forces the order on the element whose transition `$animateCss` reads. The selector is `[uib-modal-window].fade`, which only AngularJS has: the new client also renders `.modal.fade`. The comment in the test says what is true now, and how slow a save can be
- [ ] With the fix, the test fails as expected with no hold, with a held save, and with a held next Pick. The holds are not in the final diff
- [ ] ADDPICK-02 and ADDPICK-15 are as expected with `--repeat-each 10` on AngularJS in Chromium, Firefox, and WebKit. Report each failure with its cause. Do not run it again to get a pass
- [ ] The assertions do not change
- [ ] The hand-off runs pass on both clients
- [ ] Before the commit, give the human reviewer a commit message
