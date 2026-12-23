# Letter for Later

Letter for Later is a web application for creating private timed messages that become readable at a chosen future time. The MVP prioritizes the sender’s ability to compose and share a message without an account; it also supports festive use cases such as Christmas and New Year wishes.

## Language

**Timed Message**:
A message and its attachments that remain unreadable until an absolute unlock time.
_Avoid_: Scheduled post, delayed message

**Sender**:
The person who creates a Timed Message and receives a separate secret management link.
_Avoid_: Author, account holder

**Recipient**:
A person who opens a public share link and can read a Timed Message after its unlock time.
_Avoid_: Reader, viewer, contact

**Share Link**:
A public, unguessable URL that gives anyone with the link access to view a Timed Message after unlock.
_Avoid_: Read link, public link

**Management Link**:
A secret URL that lets a Sender edit or delete a Timed Message before or after unlock.
_Avoid_: Control link, admin link

**Unlock Time**:
The absolute UTC instant when a Timed Message can be decrypted and displayed.
_Avoid_: View time, reveal time

**Countdown**:
The Recipient-facing indication of the time remaining until a Timed Message reaches its Unlock Time.
_Avoid_: Timer, waiting screen

**Attachment**:
An image or GIF included with a Timed Message.
_Avoid_: Document, file

**Saved Messages**:
The Share Link + Management Link pairs for Timed Messages created in this browser, kept in this browser automatically and listed under the Links button. It stores only the link secrets and display metadata (no message content), has no account or sync, and is erased if browser data is cleared. Removing an entry only forgets the links locally; it never deletes the Timed Message.
_Avoid_: Inbox, history, account, backup

**Sender Attribution**:
An optional short display name or sign-off the Sender adds to a Timed Message. It lives only inside the encrypted message content, is shown to anyone with the Share Link after Reveal, and is not an account or a named Recipient.
_Avoid_: Author, profile, username

**Card Theme**:
An optional curated visual style for a revealed Timed Message (Classic, Christmas, New Year or Valentine). It lives only inside the encrypted message content, applies after Reveal and never to the Countdown, and defaults to the neutral Classic design.
_Avoid_: Template, skin, custom CSS

**Reveal**:
The transition from showing a Countdown to showing the decrypted Timed Message and its Attachments.
_Avoid_: Delivery, opening

## Relationships

- A **Timed Message** belongs to no named **Recipient** and one **Sender** in the accountless MVP.
- A **Timed Message** has exactly one **Unlock Time**.
- A **Timed Message** has zero or more **Attachments**.
- A **Share Link** can Reveal a **Timed Message** repeatedly after unlock.
- A **Management Link** controls one **Timed Message**.
- A **Sender** can edit a **Timed Message** until unlock and delete it until automatic expiration.

## Example dialogue

> **Dev:** "Does a **Recipient** need to identify themselves after opening the **Share Link**?"
> **Domain expert:** "No. Anyone with the link can see the **Countdown**, and they can read the **Timed Message** after **Reveal**."

> **Dev:** "Can a **Sender** update a message after scheduling it?"
> **Domain expert:** "Yes, until the **Unlock Time**. Existing **Share Links** should show the latest version without being redistributed."

## Flagged ambiguities

- "Sent" is not used to imply recipient delivery or acknowledgement; the product creates and shares a **Share Link**.
- "Contact" is not used for MVP recipient identity; recipients are identified only by possession of a **Share Link**.
