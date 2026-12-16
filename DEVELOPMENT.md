# Development

This page shows how to install HootDraft on your machine and run it for development. You run the API, the AngularJS client in `app/`, and the new Angular client in `client/` side by side. Both clients use the same API and the same database.

To install HootDraft on a server, see the [installation instructions](https://github.com/mattheworres/hootdraft/wiki/Installing-PHP-Draft). The Angular rewrite is described in `AngularRewrite.md`.

## What runs where

The developer box is a Docker Compose project at the repo root. It runs nginx, PHP 8.5-FPM, MariaDB 12.3, and Mailpit. The repo is mounted into the containers, so your edits are live. You build the clients on your machine, and nginx serves the build output.

| What | URL | Serves |
| --- | --- | --- |
| AngularJS client and API | `http://localhost:8000` | The gulp build at the repo root (`index.html`, `js/`, `css/`, `fonts/`) |
| New Angular client and API | `http://localhost:8001` | The build in `client/dist/browser/` |
| New Angular client, development server | `http://localhost:4200` | `ng serve`, with live reload. It sends `/api` to port 8000 |
| Email inbox (Mailpit) | `http://localhost:8025` | Each email that the API sends |
| MariaDB | `127.0.0.1:3307`, database `hootdraft` | The developer database |

Both clients use the API at `/api/` on their own port, which is the same API. A login on one port also logs you in on the other, because the browser shares cookies across the ports of `localhost`.

## Prerequisites

- Docker with Docker Compose.
- [nvm](https://github.com/nvm-sh/nvm), or another way to switch Node.js versions. The two clients need different versions:
  - The AngularJS client needs Node.js 20 (`.nvmrc` at the repo root) and Yarn 1.
  - The Angular client needs Node.js 24 (`client/.nvmrc`). Angular 22 does not run on Node.js 20.
- Git.

You don't need PHP, Composer, or MariaDB on your machine. They run in the containers.

## Install

1. Create the settings of the developer box, then edit the passwords in `docker/.env`:

   ```sh
   cp docker/.env.example docker/.env
   ```

2. Start the developer box. The first start builds the PHP image:

   ```sh
   docker compose up -d --build
   ```

3. Install the PHP packages and create the database tables:

   ```sh
   docker compose exec php composer install
   docker compose exec php vendor/bin/phinx migrate -e production
   ```

4. Install and build the AngularJS client at the repo root, with Node.js 20:

   ```sh
   nvm use        # reads .nvmrc: Node.js 20
   yarn install
   npx gulp build
   ```

5. Install and build the Angular client in `client/`, with Node.js 24:

   ```sh
   cd client
   nvm use        # reads client/.nvmrc: Node.js 24
   npm ci
   npm run build
   ```

6. Open `http://localhost:8000` for the AngularJS client and `http://localhost:8001` for the Angular client.

For more about the developer box, such as logs, the database, and the old `phpdraft` database name, see `docker/README.md`.

## Run both clients while you work

Use two terminals, one for each client. The developer box stays up in the background.

1. In the first terminal, at the repo root, rebuild the AngularJS client each time you save:

   ```sh
   nvm use
   npx gulp       # builds once, then watches app/ and rebuilds
   ```

   Reload `http://localhost:8000` to see a change.

2. In the second terminal, in `client/`, start the Angular development server:

   ```sh
   nvm use
   npm start      # ng serve
   ```

   Open `http://localhost:4200`. The page reloads when you save. The development server takes `/api`, `/images`, and `favicon.ico` from port 8000 (`client/proxy.conf.json`), so the developer box must be running.

   To see the production build instead, run `npm run build` and open `http://localhost:8001`. nginx serves the new build at once.

## Create your first account

1. Open either client and select **Commissioner Login**, then **Create a new account!**. In the developer box, the API skips the reCAPTCHA check: `RECAPTCHA_SECRET` is empty and debug is on.
2. Open Mailpit at `http://localhost:8025` and follow the link in the email. Your account is now Email Verified.
3. Optional: to make your account an Admin, give it the Admin role in the database. The API has no route that makes the first Admin:

   ```sh
   docker compose exec db sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE" \
     -e "UPDATE users SET roles = '\''ROLE_COMMISH,ROLE_ADMIN'\'' WHERE email = '\''you@example.com'\''"'
   ```

   Log out and log in again to see the **Admin Stuff** menu.

## Run the checks

| Check | Command | Where |
| --- | --- | --- |
| PHPStan, glossary terms, and PHP tests | `docker compose exec -T php composer check` | Repo root |
| PHP tests only | `docker compose exec -T php composer test` | Repo root |
| Angular client: lint | `npm run lint` | `client/` |
| Angular client: unit tests (Vitest) | `npm test` | `client/` |
| End-to-end tests (Playwright) | `npx playwright test --project=chromium --project=helpers` | `e2e/` |

The end-to-end tests run against a second Docker Compose project with its own database, on ports 8100 (AngularJS client) and 8101 (Angular client). They never touch the developer database. Build both clients before you start that stack. See `e2e/README.md` for its setup and for how to run the tests against the Angular client.

## Troubleshooting

- **Port 8001 answers 404, or shows an old version of the Angular client.** The build in `client/dist/browser/` is missing or old. Run `npm run build` in `client/`.
- **The AngularJS client shows an old version.** Run `npx gulp build` again at the repo root, or keep `npx gulp` running.
- **`ng` says that the Node.js version is not supported.** Run `nvm use` in `client/`. The repo root uses Node.js 20, which Angular 22 does not support.
- **No email arrives.** The PHP container sends each email to Mailpit, not to a real inbox. Open `http://localhost:8025`.
- **The database has old names (`phpdraft`).** See "Upgrading from the old `phpdraft` database name" in `docker/README.md`.
- **Requests are slow or time out after your laptop sleeps.** The clock of the Docker VM can fall behind. Restart Docker.

## More documentation

- `client/README.md`: the layout and the rules of the Angular client.
- `docker/README.md`: the developer box and its nginx routing.
- `e2e/README.md`: the end-to-end tests and their Docker stack.
- `GLOSSARY.md`: the domain terms. Use them in code, comments, and docs.
- `docs/writing-style.md`: how to write the docs, the plans, and the issue files.
- `AngularRewrite.md`: the plan of the Angular rewrite.
