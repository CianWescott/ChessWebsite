# Scranton Chess Club

[Scranton Chess Club](https://scrantonchess.org) helps local players find a Tuesday game at Marywood University, join the mailing list, and register for over-the-board tournaments. Organizers use the same site to publish events, manage rosters, and track entry fees.

[Run locally](#run-locally) · [Try a registration](#try-a-registration) · [Development commands](#development-commands) · [Deploy to Cloudflare](#deploy-to-cloudflare)

![Club homepage with the next meeting, location, calendar download, and Join the Club button](docs/screenshots/home.png)

## From tournament listing to paid entry

Players can expand an event to see round times, time controls, prizes, and directions. **Purchase Entry** opens a three-step form for section choice, player information, and payment. Players can request byes, add a US Chess membership, and pay online through Stripe or reserve a spot and pay cash at the event.

The screenshots use sample dates and fictional registrations. Here, the $5 student discount brings the early Championship fee from $17 to $12. If a player also qualifies for a rating-based price, the site uses the lower price.

<p align="center">
  <img src="docs/screenshots/tournament.png" width="71%" alt="Tournament listing with Championship and Scholastic fees, early entry deadline, and venue">
  <img src="docs/screenshots/entry-mobile.png" width="26%" alt="Mobile entry form showing the selected student discount and a $12 total">
</p>

Organizers can filter the roster by tournament, section, payment status, or team entry. **Export CSV** uses the current filters. The collected and outstanding amounts cover the visible page. In this example, three players have paid and two still owe $14 in total.

![Registration dashboard with five sample players, payment statuses, filters, and revenue totals](docs/screenshots/registrations.png)

## Run locally

Use **Node.js 24 or newer** and npm. Run the commands from the repository root in a POSIX shell. The lockfile includes Next.js, the OpenNext Cloudflare adapter, and Wrangler.

### Browse the public pages

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Try **Add to Calendar** to download the recurring meeting as an `.ics` file, or browse the [FAQ](http://localhost:3000/#qa) and [contact page](http://localhost:3000/contact).

The default Next.js dev server has no Cloudflare database bindings. The tournament page can show **No upcoming tournaments** even when the API is unavailable. Follow the steps below for a working database, public forms, and admin dashboard.

### Enable local tournaments and admin

Stop the dev server first. These steps use Wrangler's local D1 database and R2 storage. No Cloudflare login, payment key, or email account is needed for the cash registration walkthrough.

1. Create the local settings from [`.dev.vars.example`](.dev.vars.example) and apply the D1 schema. Keep your existing `.dev.vars` if you already have one. For a test run, leave Stripe, Resend, and Turnstile keys blank.

   ```sh
   cp -n .dev.vars.example .dev.vars
   npx wrangler d1 migrations apply chess-website-db --local
   ```

2. Create a development copy of the Wrangler config without the `ratelimits` array. Plain Next.js requests lack Cloudflare's `CF-Connecting-IP` header, so the deployed limiter would return HTTP 503 on local form submissions. Leave both deployment configs intact.

   ```sh
   sed '/"ratelimits": \[/,/^[[:space:]]*\],/d' wrangler.jsonc > wrangler.dev.jsonc
   ```

3. Add this block at the top of [`next.config.mjs`](next.config.mjs) in your local checkout. It lets OpenNext load the development bindings and `.dev.vars`. Keep this edit and `wrangler.dev.jsonc` local.

   ```js
   import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

   if (process.env.NODE_ENV === "development") {
     await initOpenNextCloudflareForDev({ configPath: "wrangler.dev.jsonc" })
   }
   ```

4. Start the server on loopback. The example settings enable `ADMIN_AUTH_BYPASS=true` for `admin@example.com`. This works only in development on `localhost` or `127.0.0.1`. Worker previews and deployments require Cloudflare Access.

   ```sh
   npm run dev -- --hostname 127.0.0.1
   ```

Open [the tournaments API](http://127.0.0.1:3000/api/tournaments). A new database returns `{"tournaments":[]}`. If you see a configuration error, check the OpenNext block and restart the server. For uploaded images and checkout links, set `SITE_URL=http://127.0.0.1:3000` in `.dev.vars` and restart.

## Skip a Tuesday meeting

Open [Club Admin → Meetings](http://127.0.0.1:3000/admin/meetings). The date defaults to the next scheduled Tuesday. Choose **Skip meeting** to skip that date or **Restore** to undo a skip. The homepage shows a red notice under **When** only if the upcoming Tuesday is skipped. **Next Meeting** shows the next date the club will meet.

New calendar downloads exclude skipped dates. Previously downloaded calendars do not update automatically.

## Try a registration

1. Open [Club Admin](http://127.0.0.1:3000/admin/tournaments) and choose **New tournament**. Enter a title, event type, and rating. Under **Location**, choose **+ Add new venue preset** and enter a venue name and address.
2. Set a price for the **Open** section and choose a future **Schedule date**. The first day's earliest **Registration end** time determines when online entry closes. If you enter an early price, set **Early discount ends** too.
3. Choose **Save** to create a draft. Check **Preview**, then choose **Publish** from the tournaments list.
4. Visit [Tournaments](http://127.0.0.1:3000/tournaments) and select **Purchase Entry**. For a local test, choose an active membership and enter a fictional name, an eight-digit test ID, and an email such as `player@example.com`. Choose **Pay at event with cash** and submit.
5. In [Registrations](http://127.0.0.1:3000/admin/registrations), open the player's row and select **Mark paid in person**. Confirm that the entry moves from outstanding to collected.

To test the mailing list, use **Join the Club** on the homepage and check [Mailing list](http://127.0.0.1:3000/admin/mailing-list). Without a Resend key, signup saves the address but returns HTTP 502 because the welcome email could not be sent. Cash registrations still succeed without email delivery.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Node.js tests for scheduling, pricing, registration, payments, and other application logic. |
| `npm run lint` | Run ESLint. |
| `npm run build` | Build the Next.js production app. |
| `npm run preview` | Build with OpenNext and run a local Cloudflare Worker. |
| `npm run cf-typegen` | Regenerate the Cloudflare binding types after changing Wrangler configuration. |

Next.js routes and API handlers live in [`app/`](app/). The `@/` alias points to [`src/`](src/). Tournament UI, pricing, admin tools, and server workflows live in [`src/tournaments/`](src/tournaments/). Mailing list tools live in [`src/club/`](src/club/). Keep Cloudflare bindings, authentication, Stripe, and email in [`src/shared/server/`](src/shared/server/) and out of browser code.

## Deploy to Cloudflare

The checked-in configs target the club's [staging](wrangler.staging.jsonc) and [production](wrangler.jsonc) Workers. Each has its own D1 database, R2 bucket, and rate limiter. For a separate deployment, replace the Worker names, service references, resource IDs, origins, and Access settings before running remote commands.

### Configure each environment

| Service | Configuration |
| --- | --- |
| Cloudflare | Bind `DB` to D1, `TOURNAMENT_IMAGES` to R2, and `PUBLIC_FORM_RATE_LIMITER` to the form limiter. Set `SITE_URL` to the public origin. |
| Admin | Protect both `/admin` and `/api/admin` and their subpaths with Cloudflare Access. Set the cookie to `SameSite=Lax`. Match the Access allowlist to `ADMIN_EMAILS` and set `CLOUDFLARE_ACCESS_TEAM_DOMAIN` and `CLOUDFLARE_ACCESS_AUD` for JWT verification. |
| Turnstile | Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the build environment and `TURNSTILE_SECRET_KEY` as a Worker secret. Keep the invisible widget disclosure on [the privacy page](src/legal/PrivacyPage.jsx). |
| Resend | Set `RESEND_API_KEY` as a Worker secret and `RESEND_FROM` to a verified sender. Club signups also notify the club inbox. |
| Stripe | Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` as Worker secrets. Start with a sandbox key. The app blocks live keys unless `STRIPE_ALLOW_LIVE=true`. |

Register `/api/stripe-webhook` on each public origin and use that endpoint's signing secret. Subscribe to `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.succeeded`, and `charge.updated`. The app confirms a card registration once Stripe reports payment covering the order total. Charge events provide settlement and fee information.

### Release

Authenticate with `npx wrangler login` and verify the target account with `npx wrangler whoami`. Use `npx wrangler secret put SECRET_NAME --config wrangler.staging.jsonc` for staging secrets. Use `--config wrangler.jsonc` for production. Keep secrets out of Git.

**Staging** — apply the schema and deploy with the staging Turnstile site key in the build environment.

```sh
npx wrangler d1 migrations apply chess-website-staging-db --config wrangler.staging.jsonc --remote
npm run staging:deploy
```

Verify admin access, registration, and Stripe sandbox payments on staging. The `staging:seed` script writes sample records to the remote staging site. The `stripe:staging:webhook` script replaces the staging webhook, and `stripe:sandbox:configure` writes a sandbox key to the default Worker. These scripts change remote services.

**Production** — switch to the production Turnstile site key and verify the production bindings and secrets before releasing.

```sh
npx wrangler d1 migrations apply chess-website-db --remote
npm run deploy
```
