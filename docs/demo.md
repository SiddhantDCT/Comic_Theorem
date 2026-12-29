# Walkthrough for reviewers

Use an isolated deployment with a development Firebase project and PostgreSQL. Keep the existing production link separate until rollout.

1. Search for **Saga #1**. Open the result to show issue-specific navigation. Try **Bersrek**, **Bruce Wayne**, **zombie apocalypse** and **completed manga under 130 chapters**. Explain the difference between spelling correction, identity links, learned similarity and structured constraints.
2. Save two titles as a guest and open a Pepper & Carrot episode. Sign in and choose **Merge guest data** under My library. Show the synced status. Load the same account in a clean browser profile.
3. Open episode 36 and jump to page 12. On the second device, return to the same episode, advance a page and sync the first device. Compare the independent histories and explain how an intentional reset differs from taking the largest page number.
4. Open the For you shelf. Inspect the reason on a recommendation and dismiss it. Restore hidden suggestions from My library. Show how the catalog still works when personalization is disabled.
5. Open Studio, name a strip, save a copy under Projects, reopen it on the other device and export a GIF.
6. Show the evaluation results and the duplicate-operation and outage tests. Discuss the small dataset, noisy measurements and remaining rollout gates.

## Suggested résumé language

- Built a Next.js and PostgreSQL reading tracker with Firebase-verified ownership, optimistic offline writes, revision checks and replay-safe transactions.
- Designed a repeatable catalog importer for 145 series, 3,422 issue records and 1,508 editions with atomic publication and last-known-good fallbacks.
- Evaluated hybrid lexical and latent semantic retrieval against keyword search on 12 manually judged queries, measuring MRR of 0.958 versus 0.500.

Use these as development results. Do not imply production traffic, adoption or engagement improvements.

## Interview questions

**Why combine relational records and JSONB?** Shelf ownership, ordering and series identity require constraints. Project frames and source-specific credit metadata vary in shape and are usually accessed together. Validation happens at the API boundary.

**How do retries avoid duplicating writes?** The server locks the account, checks the operation receipt and compares the document revision. A duplicate receives an acknowledgment. A different operation with a stale base receives a conflict. Neither recreates a deleted entry.

**Why use Firebase and PostgreSQL together?** Firebase manages identity. The API checks the token against Firebase and uses the verified subject to scope each database operation. The browser never supplies an authoritative owner.

**What happens if a provider fails?** The worker keeps previous valid entries and timestamps. The import rejects incomplete catalogs. Cached and bundled snapshots allow browsing during storage outages. A failed private write stays local for retry.

**Why keep the original ranker for one seed?** On six manually selected single-title examples, it ranked the judged matches better than the experimental blend. This is a development sanity check. A broader held-out sample with real consented feedback is needed to estimate usefulness.

**What breaks first at larger scale?** Full catalog projection and full account reads grow with data size. Measure actual traffic before adopting an external inference service. Next steps would be incremental change feeds, per-entry revisions, background embedding jobs and a database vector index if exact scans become costly.
