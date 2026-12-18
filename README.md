# ReadLater

ReadLater lets anyone write an encrypted message, choose when it can be opened, and share a link. Recipients see a countdown; the message and images remain encrypted until the server releases them after the unlock time.

## Local development

Requirements: Node.js 22+ and Docker Compose.

```sh
cp .env.example .env
docker compose up -d
npm ci
npm run db:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). MinIO's local console is at [http://localhost:9001](http://localhost:9001) (`minioadmin` / `minioadmin`). Local credentials are for development only.

The browser uploads encrypted attachments directly to private S3-compatible object storage. The local MinIO bucket is configured for the `localhost:3000` origin. When deploying elsewhere, configure the bucket CORS policy to allow the app origin, `PUT` and `GET`, and the `Content-Type` request header.

Before a public launch, configure production-grade rate limiting and abuse controls, use TLS for the app and storage endpoint, and verify the scheduled cleanup and object-store lifecycle in the deployment environment.

## Environment

Copy `.env.example` to `.env`. Production requires:

- `DATABASE_URL`: PostgreSQL connection URL.
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: S3-compatible object storage.
- `S3_ENDPOINT`: optional for AWS S3; set it for compatible providers such as MinIO.
- `S3_FORCE_PATH_STYLE`: set to `true` for local MinIO and providers that require path-style URLs.
- `CRON_SECRET`: a high-entropy secret used by the scheduled expiration endpoint.

## Commands

- `npm run dev`: start the development server.
- `npm run build`: build the production application.
- `npm run typecheck`: run the TypeScript checker.
- `npm test`: run focused domain tests.
- `npm run lint`: run ESLint.
- `npm run db:generate`: generate a Drizzle migration after a schema change.
- `npm run db:migrate`: apply migrations.

## MVP boundaries

- No accounts, named recipients, documents, or native apps.
- Text is limited to 5,000 characters; messages support bold, italic, strikethrough, monospace, lists, and links.
- Up to three JPEG, PNG, WebP, or GIF attachments are supported, at 10 MB each.
- The sender can edit before unlock and delete until expiration through the secret management link.
- Messages expire 30 days after the scheduled unlock time, even if unopened. Vercel runs cleanup hourly; expired links are denied immediately, while physical object cleanup runs on the next scheduled cleanup.
- `develop` is the integration branch. Feature and fix PRs target `develop`; reviewed release PRs go from `develop` to `main`.