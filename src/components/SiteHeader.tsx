import Link from "next/link";
import { LinksMenu } from "./LinksMenu";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Letter for Later home">
        <span className="brand-mark" aria-hidden="true">◷</span>
        <span>Letter for Later</span>
      </Link>
      <div className="header-actions">
        <span className="header-note">A little note from the future</span>
        <LinksMenu />
      </div>
    </header>
  );
}
