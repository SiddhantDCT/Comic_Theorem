# Storage and discovery

## Before and after

The existing Next.js App Router application already verified Firebase tokens on the server, refreshed third-party metadata daily, and kept a bundled catalog for outages. A compressed cookie could hold 3,800 characters. A second browser had no reading history. Guest cookies remain a low-cost option. With DATABASE_URL enabled, verified accounts use the server as the source of truth and keep an offline replica on each device.

```mermaid
flowchart LR
    Browser -->|Firebase ID token| API[Next.js routes]
    API -->|accounts lookup| Auth[Firebase Auth]
    API -->|verified account key| PG[(PostgreSQL)]
    Browser -->|guest| Cookie[HttpOnly cookie]
    Browser --> Local[Browser replica and pending writes]
    Cron[Authenticated cron] --> Parsers[Source parsers]
    Parsers -->|atomic import| PG
    Parsers --> Cache[Vercel cache]
    Cache --> Catalog[Current catalog]
    PG --> Catalog
    Bundle[Bundled fallback] --> Catalog
    Catalog --> Search[Keyword and LSA ranking]
    Search --> Browser
```

## Data model

```mermaid
erDiagram
    ACCOUNTS ||--o{ DOCUMENTS : owns
    ACCOUNTS ||--o{ ENTRIES : tracks
    ACCOUNTS ||--o{ RECEIPTS : submits
    SERIES ||--o{ ENTRIES : referenced
    SERIES ||--o{ ISSUES : indexes
    SERIES ||--o{ EDITIONS : collects
    ACCOUNTS { text owner PK }
    DOCUMENTS { text owner FK
      text kind
      int revision
      jsonb payload }
    ENTRIES { text owner FK
      text series_id FK
      int ordinal
      jsonb entry }
    RECEIPTS { text owner FK
      uuid operation }
    SERIES { text id PK
      text source
      text publisher
      text title
      jsonb metadata }
    ISSUES { text series_id FK
      text label
      jsonb metadata }
    EDITIONS { text series_id FK
      text edition_key
      jsonb metadata }
    CATALOG { boolean slot PK
      timestamptz attempted
      jsonb snapshot }
    IMPORTS { bigint id PK
      text outcome
      jsonb stats }
```

Migration 001 creates a private schema. Composite keys lead with owner or series because reads always use that prefix. A second unique entry index orders the shelf. Series use the existing URL slug. Issue labels are text. An edition combines its parent, number, format and source URL since multiple volumes can share a URL. The import never infers identity from title similarity. Creators, genres, subjects, provenance and release metadata stay inside the versioned source snapshot and individual series records. The catalog row avoids rebuilding a complete view from thousands of rows on each read. Imports record counts of changed rows and IDs whose timestamps differ from the attempted date. That difference alone does not diagnose a provider outage.

## Sync protocol

1. The root passes a boolean for cloud mode. Guests keep the existing API. The server checks the Firebase lookup, audience, issuer, subject, expiry and revocation before deriving the owner. Credentials stay out of SQL, browser build parameters and application logs.
2. GET /api/sync reads only that owner. The client compares the local copy, last acknowledged value and current server revision. A matching legacy signed cookie seeds a new account. Guest library and room import is opt-in in My library. Existing account entries and page positions win collisions. If the account already has a page position for an episode, the guest cannot mark that episode finished. A queue without saved positions can also be imported. Originals are kept on the device.
3. Each PUT carries a document kind, value, base revision and operation UUID. Strict schemas and a 256 KiB body limit constrain input. An account row lock serializes compare-and-set and duplicate checks. Replacing a shelf, its profile revision and the operation receipt commits in one transaction. An empty shelf or review is an explicit write. A stale device cannot silently restore deleted titles.
4. A pending payload and UUID survive interrupted writes. Local edits update immediately. Focus, storage changes, reconnects, explicit sync and a foreground timer trigger reconciliation. Web Locks coordinate tabs where supported. Retries back off to one minute. A 409 re-reads the current document. My library offers the two conflicting versions. A deliberate restart can move to an earlier page.
5. Profile and shelf share a revision. Room history, drafts, saved projects, pack history, hearts, discovery preferences and individual notes have independent revisions. A conflict replaces a whole document after the reader chooses a side. Separate edits to different comics can therefore conflict. A future expansion should use per-entry revisions and deletion markers before increasing catalog scale.

The API enforces ownership on the server. The schema assumes a trusted, dedicated server role. Do not expose it through a client-accessible SQL API. Browser storage is readable by anyone with access to the same browser profile. Signing out detaches the replica and keeps unsent work for that account. Shared machines should use separate browser profiles. There is no encryption of local copies or automatic retention policy for receipts. A privileged database operator can read stored records.

## Refresh and failure behavior

Vercel schedules the existing route at 04:00 UTC. A cache lease limits overlapping work. Three paced workers keep previous valid records on parser failures. Explicit transient responses can retry once within a global deadline. Database imports serialize publication using an advisory transaction lock, reject missing IDs, ignore stale runs and upsert changed records. The application checks runtime cache, then a short-lived database snapshot, then bundled data. The DB health route reports availability separately from catalog freshness. A running job left by an abruptly terminated worker requires investigation. Static issue credits and edition directories still require their maintenance scripts. No external sources were scraped during the isolated tests.

## Retrieval and recommendations

Search filters first and uses exact, partial, character, creator and single-edit title matches. Issue queries require an indexed number and link directly into the issue pane. Semantic retrieval uses TF-IDF with repeated subject and genre fields. The top 48 eigenvectors of the document Gram matrix give a truncated SVD projection. Query vectors use the same vocabulary and singular values. Cosine scores must meet both an absolute cutoff and a threshold relative to the best score. Eligible rankings combine reciprocal ranks with constant 10 and a dominant exact-title boost. The bundled vectors are regenerated at build time for public discovery. Search refreshes the in-process model on ID or refresh timestamp changes.

The query parser separates title text from completion, manga and length filters. Bounds use known totals in the requested unit. An exact title query suppresses semantic expansion. For a comparison with an indexed work, retrieval uses that work’s vector and excludes the work itself. “Less dark” and “lighter” exclude titles tagged Horror or Tragedy, which is a limited proxy for tone.

This small English-heavy corpus supports exact scans. Local LSA avoids a hosted inference dependency. It cannot reliably interpret unseen synonyms, negation or complex language. Computing the Gram matrix scales quadratically in storage. For a materially larger corpus, benchmark a fixed pretrained model and pgvector against the judgments first. PostgreSQL text search is an evaluation baseline only.

Personalization runs on the device. A single positive seed uses the existing metadata ranker, which performed better in the small comparison. More history activates signed rating weights, completion, progress, recency, metadata overlap, quantized document similarity and a diversity penalty on repeated publishers and genres. Explanations reflect the strongest positive contributing title. Saved and hidden titles are excluded. With no positive history the existing editorial shelves remain. There is no collaborative filtering or behavioral tracking service.
