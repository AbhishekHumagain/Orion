import { Link, Outlet } from "react-router-dom";
import { NoSymbolIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { ROUTES } from "@/lib/constants";
import { useFeatures } from "@/hooks/useFeatures";
import type { PlatformFeature } from "@/types";

/**
 * Shows the routes beneath it only while the feature is switched on for the signed-in
 * user. Someone who follows an old link or bookmark gets an explanation rather than a
 * page full of failed requests.
 */
export function FeatureGuard({ feature }: { feature: PlatformFeature }) {
  const { isEnabled } = useFeatures();

  if (isEnabled(feature)) return <Outlet />;

  return (
    <Card variant="bordered">
      <div className="flex flex-col items-center text-center py-12">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
          <NoSymbolIcon className="w-7 h-7 text-slate-400" />
        </div>
        <h1 className="text-base font-semibold text-slate-800 mb-2">This feature is turned off</h1>
        <p className="text-sm text-slate-500 max-w-md">
          An administrator has switched it off for your account. Your work has not been
          deleted and will be here if it is switched back on.
        </p>
        <Link
          to={ROUTES.DASHBOARD}
          className="mt-5 text-sm font-semibold text-primary-600 hover:text-primary-700"
        >
          Back to the dashboard
        </Link>
      </div>
    </Card>
  );
}
