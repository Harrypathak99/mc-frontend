"use client";

import { Inbox } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function ActivityPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Activity"
        description="A running feed of what's happened in your workspace."
      />
      <EmptyState
        icon={<Inbox className="size-5" />}
        title="No activity yet"
        description="Events like sign-ins, members joining, and project changes will show up here once your app starts doing things."
        action={
          <Button variant="outline" asChild>
            <a href="/dashboard">Back to overview</a>
          </Button>
        }
      />
    </div>
  );
}
