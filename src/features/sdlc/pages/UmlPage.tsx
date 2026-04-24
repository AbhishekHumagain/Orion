import { UmlEditor } from "../components/UmlEditor";

export function UmlPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">UML Diagram</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Write PlantUML code and see your diagram rendered live. Save diagrams to your account.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
          <span className="w-2 h-2 rounded-full bg-green-400" />
          Powered by PlantUML
        </div>
      </div>

      <UmlEditor />
    </div>
  );
}
