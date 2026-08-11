"use client";

import * as React from "react";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/common/page-header";
import { ProfileForm } from "@/components/settings/profile-form";
import { SecurityForm } from "@/components/settings/security-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        description="Manage your profile, security, and preferences."
      />

      <Tabs defaultValue="profile" className="w-full">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <Card className="mt-6 border-transparent bg-transparent shadow-none">
          <CardContent className="p-0">
            <TabsContent value="profile" className="rounded-2xl border bg-card p-5 sm:p-6">
              <ProfileForm />
            </TabsContent>
            <TabsContent value="security" className="rounded-2xl border bg-card p-5 sm:p-6">
              <SecurityForm />
            </TabsContent>
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
