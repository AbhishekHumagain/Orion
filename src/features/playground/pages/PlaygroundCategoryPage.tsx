import { useLocation } from "react-router-dom";
import { PlaygroundLayout } from "../components/PlaygroundLayout";
import { categoryByPath } from "../categories";

/**
 * One page component for every Programming Concepts subject — the subject is
 * decided by the route, so adding one only means adding it to the catalogue.
 */
export function PlaygroundCategoryPage() {
  const { pathname } = useLocation();
  const definition = categoryByPath(pathname);

  if (!definition) {
    return <p className="py-24 text-center text-sm text-slate-400">Unknown topic.</p>;
  }

  return (
    <PlaygroundLayout
      key={definition.category}
      category={definition.category}
      title={definition.title}
      description={definition.description}
    />
  );
}
