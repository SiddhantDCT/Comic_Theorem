# Comic Theorem

A discovery and reading tracker for comics, manga and graphic novels, built with Next.js App Router, TypeScript and React. The app works without API keys.

[Open Comic Theorem](https://comic-theorem.vercel.app)

## Read and discover

- Explore four illustrated spotlights, six editorial collections and 64 catalog entries. Trending is an editorial selection of popular titles. Weekly picks rotate on Mondays at 00:00 UTC and publish to an [RSS feed](https://comic-theorem.vercel.app/feed.xml).
- Press **Ctrl / Cmd + K** to search by title, creator, publisher, genre or format. Use arrow keys and Enter to open a result. Browse combines filters with relevance, title or publication date sorting.
- Open a series to copy a link, find library holdings on WorldCat, see similar titles or save the book. This is a discovery catalog. It does not host comic pages.
- Track issues and volumes, rate books, and filter the library by reading status. Recommendations use genre, creator, format and publisher overlap and exclude saved titles. Low ratings do not seed recommendations.
- Select the profile avatar to change the display name or move a library between browsers with a JSON backup. Importing replaces the current profile after confirmation.

## Run locally

Use Node.js 22 or 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production check, run the following commands.

```sh
npm test
npm run typecheck
npm run build
npm start
```

Vercel can deploy this repository with the Next.js preset, project root and default build settings. No environment variables, writable filesystem, external scraper, email service or database are required.

## Data and API

The server renders each reader’s initial state and handles updates through route handlers.

| Endpoint | Behavior |
| --- | --- |
| GET /api/search | Filter with q, genre, format, publisher, sort, offset and limit. Returns total and results. |
| GET /api/library | Read the browser’s current profile, progress and ratings. |
| PATCH /api/library | Validate a JSON save, remove, profile or restore operation. See lib/reader.ts for the request shapes. |
| GET /feed.xml | Six weekly picks in RSS 2.0 format. |

The library uses a compressed HttpOnly, SameSite=Lax cookie that renews for a year on each write. This is browser-local data, with no account, identity verification or automatic sync. Clearing cookies removes it. Treat backups as personal files. The server validates cookie contents and mutations with Zod and caps decompression size. A test checks the full catalog fits within the cookie budget. Move persistence to a database before expanding beyond that budget.

The prior prototype’s local favorites remain in their original storage format. This release starts a separate library. Weekly picks are available on the site and through RSS. The unverified payment form, subscription file writes, legacy admin screens and third-party keys were removed.

## Editorial maintenance

Keep IDs stable in lib/catalog.ts because links and library entries use them. Add a matching portrait WebP thumbnail under public/covers and record its source in [COVERS.md](COVERS.md). A null issue count lets readers track a series without a fixed end. Check changes with npm test.

Cover images, characters and titles belong to their respective rights holders. The illustrated spotlights and profile images were generated for this design. Fonts are self-hosted via Fontsource. Interface icons use Lucide.
