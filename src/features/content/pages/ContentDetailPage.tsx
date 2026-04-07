import { useParams } from "react-router-dom";
import { Card } from "@/components/ui/Card";

export function ContentDetailPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-6">
      <h1 className="heading-2">Content</h1>
      <Card variant="bordered">
        <p className="body-sm text-slate-400">Content ID: {id}</p>
      </Card>
    </div>
  );
}
