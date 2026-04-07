import { useAuthStore } from "@/store";
import { ROLES } from "@/lib/constants";
import { StudentDashboard } from "../components/StudentDashboard";
import { TeacherDashboard } from "../components/TeacherDashboard";
import { AdminDashboard }   from "../components/AdminDashboard";

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  if (user?.role === ROLES.SUPER_ADMIN) return <AdminDashboard />;
  if (user?.role === ROLES.TEACHER) return <TeacherDashboard />;
  return <StudentDashboard />;
}
