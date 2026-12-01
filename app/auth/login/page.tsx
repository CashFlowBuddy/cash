"use client";
import { useState } from "react";
import Link from "next/link";
import { Github } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await authClient.signIn.email({ email, password, callbackURL: "/browse" });
      if (error) throw error;
      router.replace("/browse");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : ((err as { message?: string })?.message ?? "Sign in failed"),
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGithub() {
    setLoading(true);
    setError(null);
    try {
      await authClient.signIn.social({ provider: "github", callbackURL: "/browse" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : ((err as { message?: string })?.message ?? "GitHub sign in failed"),
      );
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
      <h1 className="mb-1 text-2xl font-semibold">Login or Create Account</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Sign in to buy, sell and chat with other users.
      </p>
      {error && (
        <div className="mb-3 text-sm text-destructive">{error}</div>
      )}
      <form className="space-y-4" onSubmit={handleEmailSignIn}>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        New here? <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/auth/signup">Create an account</Link>
      </p>
      <div className="my-6 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs uppercase tracking-wide text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>
      <Button
        onClick={handleGithub}
        disabled={loading}
        variant="outline"
        className="w-full"
      >
        <Github data-icon="github" className="size-4" />
        {loading ? "Redirecting…" : "Continue with GitHub"}
      </Button>
    </div>
  );
}
