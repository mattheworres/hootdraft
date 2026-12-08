# 02t: E2E tests for 8C Regenerate Draft Stats

**What to build:** One E2E test for each row of route group 8C in `docs/flow-inventory.md`, passing on the AngularJS client. The group has 8 rows: ADMSTATS-01 to ADMSTATS-08. Follow the rules in ticket 02.

**Blocked by:** 02a

**Status:** completed

- [x] First, apply the approved items to the rows of this group. Change each row to the correct result and fill in "Known defect": W-03 (ADMSTATS-07, ADMSTATS-08), W-27 (ADMSTATS-05)
- [x] One test for each of the 8 rows. The test name starts with the row ID
- [x] Confirm on the running client what the row states with "(to confirm)", then correct the row and remove the note: ADMSTATS-05
- [x] A row with a "Known defect" value asserts the correct result and is marked as a known failure on AngularJS
- [x] Add `data-testid` attributes to the `app/` templates of this group only where role and label are weak
- [x] Fill in "Test file" and "Passes on AngularJS" for each row of the group
- [x] The tests of this group pass in Chromium on the AngularJS client, with only the known failures of this group. CI runs the other three browsers
- [x] ADMSTATS-02 and ADMSTATS-03 must test Draft Stats generation without a stub: no `fulfillApiRequest` on the stats requests. Generate the stats through the real API and check the real values on the Draft Stats screen (STATS-03). This is the only place in the suite that tests the generation this way, because STATS-03 and STATS-04 in ticket 02k stub the stats response

## Notes

- ADMSTATS-05 passes on AngularJS, so W-27 no longer applies, and its item in the list says so. The row has no "Known defect" value, and the test has no known-failure mark.
- `forgetDraftStats` and `setDraftStatsGeneratedTime` in `e2e/helpers/timestamps.ts` write to the E2E database: the API makes Draft Stats with the last Pick, and a Complete Draft takes no edit, so no API call gives "Never" or an old date. `forgetDraftStats` deletes a row, not only a timestamp. The maintainer accepted this exception to the rule of ticket 02.
- ADMSTATS-02 sets the two Pick durations to 60 and 0 seconds with `setPickDuration`, then generates the Draft Stats through the real API. The exact values make the test fail on AngularJS for W-34, so the row has W-34 as its "Known defect". `setPickDuration` writes a duration, not a timestamp. The maintainer accepted this exception too.
- Added `data-testid="stats-pager"` to `regenerateStats.component.html`.
