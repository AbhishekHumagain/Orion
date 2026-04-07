import { useAuthStore } from "@/store";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Badge } from "@/components/ui/Badge";

export function StudentDashboard() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-2">Welcome back, {user?.firstName} 👋</h1>
        <p className="body-sm mt-1">Pick up where you left off.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Overall Progress" value="42%" />
        <StatCard label="Lessons Completed" value="7 / 16" />
        <StatCard label="Quizzes Passed" value="3 / 5" />
      </div>

      {/* Continue learning */}
      <Card>
        <Card.Header>
          <Card.Title>Continue Learning</Card.Title>
          <Badge variant="primary">Week 3</Badge>
        </Card.Header>
        <ProgressBar value={42} showLabel label="Chapter Progress" color="primary" size="md" />
        <p className="body-sm mt-3">Next: <strong>OOP — Inheritance &amp; Polymorphism</strong></p>
      </Card>

      {/* Placeholder for recent activity */}
      <Card variant="bordered">
        <Card.Header>
          <Card.Title>Recent Activity</Card.Title>
        </Card.Header>
        <p className="body-sm text-slate-400">Activity will appear here once you start learning.</p>
      </Card>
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
