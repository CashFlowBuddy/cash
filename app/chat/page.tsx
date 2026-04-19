"use client";

import Link from "next/link";
import { Loader2, MessageCircle } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ChatsPage() {
  const { user, isPending } = useAuth();

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 flex justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <MessageCircle className="size-10 text-muted-foreground mx-auto" />
        <h1 className="text-2xl font-semibold">Please sign in to view chats</h1>
        <p className="text-muted-foreground">Your chat rooms are available only after login.</p>
        <Button asChild>
          <Link href="/auth/login">Go to login</Link>
        </Button>
      </div>
    );
  }

  return (
    <Card className="hidden md:flex flex-col justify-center">
      <CardHeader>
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