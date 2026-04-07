import { useAuthStore } from "@/store";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="heading-2">Profile</h1>

      <Card>
        <div className="flex items-center gap-4">
          {user && (
            <Avatar
              name={`${user.firstName} ${user.lastName}`}
              src={user.avatarUrl}
              size="xl"
            />
          )}
          <div>
            <h2 className="heading-4">{user?.firstName} {user?.lastName}</h2>
            <p className="body-sm">{user?.email}</p>
            <Badge variant="primary" className="mt-1">{user?.role}</Badge>
          </div>
        </div>
      </Card>

      <Card variant="bordered">
        <Card.Title>Account Settings</Card.Title>
        <p className="body-sm text-slate-400 mt-2">Profile editing coming soon.</p>
      </Card>
    </div>
  );
}
