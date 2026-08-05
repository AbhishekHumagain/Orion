import { AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function AdminFeaturesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-2">Feature Flags</h1>
        <p className="body-sm text-slate-500 mt-1">
          Toggle platform features on or off per role.
        </p>
      </div>

      <Card variant="bordered">
        <div className="flex flex-col items-center text-center py-12">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
            <AdjustmentsHorizontalIcon className="w-7 h-7 text-slate-400" />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-base font-semibold text-slate-800">Feature flag management</h3>
            <Badge variant="warning" size="sm">Coming soon</Badge>
          </div>
          <p className="text-sm text-slate-500 max-w-md">
            There's no feature-flag endpoint in the API yet. Once the backend exposes
            one, this page will let you enable or disable features for Students,
            Teachers and Admins.
          </p>
        </div>
      </Card>
    </div>
  );
}
