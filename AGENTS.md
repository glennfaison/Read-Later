# Agent Context

## Project Mission

ReadLater is building a responsive web application for accountless timed messages. A Sender composes a rich-text message, optionally adds images or GIFs, chooses an absolute unlock time, and shares a public link or uses WhatsApp. A Recipient opens the public link before unlock to see a countdown and can read the message repeatedly after unlock.

The repository name is ReadLater; it is a working codename and does not limit future product naming.

## Branching and Releases

- `develop` is the integration branch for ongoing development. Open feature and fix pull requests against `develop`.
- Do not push development work directly to `main`.
- Test and review changes on `develop` before opening a release pull request from `develop` to `main`.
- `main` is the production branch; only release pull requests should merge into it.
- Production deployment must track `main`, not `develop`.

## MVP Outcomes

- A Sender can create a timed message without an account.
- A Sender can choose a future unlock date and time in their local timezone.
- The creation confirmation shows the unlock time and the creation flow provides a public share link and a separate secret management link.
- A Recipient can open the public link on desktop or mobile web.
- Before unlock, the Recipient sees a countdown and no hidden message content or attachment metadata.
- After unlock, the Recipient sees rich text and attachments.
- A public link remains usable repeatedly after unlock.
- A Sender can copy the public link and invoke native WhatsApp sharing.
- A Sender can edit or delete the timed message through the secret management link.
- A Sender can edit only before unlock; after unlock, editing is disabled.
- Editing before unlock updates the existing public share link; it does not require redistribution.
- A Sender can delete until the timed message is automatically expired.
- Messages expire 30 days after the scheduled unlock time, whether or not anyone opened them.

## Content Rules

- Timed messages support rich text and emoji.
- Supported rich-text behavior should be equivalent to the useful subset of WhatsApp: bold, italic, strikethrough, monospace, lists, and links.
- Unsupported pasted HTML and arbitrary styles must be stripped. Pasting should preserve supported formatting without scripts or layout markup.
- Text is limited to 5,000 characters.
- Attachments are limited to images and GIFs.
- A timed message may contain up to 3 attachments.
- Each attachment may be up to 10 MB.
- Documents and arbitrary file attachments are outside MVP scope.

## Recipient and Timezone Rules

- The MVP has no named Recipient or stored contact relationship.
- Anyone holding the public share link may open it.
- Unlocking is based on an absolute UTC instant chosen through a Sender-local date/time control.
- The Recipient countdown and unlock confirmation use the Recipient's browser timezone.
- Presets may include festive defaults such as Christmas or New Year, but Send now must be an explicit action.
- Empty or past unlock times must be rejected unless the Sender explicitly chooses Send now.
- Send now uses the server's current time and reveals immediately according to the normal unlock flow.

## Sender Management

- No account is required for creation or management.
- The public share link and secret management link must be separate.
- The public share link grants read access only after unlock.
- The secret management link is the only MVP control surface for editing and deletion.
- A lost management link is not recoverable in the MVP.
- Account-based login, cross-device history, and recovery are future work; implementation must not create account dependencies in the core timed-message flow.

## Encryption and Data Lifecycle

- Encrypt rich text and attachments in the browser before upload.
- Store only ciphertext and the unlock metadata needed for server-side access control.
- Keep the public-link decryption key in the URL fragment so it is not sent to the server.
- Do not release ciphertext to the public share page before the unlock time.
- Server-side authorization must fail closed for unlocked-content requests before unlock.
- Management authorization must be secret, capability-based, and separate from public read authorization.
- Do not log share keys or management secrets.
- A public share link remains repeated-read after unlock.
- Automatic expiration is scheduled for 30 days after the timed message's Unlock Time.
- Delete ciphertext and associated attachment objects after deletion or expiration.
- Future accounts must not silently migrate or claim accountless timed messages.

## UX Boundaries

- Before unlock, show a countdown and the unlock time in the Recipient's timezone.
- Do not reveal message text, attachments, sender identity, or attachment metadata before unlock.
- After unlock, render sanitized rich text and supported image/GIF attachments.
- Invalid, deleted, or expired public links should receive a safe generic state rather than exposing whether the timed message exists.
- Invalid or lost management links must not expose a sender's public link or message content.
- The MVP is a responsive web experience for desktop and mobile browsers.
- Native mobile applications are out of scope unless the product explicitly changes direction.

## Engineering Expectations

- Start with Next.js and TypeScript.
- Use PostgreSQL for durable application data.
- Use S3-compatible object storage for encrypted images and GIFs.
- Use Drizzle for PostgreSQL access.
- Use TipTap for rich-text editing.
- Target Vercel-style serverless deployment initially, while keeping application data access and object storage behind repository/provider abstractions.
- Keep framework, deployment, and storage adapters replaceable; do not spread provider-specific APIs through domain logic.
- Keep the domain terms in CONTEXT.md authoritative.
- Prefer small, complete features that prove the timed reveal loop.
- Add focused tests for:
  - Future-time validation and Send now behavior
  - UTC storage and timezone presentation
  - Public reveal boundaries before and after unlock
  - Editing before unlock and rejecting edits after unlock
  - Repeated public reads after unlock
  - Deletion and 30-day expiration
  - Attachment count, type, and size limits
  - Rich-text sanitization
  - Invalid share and management links
- Do not choose framework, database, hosting, or cryptography libraries merely to fill the MVP; record a real trade-off as an ADR if the decision is hard to reverse, surprising, or implementation-constrained.
- Do not implement documents, named recipients, accounts, delivery receipts, or one-time reveal behavior in the MVP.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
