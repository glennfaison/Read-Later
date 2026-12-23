import { SUPPORT_EMAIL } from "@/lib/site-config";

export const trustPages = {
  about: {
    eyebrow: "About the service",
    title: "A note from the future",
    paragraphs: [
      "Letter for Later is a web application for creating encrypted timed messages. A Sender writes a note, chooses an Unlock Time, and shares a link with someone they care about. Before that time, the Recipient sees a countdown; after it, they can read the message and its supported image attachments. The same Share Link can be opened repeatedly after the message unlocks.",
      "The service is designed for personal moments that are better shared later: a birthday wish, a holiday greeting, words of encouragement, or a note to open on a meaningful day. Messages can include supported rich text, emoji, and up to three images or GIFs. No account or named Recipient is required, and anyone holding a Share Link can open it after unlock.",
      "Message content is encrypted in the Sender's browser before upload. The decryption key is kept in the link fragment, which browsers do not send in ordinary HTTP requests. The server stores ciphertext and the information needed to control the Unlock Time and manage the message. A separate secret Management Link lets the Sender edit before unlock or delete the message while it remains available.",
      "Letter for Later is a small, focused service rather than a messaging network: it does not promise delivery, recipient identity, read receipts, or account-based recovery. The Sender is responsible for sharing the correct link and keeping the separate Management Link safe. For service questions or feedback, visit the Contact page.",
    ],
    sections: [
      {
        id: "who-its-for",
        heading: "Who it's for",
        items: [
          {
            heading: "A personal message for a future moment",
            body: "Letter for Later suits someone who wants to write a birthday wish, holiday greeting, milestone note, or words of encouragement now and let another person open it at a chosen time. The Sender shares the Share Link themselves; neither person needs an account, and the Recipient is not identified by the service.",
          },
          {
            heading: "A link is enough; delivery guarantees are not",
            body: "It works best when the Sender and Recipient are comfortable using a link and the Recipient can return to it after the Unlock Time. It is not a fit for urgent communication, guaranteed inbox delivery, read receipts, or long-term archiving. Anyone with the Share Link can read the message after unlock, and the message expires 30 days after its scheduled Unlock Time.",
          },
        ],
      },
      {
        id: "how-it-compares",
        heading: "How it compares to other ways to send a message",
        items: [
          {
            heading: "Scheduled email",
            body: "Choose scheduled email when inbox delivery at a chosen time is the goal. Letter for Later instead makes an encrypted note available through a Share Link at its Unlock Time. It does not send an email, notify the Recipient, or confirm delivery.",
          },
          {
            heading: "Scheduled chat messages",
            body: "Choose a scheduled chat message when the message belongs in an existing conversation and the messaging service's delivery features matter. Letter for Later is a standalone, accountless note that can be shared through a channel of the Sender's choice; it does not connect to a chat account or provide delivery or read receipts.",
          },
          {
            heading: "Digital time capsules and journals",
            body: "Choose a journal or time-capsule service when the priority is collecting memories for yourself or preserving them over time. Letter for Later is focused on sharing a note with someone else for a specific future Unlock Time, with repeat reads after it opens and automatic expiration 30 days later.",
          },
        ],
      },
    ],
  },
  contact: {
    eyebrow: "Get in touch",
    title: "Contact Letter for Later",
    paragraphs: [
      `For questions about the service, accessibility feedback, or to report a problem, email ${SUPPORT_EMAIL}. Please describe the issue and include the page or feature involved so we can understand what happened. Do not send message contents, decryption keys, Share Links, or Management Links in an email; those links can grant access to private message capabilities.`,
      "Letter for Later does not require an account, so there is no account dashboard or password-reset process. If you created a message and still have its Management Link, use that link to edit or delete the message. A lost Management Link cannot be recovered by support because it is a secret capability and the service does not maintain an account identity for the Sender.",
      "When reporting a technical issue, include the browser and device type, the approximate time it happened, and the steps that led to it. Limit your email to details needed to describe the issue. Email is not an encrypted channel for message contents or secrets, so leave those out.",
      "For information about what the application stores and how message expiration works, read the Privacy page. For an overview of the timed-message service and its limits, read About. This is the public contact channel for the project; it is not an emergency service and no response-time guarantee is made.",
    ],
  },
  privacy: {
    eyebrow: "Your information",
    title: "Privacy",
    paragraphs: [
      "Letter for Later is accountless. It does not ask a Sender or Recipient to create a profile, and it has no named Recipient relationship. The browser remembers links and small display details for messages created on that device so the Sender can find them again. This local convenience data does not contain the message body or attachments and may be removed by clearing browser storage; removing it does not delete the server-side message.",
      "Before upload, the Sender's browser encrypts message text and supported attachments. The service stores ciphertext together with the scheduled Unlock Time, expiration time, opaque message identifiers, attachment storage references, and a one-way hash of the Management capability. The decryption key is placed in the URL fragment. Browsers do not include URL fragments in HTTP requests, so the server does not need that key to store ciphertext or enforce the unlock boundary.",
      "A Recipient's browser requests the ciphertext only after the server determines that the message has unlocked and has not expired. The browser then uses the key from the Share Link to decrypt and display the message. Anyone who receives the full Share Link can read the message after unlock; anyone with the Management Link may exercise its management permissions. Keep both links private and do not include them in support requests.",
      "Messages are scheduled to expire 30 days after their Unlock Time. Expired messages are denied by the application and removed through the scheduled cleanup process. A Sender may delete a message through its Management Link before expiration. Deletion or expiration removes the associated encrypted attachment objects as part of cleanup; on the hosted service, physical cleanup may take up to 24 hours after expiry.",
      `For privacy questions, contact ${SUPPORT_EMAIL} without including message text, attachments, decryption keys, or secret links. The application requires the technical metadata described above to provide timed access, and hosting or storage providers may process network and operational data needed to run the service. This page describes the current product behavior; changes to data handling should be reflected here.`,
    ],
  },
} as const;
