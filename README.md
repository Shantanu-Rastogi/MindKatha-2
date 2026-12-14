# MindKatha

The website for MindKatha, the clinical psychology practice of Leona Lahkar in Viman Nagar, Pune.
Angular 17 (standalone components), SCSS, a little Tailwind for resets.

## Run it

```bash
npm start          # dev server on http://localhost:4200
npm run test:ci    # single headless run of all unit tests (Karma + Jasmine)
npm run build      # the whole site for mindkatha.com, ready to publish, in dist/mindkatha-app-ng/browser
```

The site is 100% static and needs no backend process running locally.

## Where things live

| What | Where |
| --- | --- |
| Address, hours, email, helplines, FAQs, Google Maps links | `src/app/core/data/practice.ts` |
| Every service (names, descriptions, lengths) | `src/app/core/data/services.ts` |
| Colours, type, buttons, form fields | `src/styles.scss` (CSS custom properties at the top) |
| Booking rules (slots, notice period, phone checks, capitalising names) | `src/app/core/booking/booking-logic.ts` |
| Talking to the scheduling webhook | `src/app/core/booking/booking-api.service.ts` |
| Pages | `src/app/pages/*` |
| Photographs | `src/assets/photos/` |
| The address the site is served on | `src/CNAME` |

Change a fact once in `core/data` and every page that shows it follows.

## Photographs

The clinic pictures in `src/assets/photos/` are real photographs, resized from the owner's originals.
`leona.webp` is Leona's portrait, carried over from the previous site, and `leona-avatar.webp` is a square
crop of it.

**Leona's portrait.** It appears on the About page, beside the author line at the foot of content pages, and
in the search markup in `src/index.html`. To change it, replace `src/assets/photos/leona.webp`
(portrait, 4:5, 800 x 1000) and re-crop `leona-avatar.webp` (square, 192 px). Setting `portraitUrl = null` in
`src/app/pages/about-page/about-page.component.ts` shows her consultation room instead.

**WhatsApp.** Put the practice number in `whatsappNumber` in `core/data/practice.ts` and a
"Message the practice" link appears on the contact page.

**Google Maps.** `mapsUrl` opens the practice's own listing and `directionsUrl` gives directions to it. Both
carry the listing's place ID (`MAPS_PLACE_ID` in `core/data/practice.ts`), so they land on the listing
itself, not on a search for the address. The same ID is repeated by hand in the search markup in
`src/index.html` (`hasMap`) and in `scripts/prerender-routes.mjs`.

## How booking works

1. The visitor picks a service, a time and leaves their name and number (`/book`).
2. The form sends the request to a Google Apps Script web app (`google-calendar-webhook.gs`, deployed from
   Leona's Google account). Nothing is booked yet.
3. The practice inbox gets an email with Confirm / Decline buttons. Confirming creates the calendar event and invites the client.
4. WhatsApp is not automatic. That email, and the page shown after Confirm or Decline, carry tap-to-send WhatsApp
   links with the message already written: someone has to open one and press send. A client who left no email
   address hears back only this way.

Free and busy times come from Leona's Google Calendar through the same script. All times are IST.

A time is listed only while it can still be requested. One that has gone by, or that starts in under an hour
(`MIN_LEAD_MINUTES`), is not shown, and once nothing is left for today the list of days starts tomorrow. A
time that is still to come but already in the calendar is shown as booked.

The form only reports "sent" when the script confirms it. If the reply never arrives it says so and offers
a retry and a ready-written email instead.

`google-calendar-webhook.gs` in this repository is a copy of what should be deployed: editing it here changes
nothing until it is pasted into the Apps Script editor and redeployed.

**One label is kept on purpose.** The site calls the place a clinic, but for an in-person session the form
still tells the script `In-Person Studio (Viman Nagar, Pune)`. The script deployed today looks for the word
"studio" in that label to decide whether a confirmation carries the clinic's address. The copy of the script
here accepts either word and writes "Clinic" in every email; once that copy is deployed the label can be
changed (`WEBHOOK_MODE_IN_PERSON` in `booking-page.component.ts`), but it does not need to be.

### Testing the form without emailing the practice

The unit tests replace the network entirely. When trying the form by hand against the real webhook, remember that
**every submitted request emails the practice**. Use a clearly labelled test name.

## Publishing (`mindkatha.com`)

The site is hosted on GitHub Pages, from the `gh-pages` branch of `Shantanu-Rastogi/MindKatha-2`.

1. `npm run build` writes the whole site to `dist/mindkatha-app-ng/browser`: the app, a static page for
   every route (`/services`, `/about`, `/contact`, `/book`, `/legal`, `/privacy`, `/terms`, `/consent`),
   `404.html` for any other address, `CNAME` and `.nojekyll`. Node 18.13 or newer.
2. Publish the contents of that folder as the root of the `gh-pages` branch.

**Each route is written twice**, as `services.html` and as `services/index.html`. GitHub Pages answers
`/services` directly from the first. From the folder alone it redirects to `/services/`, and the address in
the canonical link and the sitemap would then be a redirect instead of the page. The folder copy keeps
`/services/` working.

**`src/CNAME` is the address the site is served on.** GitHub reads it from the published branch, so
publishing without it takes the site off its address. The last step of the build
(`scripts/check-site-address.mjs`) refuses to finish unless every page's canonical link, the link-preview
tags, the sitemap, `robots.txt` and the app's own code all name the address in `CNAME`, and every address
in the sitemap has its page. GitHub rewrites `CNAME`, without a final line break, whenever the address is
saved in the repository's Pages settings; the copy here is kept the same so that publishing does not undo it.

**DNS, at the registrar (GoDaddy).** Four `A` records for `@`, pointing to `185.199.108.153`,
`185.199.109.153`, `185.199.110.153` and `185.199.111.153`, and one `CNAME` record for `www` pointing to
`shantanu-rastogi.github.io`. GitHub sends `www.mindkatha.com` on to `mindkatha.com`.

**To move the site to another address**, change it in `src/CNAME`, `src/index.html`, `src/sitemap.xml`,
`src/robots.txt`, `scripts/prerender-routes.mjs`, `core/data/practice.ts`, `core/services/seo.service.ts`
and `app.routes.ts`. The build check names any place that was missed.

`src/_headers` holds security and caching headers in the form Cloudflare Pages and Netlify read. GitHub
Pages ignores it and sends its own, so it has no effect while the site is hosted there.
