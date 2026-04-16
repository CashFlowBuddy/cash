"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/components/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  User,
  Package,
  Heart,
  MessageCircle,
  LogOut,
  Plus,
  Loader2,
  ShieldCheck,
} from "lucide-react";

export function ProfileSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isPending, isAdmin } = useAuth();
  const isMobile = useIsMobile();
  const initial = user?.name?.charAt(0)?.toUpperCase() ?? "";

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
  }

  const sidebarLinks = [
    { href: "/profile", label: "Profile", icon: User },
    { href: "/profile/my-listings", label: "My Listings", icon: Package },
    { href: "/profile/new", label: "New Listing", icon: Plus },
    { href: "/profile/saved", label: "Saved", icon: Heart },
    ...(isAdmin && !isMobile ? [
      { href: "/profile/admin", label: "Admin Dashboard", icon: ShieldCheck }
    ] : []),
    { href: "/chat", label: "Messages", icon: MessageCircle },
  ];

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="border-b bg-muted/20">
        <nav className="grid grid-cols-5 gap-1 p-3">
          {sidebarLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Button
                key={link.href}
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "flex-col gap-1 h-auto py-2 text-xs",
                  isActive && "font-semibold"
                )}
                asChild
              >
                <Link href={link.href}>
                  <link.icon className="size-5" />
                  {link.label}
                </Link>
              </Button>
            );
          })}
        </nav>
      </div>
    );
  }

  return (
    <aside className="flex flex-col w-72">
      <div className="flex flex-col items-center gap-4 px-6 py-8">
        <Avatar className="size-50">
          <AvatarImage src={user?.image ?? undefined} alt={user?.name ?? "User"} />
          <AvatarFallback className="text-4xl">
            {initial}
          </AvatarFallback>
        </Avatar>
        <div className="text-center">
          <p className="font-semibold text-lg">{user?.name ?? "User"}</p>
          {isAdmin && <p className="text-xs text-muted-foreground">Admin</p>}
          <p className="text-sm text-muted-foreground truncate max-w-56">
            {user?.email}
          </p>
        </div>
      </div>

      <nav className="flex flex-col gap-1 p-4 flex-1">
        {sidebarLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Button
              key={link.href}
              variant={isActive ? "secondary" : "ghost"}
              className={cn("justify-start gap-3 h-10", isActive && "font-semibold")}
              asChild
            >
              <Link href={link.href}>
                <link.icon className="size-4" />
                {link.label}
              </Link>
            </Button>
          );
        })}
      </nav>

      <div className="p-4">
        <Button
          variant="ghost"
          className="justify-start gap-3 h-10 w-full text-destructive hover:text-destructive"
          onClick={handleSignOut}
        >
          <LogOut className="size-4" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
