import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { umlApi } from "@/api";
import { Spinner } from "@/components/ui/Spinner";

/** Orion's olive palette, injected so every lesson diagram looks the same without teachers styling each one. */
const THEME = `skinparam shadowing false
skinparam roundCorner 8
skinparam classAttributeIconSize 0
skinparam defaultFontName Helvetica
hide empty members
skinparam class {
  BackgroundColor #FFFFFF
  BorderColor #555733
  HeaderBackgroundColor #E8EAD4
  ArrowColor #555733
}
skinparam object {
  BackgroundColor #F5F6ED
  BorderColor #7D7F63
  ArrowColor #555733
}
skinparam note {
  BackgroundColor #FFF8E6
  BorderColor #F0D99A
}
skinparam package {
  BorderColor #A5A793
}
skinparam sequence {
  ArrowColor #555733
  LifeLineBorderColor #7D7F63
  ParticipantBackgroundColor #E8EAD4
  ParticipantBorderColor #555733
  ActorBorderColor #555733
}`;

export function withTheme(source: string): string {
  const trimmed = source.trim();
  const body = trimmed.startsWith("@startuml") ? trimmed : `@startuml\n${trimmed}\n@enduml`;
  return body.replace(/^@startuml[^\n]*\n/, (start) => `${start}${THEME}\n`);
}

/**
 * Renders PlantUML through the backend (POST /api/uml/render) and shows it as an <img>,
 * so markup inside the SVG never runs in the page.
 */
export function PlantUmlImage({ source, alt }: { source: string; alt: string }) {
  const { data: svg, isLoading, isError } = useQuery({
    queryKey:  ["playground", "plantuml", source],
    queryFn:   () => umlApi.renderLive(withTheme(source)),
    staleTime: Infinity,
    enabled:   !!source.trim(),
    retry:     1,
  });

  const url = useMemo(
    () => (svg ? URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })) : null),
    [svg],
  );
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-40 text-slate-400">
        <Spinner size="md" className="text-primary-500" />
      </div>
    );
  }
  if (isError || !url) {
    return <p className="py-8 text-center text-sm text-red-500">Couldn't render this diagram. Check the PlantUML source.</p>;
  }
  return <img src={url} alt={alt} className="mx-auto max-w-full h-auto" />;
}
