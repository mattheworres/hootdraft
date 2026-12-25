# HootDraft client

The Angular client that replaces the AngularJS client in `app/`. See `AngularRewrite.md` and `docs/adr/0004-angular-client-architecture.md`.

Node.js 24 (`.nvmrc`). Run each command in `client/`.

```sh
npm ci              # install the packages
npm start           # development server at http://localhost:4200, with /api from the developer box (port 8000)
npm run build       # build to dist/browser/, which the developer box serves at http://localhost:8001
npm test            # unit tests (Vitest)
npm run lint        # angular-eslint
```

## Layout

| Folder              | Content                                                                                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/app/api/`      | The only code that knows the API's field names. `api-types.ts` mirrors the API's JSON, `mapping.ts` maps it to the client types, and `HootDraftApi` has one typed function for each API route                                        |
| `src/app/domain/`   | The client types, in the terms of `GLOSSARY.md`                                                                                                                                                                                      |
| `src/app/session/`  | The login session store and the route guards                                                                                                                                                                                         |
| `src/app/draft/`    | The part that each route with a Draft ID shares, the Draft store, and its updates                                                                                                                                                    |
| `src/app/shared/`   | The widgets: navigation bar, footer, modal, confirm prompt, working modal, toasts, loading indicator, tooltip, dropdown, toggle switch, reCAPTCHA box, and the parts that forms share (`form/`). Each outputs the Bootstrap 3 markup |
| `src/app/features/` | The screens. A route whose screen Phases 5 to 8 have not built yet shows a placeholder                                                                                                                                               |
| `src/styles/`       | The Less files of `app/css/` (one import of `style.less` now reads `animations.less`), and `legacy.css` for the rules of the old widget libraries                                                                                    |

## Settings of an installation

`public/client-config.js` holds the reCAPTCHA site key. The browser reads it at run time, so one build serves every installation. The checked-in key is Google's public test key: a server with a real `RECAPTCHA_SECRET` refuses it, so replace the file when you deploy.

## Rules

- A component reads signals and calls store methods. It never subscribes to an Observable. RxJS stays in the stores and in `src/app/api/`.
- No zone.js. Fix a change detection problem in the signal.
- Ask the maintainer before you add a package. See `AngularRewrite.md`, Section 2.1, item 9.
- Unit tests are for stores and pure logic, written test-first. Components need no unit tests: the E2E suite in `e2e/` covers them. A component test may cover an outcome that the E2E suite can't reach yet, such as PROFILE-02, which needs the Draft screen.
