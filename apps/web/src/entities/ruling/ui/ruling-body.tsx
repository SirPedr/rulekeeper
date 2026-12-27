import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CITE_HREF, parseReference } from "../model/citations.ts";

// Headings the agent writes sit below the page's h2, so they start at h3.
const components: Components = {
  a({ href, children }) {
    if (href !== CITE_HREF) return <a href={href}>{children}</a>;
    const { section, page } = parseReference(String(children));
    return (
      <span className="ruling__cite" title={section}>
        {page ? `p. ${page}` : section}
      </span>
    );
  },
  table: ({ children }) => (
    <div className="ruling__table">
      <table>{children}</table>
    </div>
  ),
  h1: ({ children }) => <h3 className="ruling__heading ruling__heading--balanced">{children}</h3>,
  h2: ({ children }) => <h3 className="ruling__heading ruling__heading--balanced">{children}</h3>,
  h3: ({ children }) => <h3 className="ruling__heading">{children}</h3>,
  h4: ({ children }) => <h4 className="ruling__heading">{children}</h4>,
};

/** The agent's Markdown. The only place where elements are styled by tag, because the agent writes them. */
export function RulingBody({ markdown }: { markdown: string }) {
  return (
    <div className="ruling__body">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </Markdown>
    </div>
  );
}
