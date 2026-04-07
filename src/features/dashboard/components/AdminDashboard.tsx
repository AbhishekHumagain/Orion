import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/api";
import { QK } from "@/lib/constants";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";

export function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: QK.admin.stats,
    queryFn:  () => adminApi.getStats(),
  });

  const stats = data?.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-2">Admin Dashboard</h1>
        <p className="body-sm mt-1">Platform overview and controls.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" className="text-primary-500" /></div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard label="Total Users"       value={stats?.totalUsers ?? 0} />
          <StatCard label="Students"          value={stats?.totalStudents ?? 0} />
          <StatCard label="Teachers"          value={stats?.totalTeachers ?? 0} />
          <StatCard label="Classes"           value={stats?.totalClasses ?? 0} />
          <StatCard label="Content Items"     value={stats?.totalContent ?? 0} />
          <StatCard label="Active Today"      value={stats?.activeUsersToday ?? 0} />
        </div>
      )}

      <Card variant="bordered">
        <Card.Header><Card.Title>Recent Activity</Card.Title></Card.Header>
        <p className="body-sm text-slate-400">Activity log will appear here.</p>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card variant="bordered">
      <p className="caption">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value.toLocaleString()}</p>
    </Card>
  );
}
