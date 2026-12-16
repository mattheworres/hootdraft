# 04 review: your decisions

Put one mark in each box, then tell the agent you are done:

- `[x]` approve the proposed fix
- `[?]` question (write it after `Q:` under the item)
- `[ ]` not interested

## Spec

- [x] **1. The idle poll throws.** Fix (client): make the poll fields optional in `api-types.ts`; `toPickUpdates` reports "nothing changed" when `updated_picks` is absent. Add a mapping test.
- [x] **2. `addTrade` errors after the Trade is saved.** Fix: return `trade_time` from the server.
- [x] **3. `addPick` returns a Pick with no player.** Fix: set `selected` on the server after the player is saved.
- [x] **4. Create, update and status responses are not complete Drafts.** Fix (client): `createDraft` returns only the Draft ID; update and status return nothing. Screens load the Draft again.
- [x] **5. A new Manager has no `draft_order`.** Fix (server): set it in `ManagerRepository::Create` and `CreateMany`. Add a PHPUnit test.

## Standards

- [x] **6. Broken table in `flow-inventory.md`.** Fix: move the W-48 row after W-47.
- [x] **7. NAV-07 and NAV-11 repeat their steps.** Fix: one helper in `5a-login.spec.ts`.
- [x] **8. `client/README.md` says the Less files are copied unchanged.** Fix: name the one changed import in `style.less`.
- [x] **9. The Draft Password state is not in a SignalStore.** Fix: convert it.
- [x] **10. The Draft Password header name is hard-coded.** Fix: to be decided (the client needs the name from the server or from build config).
Q: I am leaning toward build config. The data is basically a "gentlemans agreement" of the barest provision of "privacy", the passwords are stored plaintext on purpose. Thoughts?
Decision: hard-coded. `DRAFT_PASSWORD_HEADER` is removed from `.env` and `services.yaml`.
- [x] **11. `footer-bar.ts` matches routes with a regex.** Fix: use route `data`.
- [x] **12. `DepthChartSlot` is an unclear name.** Fix: rename it.
- [x] **13. Repeated code in `hootdraft-api.ts` and `client.conf`.** Fix: shared mapping functions and an nginx `include`.
