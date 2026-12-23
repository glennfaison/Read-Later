# Letter for Later

Letter for Later lets anyone write an encrypted message, choose when it can be opened, and share a link. Recipients see a countdown; the message and images remain encrypted until the server releases them after the unlock time.

## Local development

Requirements: Node.js 22+ and Docker Compose.

```sh
npm ci
cp .env.example .env
docker compose up -d --wait
npm run storage:init
npm run db:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). RustFS's local console is at [http://localhost:9001](http://localhost:9001), using the S3 credentials in `.env`. Local credentials are for development only.

## Public information for agents and crawlers

The production homepage negotiates `Accept: text/markdown` and serves a Markdown overview while preserving HTML for browser requests. Unknown public paths requested as Markdown receive an HTTP 404 with a Markdown explanation and links to the product guide and sitemap. The public agent instructions are at `/llms.txt`; they explain appropriate use, consent boundaries, and that there is no documented public creation API. The XML sitemap is at `/sitemap.xml`, and crawler rules are at `/robots.txt`.

The public `/about`, `/contact`, and `/privacy` pages describe the product, contact channel, encryption model, and retention behavior. Update `SITE_CONTENT_LAST_MODIFIED` in `src/lib/site-config.ts` when these public pages materially change.

PostgreSQL is published on port `5433` to avoid conflicts with an existing local PostgreSQL service on `5432`. If you already have a `.env.development`, copy `.env` to `.env.development.local` so Next.js uses the local services during development.

The browser encrypts attachments before uploading directly to private object storage. Local development uses RustFS through the S3-compatible adapter. On Vercel, connect a **private** Blob store to the project’s Preview and Production environments and set `STORAGE_PROVIDER=vercel-blob`; Vercel supplies the store ID and short-lived OIDC credentials. Do not add a long-lived Blob read-write token. The Vercel adapter issues path-scoped, short-lived upload and download URLs and limits encrypted uploads to the attachment size cap.

The local RustFS service allows the `localhost:3000` origin; `npm run storage:init` creates the local bucket. For other S3-compatible providers, configure CORS to allow the app origin, `PUT` and `GET`, and the `Content-Type` request header. Attachments are removed by message deletion and the scheduled expiration job; no upload-relative Blob TTL is used because messages may unlock far in the future.

Before a public launch, configure production-grade rate limiting and abuse controls, use TLS for the app and storage endpoint, and verify the scheduled cleanup and object-store lifecycle in the deployment environment.

## Neon preview branch cleanup

The `Delete Neon preview branch` workflow deletes the Neon branch named `preview/<git-branch>` when its GitHub branch is deleted. It skips `main` and `develop`, protects Neon primary/default/protected branches, and does nothing if there is no exact match. It does not delete Vercel deployments or clean up branches deleted before the workflow is enabled.

Add these repository Actions settings before relying on the workflow:

- Secret `NEON_API_KEY`: a Neon API key. Treat it as a privileged credential and keep workflow changes reviewed.
- Variable `NEON_PROJECT_ID`: the Neon project ID.

GitHub runs `delete` workflows only when the workflow exists on the repository's default branch (`develop` here), so merge this workflow there before deleting branches you want cleaned up.

The API accepts `application/json` requests and enforces a 512 KiB body limit while reading the request stream, including when `Content-Length` is absent. On Vercel Hobby, configure the available Firewall rate-limit rule for `/api/messages` at 5 requests per 60 seconds per IP. Vercel's counters are per-region, so this is abuse mitigation rather than a global request cap.

## Environment

Set these variables in a local `.env` file and in the deployment environment. Do not commit credentials. Production requires:

- `DATABASE_URL` or `POSTGRES_URL`: PostgreSQL connection URL. `DATABASE_URL` takes precedence; Vercel's Neon integration provides `POSTGRES_URL`.
- `DATABASE_URL_UNPOOLED`: optional direct connection URL used by database migrations when available.
- `STORAGE_PROVIDER`: `s3` for RustFS/S3-compatible storage, or `vercel-blob` for a connected private Vercel Blob store. Defaults to `s3`.
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: S3-compatible object storage.
- `S3_ENDPOINT`: optional for AWS S3; set it for compatible providers such as RustFS locally.
- `S3_FORCE_PATH_STYLE`: set to `true` for local RustFS and providers that require path-style URLs.
- `BLOB_STORE_ID`: supplied when the private Vercel Blob store is connected to the project. The Vercel Blob SDK resolves the short-lived OIDC token at runtime; do not copy tokens into source control.
- `CRON_SECRET`: a high-entropy secret used by the scheduled expiration endpoint.

## Commands

- `npm run dev`: start the development server.
- `npm run build`: build the production application.
- `npm run typecheck`: run the TypeScript checker.
- `npm test`: run focused domain tests.
- `npm run lint`: run ESLint.
- `npm run storage:init`: create the local S3-compatible bucket; restricted to a local HTTP endpoint.
- `npm run db:generate`: generate a Drizzle migration after a schema change.
- `npm run db:migrate`: apply migrations.

## MVP boundaries

- No accounts, named recipients, documents, or native apps.
- Text is limited to 5,000 characters; messages support bold, italic, strikethrough, monospace, lists, and links.
- Up to three JPEG, PNG, WebP, or GIF attachments are supported, at 10 MB each.
- The sender can edit before unlock and delete until expiration through the secret management link.
- Messages expire 30 days after the scheduled unlock time, even if unopened. On Vercel Hobby, cleanup runs daily; expired links are denied immediately, while physical object cleanup runs within 24 hours.
- `develop` is the integration branch. Feature and fix PRs target `develop`; reviewed release PRs go from `develop` to `main`.