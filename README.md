# Comic Theorem

[Explore the catalog](https://comic-theorem.vercel.app) · [Reading room](https://comic-theorem.vercel.app/read) · [Publishers](https://comic-theorem.vercel.app/publishers) · [Read a preview](https://comic-theorem.vercel.app/series/absolute-batman#issues) · [Browse new releases](https://comic-theorem.vercel.app/releases) · [Walk down Panel Street](https://comic-theorem.vercel.app/street) · [Weekly RSS](https://comic-theorem.vercel.app/feed.xml)

Comic Theorem is a comic and manga discovery site and personal reading tracker. The bundled catalog includes 145 series, 3,422 indexed issues and ten curated lists. The reading room brings together 39 full episodes of Pepper&Carrot and 85 public issue previews.

## Engineering branch

[Implementation report](docs/implementation-status.md) · [Architecture and data model](docs/architecture.md) · [Setup and recovery](docs/operations.md) · [Portfolio walkthrough](docs/demo.md)

The links above point at the existing public release. This development branch adds optional PostgreSQL persistence, revisioned sync, issue-aware search, local latent semantic analysis and explainable recommendations. No production deployment is part of this change. Use the local setup to exercise the new features.

## Things to try

- [Panel Studio](https://comic-theorem.vercel.app/studio) lets you make a comic with Inky, the pixel ninja from the loading screen. Drag the character or use the arrow keys. Pick a backdrop, pose and sound effect for each of up to four panels. Rearrange panels, undo changes and preview the strip, then download a print layout as PNG or an animated GIF. Start from a template or save up to 24 projects locally. Copy link puts an editable strip in the URL fragment. Anyone with the link can open a copy.
- [Open a daily pack](https://comic-theorem.vercel.app/pack) for two issue previews and a full episode. Choose a genre, add unread picks to the reading queue and see which days you opened a pack this week. My cards keeps each distinct pull in a browser-local collection. Filter by reading status, favourite a card or queue unread picks. Daily selections change at midnight UTC.
- [Search the issue archive](https://comic-theorem.vercel.app/archive) by title, issue number or publisher. Try **Saga #1**, select first issues or open a preview in the reader. Unfiltered browsing reshuffles after a full pass. Filtered results stop at the last match.

- Hover over a cover or focus it with the keyboard to see a genre badge. The main carousel rotates through five spotlights. Studio and Daily Pack stay visible just below it. Use the arrow controls, swipe, or pause motion from the banner or the Read menu. The page respects reduced motion on first visit.
- [Compare two characters](https://comic-theorem.vercel.app/characters?compare=batman,spider-man), then jump into a related series. The character guide has 44 profiles. Its six power ratings are fan estimates.
- Find a comic behind a [movie or TV series](https://comic-theorem.vercel.app/screen), browse [publisher news](https://comic-theorem.vercel.app/news) or filter [trailers, first looks and interviews](https://comic-theorem.vercel.app/news?view=trailers). Listings link to DC’s official video pages.
- Compare reader and critic ratings for first issues in [Community](https://comic-theorem.vercel.app/community). Use **Biggest split** to find the most divisive titles. [Shop](https://comic-theorem.vercel.app/shop) filters US digital editions by price and wishlist.

- Read [Pepper&Carrot](https://comic-theorem.vercel.app/read/pepper-carrot/1) in a vertical strip or turn pages with the arrow keys or a swipe. Log episodes in your library, bookmark a preview for later or return to the last page you opened.
- Explore the publisher directory to find a new imprint, or search the reading room by series, publisher and genre.
- Search with **Ctrl / Cmd + K**. Filter by creator, publisher, genre or format. Save favorite books to get recommendations.
- Open a series to compare editions, explore issues, read critic excerpts, preview available pages, and record a personal review. The reader supports swiping, zoom, arrow keys and Escape.
- Track the last chapter, volume or issue read. Books in progress appear in **Continue reading** on the homepage. Keep separate plans, wishlists and bucket lists in [My Library](https://comic-theorem.vercel.app/library).
- Explore four weeks of reviewed releases in the [release calendar](https://comic-theorem.vercel.app/releases). Find issues by title or publisher, and sort by score or review count.
- Scroll through the issue archive. Each daily shuffle visits every indexed issue once before rearranging the selection. Pause automatic loading to use the footer.
- Open **Panel Street** from the Play menu. Walk with the arrow keys, A and D, the scroll wheel or a swipe. Press E to visit a shop and M for the map. Each of the 14 genres has a shelf and a passport stamp.
- On this development branch the corner gamepad opens Panel Street. The centered footer runner opens [Ink Dash](https://comic-theorem.vercel.app/dash). Practice mode slows down the run and gives you unlimited attempts. Tap or press Space to jump, collect loose pages and avoid ink spills. Press P to pause.

- [Browse volumes](https://comic-theorem.vercel.app/series/absolute-batman#volumes) by title or volume number. Enter an issue number such as `#5` to find collections that include it. Open a volume to see the source, release details, cover, issue links and progress controls where available. The issue directory lets you filter by creator, available previews or issue number and order by critic or reader rating.

## Data and provenance

Next.js App Router serves the pages and JSON endpoints. The catalog refreshes through a Vercel Cron job scheduled for 04:00 UTC daily. Vercel schedules on Hobby can run within the scheduled hour. The refresh uses limited concurrency, request deadlines and a short lock. Successful records replace older entries in Vercel Runtime Cache. Failed records keep their previous source timestamps. The bundled snapshot covers cold starts and outages.

| Source | Use |
| --- | --- |
| [Pepper&Carrot](https://www.peppercarrot.com/en/webcomics/peppercarrot.html) | English episodes by David Revoy and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Chapter thumbnails are cropped. The first three episodes are served locally as compressed WebP files. Other pages and animations load from the artist’s site. |
| [DC](https://www.dc.com/characters) and [Superhero API](https://akabab.github.io/superhero-api/) | Profiles, first appearances and portraits. Superhero API supplies the fan ratings. |
| [DC Movies](https://www.dc.com/movies) and [TVmaze](https://www.tvmaze.com/api) | Film and TV details and posters. The TVmaze entries include shortened summaries and are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). |
| [DC](https://www.dc.com/comics), [Image Comics](https://imagecomics.com/news) and [IDW](https://idwpublishing.com/blogs/news.atom) | News headlines and links. [DC Video](https://www.dc.com/videos) supplies trailer listings. |
| MangaDex | Series metadata, creators, publication status, tags, followers and Bayesian scores |
| Comic Book Roundup | Series, issue lists, ratings, pull lists, weekly release dates, public preview URLs and attributed critic excerpts |
| Open Library, VIZ, DC, Image Comics and Penguin Random House | Work records, edition details, ISBNs, publisher pages and illustrations |
| Google Books | In-site previews for embeddable editions, subject to regional availability |
| Apple Books | US digital editions matched by product ID, title, author, currency and store URL |

The volume index includes numbered Japanese editions from MangaDex and collected editions from Comic Book Roundup and Penguin Random House. US digital links use the Apple Books title, volume number and creator. Japanese and English releases can differ. A listing may represent an omnibus, deluxe edition or upcoming release. Series with no verified collections retain their individual issue entries.

The first series visit each UTC day checks the volume list and issue credits. The page opens with saved records while those checks run. `npm run refresh:volumes -- saga one-piece` rebuilds selected bundled entries. Omit the IDs to check the full catalog.

The daily refresh also checks publisher headlines, DC video listings and TVmaze network and status fields. The site keeps the last successful results per feed. Profiles, movie records and the first-issue scores in Community come from the bundled indexes.

Print comparison links use an ISBN when available or the series title, year and publisher. Digital listings show the edition and last price check. A price observation does not guarantee availability or the lowest price. Previews stay within the site and use public samples or the provider’s embedded reader. Each series shows sources. Artwork and reviews belong to their respective publishers, creators and reviewers. See [cover and spotlight credits](COVERS.md).

## Accounts and storage

Firebase Authentication handles email, password resets and Google sign-in. The server verifies ID tokens and derives the account key. Guests and deployments without DATABASE_URL retain compressed HttpOnly cookies. On a database-backed deployment, signed-in readers synchronize their library, profile, reading queue, recent and finished issues, positions, reviews, Studio draft and projects, pack activity and recommendation settings. Open My library to merge guest titles and reading sessions, resolve conflicting versions, hide recommendations or retry a pending update. A profile export includes the library only. Theme, motion, arcade scores and passport stamps remain browser settings. Browser copies survive sign-out. Keep personal devices locked.

## Local development

Use Node.js 22 or 24. Run the following commands and open [localhost:3000](http://localhost:3000).

```sh
npm ci
npm run dev
```

For tests and a production build, run the following commands.

```sh
npm test
npm run typecheck
npm run check:secrets
npm run build
npm start
```

To deploy a fork, configure your own Firebase web app in `lib/firebase-config.ts`, enable the desired sign-in providers and authorize your domain. The web configuration identifies the public client. Keep administrative credentials out of the repository. Connect the repository root to Vercel with the Next.js preset. Set a private `CRON_SECRET` in the Vercel production environment and redeploy. Scheduled refreshes require this secret. If a run is missed or the secret is unset, the first production homepage visit after 05:00 UTC starts a background check for stale data. The current catalog stays available during the check.

## Security

The document policy uses a new nonce per request and restricts embedded readers and remote image sources. Library writes validate the origin, content type, request size and data schema. The server only resolves issue links from its catalog. Each external response has a timeout and the catalog scraper caps the size it parses.

Run `npm run check:secrets` after staging changes to check the Git index for common credential formats. It does not search Git history. Revoke exposed credentials at the provider even after deleting them from a file.

## API

| Route | Behavior |
| --- | --- |
| `GET /api/catalog` | Catalog, latest releases, calendar coverage and check times |
| `GET /api/channels` | Character profiles, screen adaptations, news, video listings and feed check times |
| `GET /api/search` | q, genre, format, publisher, status, author, artist, year, access, sort, offset and limit up to 50. Use view=suggest for compact results. |
| `GET /api/discovery` | Public quantized catalog vectors and model version |
| `GET /api/health` | Check storage mode and database availability |
| `GET, PUT /api/sync` | Verified account documents in database mode. Writes require a base revision and operation UUID. |
| `GET /api/volumes?series=saga` | Volume metadata, source references and collected issue numbers for one catalog title |
| `GET /api/volumes/cover?series=one-piece&number=1` | Cached Japanese thumbnail for a catalog volume |
| `GET /api/issue` | Known series and issue number, or a current release slug |
| `GET /api/discover` | Issue batches by seed and offset, with optional q, publisher and mode (all, first or preview) |
| `GET, PATCH /api/library` | Read a library. Cookie-mode writes save or remove titles, update a profile or restore a backup |
| `GET /api/cron/catalog` | Authenticated daily refresh with same-day deduplication |
| `GET /feed.xml` | Six new picks each Monday |

## Maintenance

[Character records](data/characters.json) and [screen records](data/screen.json) use stable series IDs to link back to the catalog. Each includes a source URL and original artwork URL. The [publisher snapshot](data/dispatch.json) is the fallback for the feeds in `lib/dispatch.ts`. When a publisher changes its markup, update the parser and the corresponding tests.

Keep the series IDs in `data/editions.json` stable. Match edition references in `data/references.json` and verified Apple Books product IDs in `data/offers.json`. Use `npm run refresh` to update the bundled catalog and `npm run refresh:issues` to refresh the fallback issue index. Review data changes before committing. The production cron updates the runtime cache independently of Git.
