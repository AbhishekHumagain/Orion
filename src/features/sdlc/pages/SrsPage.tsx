import { SrsEditor } from "../components/SrsEditor";

export function SrsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">SRS Builder</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Write Software Requirements Specification documents with rich text editing, templates, and Pdf export.
          </p>
        </div>
      </div>

      <SrsEditor />
    </div>
  );
}
