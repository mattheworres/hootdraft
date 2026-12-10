# 02u: Screenshot report tool

**What to build:** The tool that compares the appearance of the old client and the new client. See `AngularRewrite.md`, Section 2.3, item 11. It is a review aid, not a gate.

**Blocked by:** 02a

**Status:** completed

**Note:** The new client does not exist before ticket 04. Prove the tool with the AngularJS client on each side: the difference is 0%. Then change one style on one side and check that the report shows it.

**Proof (2026-12-09):** With the AngularJS client on both sides, each of the 6 screens showed 0.00%. For the second run, a local proxy on port 8102 served the AngularJS client with one added rule, `h1, h2, h3 { color: #c00 }`, as the new side. The report showed Register 0.41%, Home 0.33%, Login 0.30%, Profile 0.29%, Draft (Complete) 0.27%, and the Draft Board 0.00%, which has no `h1`–`h3`. The Login overlay marked its heading, and nothing else, in magenta.

- [x] Input: a list of screens, each with a route and the setup that the screen needs, and the URL of each client
- [x] For each screen, capture the full page of the old client and the new client in Chromium at one desktop viewport (1280 × 720). A screen can mask areas that change between two captures of one client
- [x] Output: one static HTML page with old, new, difference overlay, and the percentage of changed pixels, largest difference first. A screen that failed to capture, or that the run stopped before, sorts above every percentage
- [x] The setup of each screen uses the API setup helpers of ticket 02a
- [x] On a pull request, the GitHub Actions workflow uploads the report as a zip file and links it from the run summary. The step cannot fail the run (`continue-on-error`) and has a 5-minute timeout. The tool stops itself after 4 minutes (`globalTimeout`), so it still writes the report
- [x] `e2e/README.md` states how to add a screen and how to run the tool, and the steps of a route-group pull request ("When you migrate a route group"), which end with the write-up for the pull request description
- [x] Tickets 04–09 carry the follow-up work: removing `SCREENSHOT_NEW_URL` (04), the screens and write-up of each pull request (05–08), and deleting the tool after the full comparison (09)
