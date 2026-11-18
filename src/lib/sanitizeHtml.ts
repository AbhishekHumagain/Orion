/**
 * Reduces rich-text HTML to the formatting the document editor produces, and nothing else.
 *
 * Document content is stored as HTML and can be written by anyone through the API, not
 * only through the editor, so it is not safe to insert into a page as it stands. This is
 * an allowlist: any element or attribute not named here is dropped, so new ways of
 * smuggling script in (event handlers, javascript: links, SVG, iframes) fail by default
 * rather than needing to be thought of.
 *
 * The HTML is parsed into a detached document first. Nothing in a detached document
 * runs or loads, so the unsanitized markup never touches the live page.
 */

const ALLOWED_TAGS = new Set([
  "P", "BR", "HR", "DIV", "SPAN",
  "STRONG", "B", "EM", "I", "U", "S", "STRIKE", "MARK", "SUB", "SUP", "CODE", "PRE",
  "H1", "H2", "H3", "H4", "H5", "H6",
  "UL", "OL", "LI", "BLOCKQUOTE",
  "A",
  "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TH", "TD", "COLGROUP", "COL",
]);

/** Elements whose text is not content either, so the whole subtree goes. */
const DROP_WITH_CONTENT = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "NOSCRIPT", "SVG", "MATH"]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  A:  new Set(["href"]),
  TD: new Set(["colspan", "rowspan"]),
  TH: new Set(["colspan", "rowspan"]),
};

/** Text alignment and colours only; no url(), no expressions, no positioning. */
const SAFE_STYLE = /^(\s*(text-align|color|background-color)\s*:\s*[#\w\s(),.%-]+;?)+\s*$/i;

function clean(node: Element): void {
  for (const child of Array.from(node.children)) {
    const tag = child.tagName.toUpperCase();

    if (DROP_WITH_CONTENT.has(tag)) {
      child.remove();
      continue;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      // Keep the text, lose the element: unwrap it in place, then clean what it held.
      clean(child);
      child.replaceWith(...Array.from(child.childNodes));
      continue;
    }

    for (const attr of Array.from(child.attributes)) {
      const name = attr.name.toLowerCase();

      if (name === "style" && SAFE_STYLE.test(attr.value) && !/url\s*\(|expression/i.test(attr.value)) continue;
      if (ALLOWED_ATTRS[tag]?.has(name)) {
        if (name === "href" && !/^(https?:|mailto:)/i.test(attr.value.trim())) child.removeAttribute(attr.name);
        continue;
      }

      child.removeAttribute(attr.name);
    }

    clean(child);
  }
}

/** A detached fragment holding the sanitized content, ready to append to the page. */
export function sanitizeHtml(html: string): DocumentFragment {
  const parsed = new DOMParser().parseFromString(`<body>${html ?? ""}</body>`, "text/html");
  clean(parsed.body);

  const fragment = document.createDocumentFragment();
  fragment.append(...Array.from(parsed.body.childNodes).map((n) => document.importNode(n, true)));
  return fragment;
}
