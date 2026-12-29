# Local verification

## Search

The evaluation uses 12 manually judged queries in scripts/evaluate.ts. A correct result for the issue case must also route to the selected issue, covered separately in unit and browser tests. For scoring, the identifier is the parent series. All models use the same bundled data. The PostgreSQL baseline uses English plain text ranking over titles, publisher, creator and description. Semantic scores use the LSA projection without filters. Hybrid adds constraints, fuzzy matching and rank fusion.

| Search | Precision@10 | Recall@10 | NDCG@10 | Reciprocal rank@10 |
| --- | ---: | ---: | ---: | ---: |
| Original keyword | 0.075 | 0.500 | 0.500 | 0.500 |
| PostgreSQL text | 0.075 | 0.444 | 0.413 | 0.438 |
| LSA | 0.133 | 0.847 | 0.770 | 0.887 |
| Hybrid | 0.150 | 0.917 | 0.894 | 0.958 |

## Related titles

Six single-title seeds each have two to four manually selected relevant titles. The model receives a five-star seed and must exclude that title. Labels represent examples of related reading, with no observed user behavior. The mixed score failed to beat the metadata baseline. The shipped single-seed fallback therefore uses metadata. The multi-title personalized experience needs independent multi-title evaluation.

| Ranking | Precision@10 | Recall@10 | NDCG@10 | Reciprocal rank@10 |
| --- | ---: | ---: | ---: | ---: |
| Follower count | 0.067 | 0.222 | 0.161 | 0.208 |
| Metadata | 0.200 | 0.625 | 0.543 | 0.639 |
| LSA | 0.183 | 0.556 | 0.422 | 0.496 |
| Experimental blend | 0.167 | 0.583 | 0.523 | 0.625 |
| Selected single-seed path | 0.200 | 0.625 | 0.543 | 0.639 |

Both tables are macro averages. Precision divides by ten even for fewer returned titles. Recall divides by the number of positive labels. NDCG uses binary gains discounted by log2(rank + 1) and an ideal list of labeled matches. Reciprocal rank is zero for no match in the top ten. Unjudged titles count as misses. Development and evaluation examples overlap. These results measure the small fixtures and are unsuitable for claims about general accuracy, engagement or production relevance.

## Homepage measurements

Headless Chromium, 900 px high, local production server and blocked external browser requests. The 390 px viewport emulates touch. Each result is one observation. Resource Timing transfer sizes exclude the navigation document. JS counts observed script URLs, including dynamically requested chunks. The image column uses WebP, PNG and SVG URL matching. Snapshot time was 2.2 s after load. CPU contention, cache warmth, animations and media requests vary. These runs establish regression evidence and cannot demonstrate a production speedup.

| Run | Load ms | LCP ms | CLS | JS bytes | Image bytes | Resources | Resource bytes | Axe violations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Desktop before](evidence/before1440.jpg) | 7484 | missing | 0 | 282375 | 1782508 | 59 | 2358146 | 24 contrast nodes |
| [Desktop after](evidence/after1440.jpg) | 4095 | 4940 | 0.00290 | 283883 | 1782508 | 66 | 2529097 | 0 |
| [Mobile before](evidence/before390.jpg) | 7488 | 7916 | 0 | 282375 | 1647010 | 66 | 3595009 | 10 contrast nodes |
| [Mobile after](evidence/after390.jpg) | 1982 | 4012 | 0.00005 | 283883 | 1647010 | 74 | 3766445 | 0 |

The before desktop observer produced zero, so LCP is unavailable. After captures were taken on the first upgraded build before the final search filter and replication refinements. Total bytes and JS increased in these samples. The axe run covered wcag2a, wcag2aa and wcag21aa tags on the default dark homepage. It does not certify accessibility of the other routes, light theme, assistive technology or physical mobile devices. Lighthouse was not run.

The baseline production build took 35.344 seconds. The second upgraded build took 46.985 seconds. Longer builds now include generation of the public discovery index. Baseline tests passed 49 of 49. Production-only dependency audit reported zero known vulnerabilities at test time. The secret scan covers staged files and cannot establish that historical credentials were revoked.

## API benchmarks

Local production builds with one warm-up and 30 sequential response-body reads per route. Values are the 15th and 29th ordered samples in milliseconds. Baseline had browser storage and dependency installation running concurrently. The development build used PostgreSQL with warm caching. These are different conditions, so no speedup should be inferred.

| Endpoint | Before p50 | Before p95 | Upgraded p50 | Upgraded p95 |
| --- | ---: | ---: | ---: | ---: |
| Search for Batman | 119.19 | 296.98 | 13.83 | 118.09 |
| Catalog | 424.84 | 1103.92 | 20.97 | 45.96 |
| Guest library | 96.96 | 342.90 | 3.55 | 6.63 |

The second upgraded build completed 40 additional suggestion requests across four concurrent clients with p95 of 214.18 ms and throughput of 67.48 requests/s on loopback. This was a short smoke test, without network delay or a public traffic profile. The final synonym change came after this sample.

The first browser concept test exposed a missed match. The Walking Dead synopsis uses “undead” where the query uses “zombie”. The updated token normalizer groups a small set of synonyms across both documents and queries, and the ranker now considers corresponding synopsis matches. The evaluation tables above include this change. Because this query helped tune the model, it is essential to measure a new independent set before drawing conclusions.

Final verification on the synonym build completed in 48.750 seconds for the production build and 34.720 seconds for 58 passing automated Node tests including the loopback database integration. ESLint and TypeScript passed. Build and test jobs overlapped on a shared two-core environment.
