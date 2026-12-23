"use client";

import { useState } from "react";
import Link from "next/link";
import * as Popover from "@radix-ui/react-popover";
import { formatShortTime } from "@/lib/format-time";
import { savedMessageStatus } from "@/lib/saved-messages";
import { useSavedMessages } from "@/lib/use-saved-messages";

const STATUS_LABEL = { waiting: "Waiting", open: "Opened", expired: "Expired" } as const;

function LinkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
    </svg>
  );
}

/**
 * Header dropdown listing the link pairs (Share Link + Management Link) that
 * were saved on this device automatically when each message was created.
 */
export function LinksMenu() {
  const { entries } = useSavedMessages();
  const [open, setOpen] = useState(false);
  const [now] = useState(() => new Date());
  const count = entries.length;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="links-trigger"
          aria-label={count > 0 ? `Your links, ${count} saved` : "Your links"}
        >
          <LinkIcon />
          {count > 0 && <span className="links-badge" aria-hidden="true">{count}</span>}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="links-popover"
          align="end"
          sideOffset={8}
          collisionPadding={12}
        >
          <div className="links-popover-header">
            <strong>Your links</strong>
            <span>Saved on this device automatically</span>
          </div>
          {count === 0 ? (
            <p className="links-empty">
              The Share Link and Management Link for each message you create
              will appear here.
            </p>
          ) : (
            <ul className="links-list">
              {entries.map((entry) => {
                const status = savedMessageStatus(entry, now);
                return (
                  <li key={entry.id}>
                    <Link
                      className="links-item"
                      href={`/links/${entry.id}`}
                      onClick={() => setOpen(false)}
                    >
                      <span className={`status-chip status-${status}`}>{STATUS_LABEL[status]}</span>
                      <span className="links-item-text">
                        <strong>
                          {status === "waiting" ? "Opens" : "Opened"} {formatShortTime(entry.unlockAt)}
                        </strong>
                        <span>Share + management links</span>
                      </span>
                      <span className="links-item-chevron" aria-hidden="true">›</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="links-footnote">
            Only this browser keeps them. Anyone using this browser profile can
            open them, and clearing browser data erases them.
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
