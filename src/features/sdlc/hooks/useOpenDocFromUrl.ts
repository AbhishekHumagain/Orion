import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Opens the document named by `?doc=<id>` — how search results and the Content
 * Library link to one document inside an SDLC tool. The parameter is removed
 * once used, so picking another document from the list isn't undone by it.
 */
export function useOpenDocFromUrl(open: (id: string) => void) {
  const [params, setParams] = useSearchParams();
  const docId = params.get("doc");

  useEffect(() => {
    if (!docId) return;
    open(docId);
    const next = new URLSearchParams(params);
    next.delete("doc");
    setParams(next, { replace: true });
    // `open` is the editor's own select handler and changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);
}
