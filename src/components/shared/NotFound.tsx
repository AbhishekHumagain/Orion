import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";

export function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface-muted px-4">
      <p className="text-8xl font-bold text-primary-200 select-none">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-500 text-sm text-center max-w-xs">
        The page you are looking for does not exist or has been moved.
      </p>
      <Button className="mt-6" onClick={() => navigate(ROUTES.DASHBOARD)}>
        Back to Dashboard
      </Button>
    </div>
  );
}
