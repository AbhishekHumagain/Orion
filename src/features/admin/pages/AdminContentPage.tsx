import { RectangleStackIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function AdminContentPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-2">Content Moderation</h1>
        <p className="body-sm text-slate-500 mt-1">
          Review and manage content created by teachers and students.
        </p>
      </div>

      <Card variant="bordered">
        <div className="flex flex-col items-center text-center py-12">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
            <RectangleStackIcon className="w-7 h-7 text-slate-400" />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-base font-semibold text-slate-800">Cross-feature moderation</h3>
            <Badge variant="warning" size="sm">Coming soon</Badge>
          </div>
          <p className="text-sm text-slate-500 max-w-md">
            Admin endpoints to unpublish or delete a teacher's or student's Playground,
            UML, SRS and WBS content aren't available in the API yet. Aggregate counts
            are already visible on the{" "}
            <span className="font-medium text-slate-700">Admin Dashboard</span>.
          </p>
        </div>
      </Card>
    </div>
  );
}
