# ReadLater

ReadLater lets anyone write an encrypted message, choose when it can be opened, and share a link. Recipients see a countdown; the message and images remain encrypted until the server releases them after the unlock time.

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

PostgreSQL is published on port `5433` to avoid conflicts with an existing local PostgreSQL service on `5432`. If you already have a `.env.development`, copy `.env` to `.env.development.local` so Next.js uses the local services during development.

The browser uploads encrypted attachments directly to private S3-compatible object storage. The local RustFS service allows the `localhost:3000` origin; `npm run storage:init` creates the local bucket. When deploying elsewhere, configure CORS to allow the app origin, `PUT` and `GET`, and the `Content-Type` request header.

Before a public launch, configure production-grade rate limiting and abuse controls, use TLS for the app and storage endpoint, and verify the scheduled cleanup and object-store lifecycle in the deployment environment.

The API accepts `application/json` requests and enforces a 512 KiB body limit while reading the request stream, including when `Content-Length` is absent. On Vercel Hobby, configure the available Firewall rate-limit rule for `/api/messages` at 5 requests per 60 seconds per IP. Vercel's counters are per-region, so this is abuse mitigation rather than a global request cap.

## Environment

Set these variables in a local `.env` file and in the deployment environment. Do not commit credentials. Production requires:

- `DATABASE_URL` or `POSTGRES_URL`: PostgreSQL connection URL. `DATABASE_URL` takes precedence; Vercel's Neon integration provides `POSTGRES_URL`.
- `DATABASE_URL_UNPOOLED`: optional direct connection URL used by database migrations when available.
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: S3-compatible object storage.
- `S3_ENDPOINT`: optional for AWS S3; set it for compatible providers such as RustFS locally.
- `S3_FORCE_PATH_STYLE`: set to `true` for local RustFS and providers that require path-style URLs.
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