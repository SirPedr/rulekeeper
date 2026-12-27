import { cx } from "@/shared/lib";
import type { Citation } from "../model/citations.ts";

/** Every section and page a ruling cites. One that no search returned is marked, once the ruling is complete. */
export function PageList({ citations, working }: { citations: readonly Citation[]; working: boolean }) {
  if (citations.length === 0) return null;
  return (
    <ul className="ruling__pages" aria-label="Where to check">
      {citations.map(({ section, page, found }) => (
        <li key={`${section} ${page}`} className={cx("ruling__page", !found && !working && "ruling__page--unfound")}>
          {section}
          {page && <strong className="ruling__page-number">p. {page}</strong>}
          {!found && !working && <span className="ruling__page-note">not in the search results</span>}
        </li>
      ))}
    </ul>
  );
}
