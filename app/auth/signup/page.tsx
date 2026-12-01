"use client";
import { useState } from "react";
import Link from "next/link";
import { Github } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await authClient.signUp.email({ name, email, password, callbackURL: "/browse" });
      if (error) throw error;
      router.push("/browse");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : ((err as { message?: string })?.message ?? "Registration failed"),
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
        err instanceof Error ? err.message : ((err as { message?: string })?.message ?? "GitHub signup failed"),
      );
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
      <h1 className="mb-1 text-2xl font-semibold">Create your account</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Join the marketplace and list your first item in minutes.
      </p>
      {error && (
        <div className="mb-3 text-sm text-destructive">{error}</div>
      )}
      <form className="space-y-4" onSubmit={handleRegister}>
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            autoComplete="name"
            required
          />
        </div>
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
            autoComplete="new-password"
            required
          />
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Creating…" : "Create account"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        Already have an account? <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/auth/login">Sign in</Link>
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
