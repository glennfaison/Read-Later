import type { ReactNode } from "react";
import { CARD_THEMES, resolveCardTheme, type CardTheme } from "@/lib/themes";

type Props = {
  theme?: CardTheme;
  /** Must already be sanitized with sanitizeMessageHtml. */
  html: string;
  sender?: string;
  children?: ReactNode;
};

/** The revealed note, shared by the Recipient page and the Sender's preview. */
export function MessageCard({ theme, html, sender, children }: Props) {
  const id = resolveCardTheme(theme);
  const { ornament } = CARD_THEMES.find((item) => item.id === id)!;
  const isChristmas = id === "christmas";

  return (
    <article className="revealed-state" data-card-theme={id}>
      {isChristmas ? (
        <div className="christmas-envelope">
          <div className="christmas-envelope-ribbon" />
          <div className="christmas-ornaments" aria-hidden="true">
            <span className="christmas-bauble red christmas-bauble--tl" />
            <span className="christmas-bauble green christmas-bauble--tr" />
            <span className="christmas-bauble red christmas-bauble--bl" />
            <span className="christmas-bauble green christmas-bauble--br" />
            <span className="christmas-bauble gold christmas-bauble--c" />
            <span className="christmas-holly christmas-holly--tl" />
            <span className="christmas-holly christmas-holly--tr" />
            <span className="christmas-holly christmas-holly--bl" />
            <span className="christmas-holly christmas-holly--br" />
          </div>
          <div className="christmas-envelope-body">
            <p className="eyebrow">Right on time</p>
            <h1>A note for you</h1>
            <div className="message-content" dangerouslySetInnerHTML={{ __html: html }} />
            {sender && (
              <p className="revealed-signature">
                <span className="visually-hidden">Signed: </span>
                <span aria-hidden="true">— </span>
                {sender}
              </p>
            )}
            {children}
            <p className="revealed-footer">A little moment, made just for you ♡</p>
          </div>
        </div>
      ) : (
        <>
          <div className="revealed-flower" aria-hidden="true">{ornament}</div>
          <p className="eyebrow">Right on time</p>
          <h1>A note for you</h1>
          <div className="message-content" dangerouslySetInnerHTML={{ __html: html }} />
          {sender && (
            <p className="revealed-signature">
              <span className="visually-hidden">Signed: </span>
              <span aria-hidden="true">— </span>
              {sender}
            </p>
          )}
          {children}
          <p className="revealed-footer">A little moment, made just for you ♡</p>
        </>
      )}
    </article>
  );
}
