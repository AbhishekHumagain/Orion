import { WbsPlanner } from "../components/WbsPlanner";

export function WbsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">WBS Planner</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Build Work Breakdown Structure diagrams.
          </p>
        </div>
      </div>
      <WbsPlanner />
    </div>
  );
}
