# 10: Relaunch

**What to build:** The checklist that ends with the public HootDraft instance live again. See `AngularRewrite.md`, Section 3, phase 10.

**Blocked by:** 09

**Status:** ready-for-human

- [ ] nginx sends a Content Security Policy and the other security headers. The E2E suite passes with them
- [ ] CI runs `composer audit` and `npm audit` and fails on a known vulnerability
- [ ] A deploy to a staging host with Deployer. The PHP rewrite did not test the deploy on a real server
- [ ] Manual check on real Safari (macOS and iOS)
- [ ] Before the site opens to the public: manual check of registration and lost password with the real reCAPTCHA keys. E2E and CI never ask the real Google
- [ ] Manual check of real outgoing email (Email Verification Key and Reset Key)
- [ ] Before the production deploy, mark each account that still holds a legacy sha512 hash (a `users` row with a non-empty `salt`) as Email Unverified. Its next login then sends the Email Verification Key link. Decided in 02x, see `AngularRewrite.md` Section 5
- [ ] Production deploy: new DO droplet + configure nginx to use brotli where enabled, gzip fallback
