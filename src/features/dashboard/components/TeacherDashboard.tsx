import { useAuthStore } from "@/store";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/lib/constants";

export function TeacherDashboard() {
  const user     = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-2">Hello, {user?.firstName}</h1>
        <p className="body-sm mt-1">Manage your classes and monitor student progress.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Active Classes"    value="3" />
        <StatCard label="Total Students"    value="47" />
        <StatCard label="Content Published" value="14" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <Card.Header>
            <Card.Title>My Classes</Card.Title>
            <Button size="sm" onClick={() => navigate(ROUTES.CLASSES)}>
              View all
            </Button>
          </Card.Header>
          <p className="body-sm text-slate-400">Classes will appear here.</p>
        </Card>

        <Card>
          <Card.Header>
            <Card.Title>Content Library</Card.Title>
            <Button size="sm" variant="outline" onClick={() => navigate(ROUTES.CONTENT)}>
              Manage
            </Button>
          </Card.Header>
          <p className="body-sm text-slate-400">Your published lessons and quizzes.</p>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card variant="bordered">
      <p className="caption">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </Card>
  );
}
