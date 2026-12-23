import Link from "next/link";
import { trustPages } from "@/lib/site-content";
import { SUPPORT_EMAIL } from "@/lib/site-config";
import { SiteHeader } from "./SiteHeader";

type TrustPageName = keyof typeof trustPages;

export function InfoPage({ page }: { page: TrustPageName }) {
  const content = trustPages[page];

  return (
    <main className="page-shell">
      <SiteHeader />
      <section className="compose-card">
        <div className="card-heading">
          <span className="step-badge" aria-hidden="true">◷</span>
          <div>
            <p className="eyebrow">{content.eyebrow}</p>
            <h1 className="info-page-title">{content.title}</h1>
          </div>
        </div>
        {content.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {"sections" in content &&
          content.sections.map((section) => (
            <section className="info-section" key={section.id} aria-labelledby={section.id}>
              <h2 id={section.id}>{section.heading}</h2>
              {section.items.map((item) => (
                <div className="info-section-item" key={item.heading}>
                  <h3>{item.heading}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </section>
          ))}
        {page === "contact" && (
          <p>
            Email: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </p>
        )}
      </section>
      <footer className="site-footer">
        <span>Letter for Later</span>
        <span>
          <Link href="/">Home</Link> · <Link href="/about">About</Link> ·{" "}
          <Link href="/contact">Contact</Link> · <Link href="/privacy">Privacy</Link>
        </span>
      </footer>
    </main>
  );
}
