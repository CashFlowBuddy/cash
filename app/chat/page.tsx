"use client";

import { Loader2, MessageCircle } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ChatsPage() {
  const { user, isPending } = useAuth();

  if (isPending || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 flex justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card className="hidden md:flex flex-col justify-center">
      <CardHeader>
        <MessageCircle className="size-10 text-muted-foreground" />
        <CardTitle className="text-2xl">Open a conversation</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          Select a chat from the list on the left to open it here.
        </p>
      </CardContent>
    </Card>
  );
}