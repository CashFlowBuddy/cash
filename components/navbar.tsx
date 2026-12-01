"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  Search,
  Menu,
  Plus,
  Heart,
  MessageCircle,
  Package,
  User,
  LogOut,
  Store,
  ShieldCheck,
  Shield,
  type LucideIcon,
} from "lucide-react";

import { useIsMobile } from "@/hooks/use-mobile";
import { useSignOut } from "@/hooks/use-sign-out";
import { useChatSocketContext } from "@/components/socket-provider";
import { ModeToggle } from "./theme-toggle";

function SearchBar({ onFocus }: { onFocus: (isFocused: boolean) => void }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("search") ?? "");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    router.push(`/browse?${params.toString()}`);
  }

  return (
    <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
      <Input
        placeholder="Search listings..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-9 pr-16 h-9"
        onFocus={() => onFocus(true)}
        onBlur={() => onFocus(false)}
      />
      <Button type="submit" variant="ghost" size="sm" className="absolute right-1 top-1/2 -translate-y-1/2 h-7">
        Search
      </Button>
    </form>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { user, isPending, isAdmin } = useAuth();
  const { totalUnread } = useChatSocketContext();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const isMobile = useIsMobile();

  const isAuth = !!user;

  const navLinks: Array<{ href: string; label: string; icon: LucideIcon; badge?: number }> = [
    { href: "/browse", label: "Browse", icon: Search },
    ...(isAuth
      ? [
        { href: "/profile/new", label: "Sell", icon: Plus },
        { href: "/chat", label: "Chat", icon: MessageCircle, badge: totalUnread },
      ]
      : []),
  ];

  async function handleSignOut() {
    await signOut();
  }

  function onFocus(focused: boolean) {
    setIsSearchFocused(focused);
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-1 font-bold text-lg shrink-0 h-14">
          <Store className="size-5 text-primary" />
          <span className={`text-primary ${isSearchFocused && isMobile ? "hidden" : ""}`}>CashFlowBuddy</span>
        </Link>
        <div className=" md:flex flex-1 justify-center">
          <Suspense>
            <SearchBar onFocus={onFocus} />
          </Suspense>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Button
              key={link.href}
              variant={pathname === link.href ? "secondary" : "ghost"}
              size="sm"
              asChild
            >
              <Link href={link.href} className="relative">
                <link.icon className="size-4" />
                <span className="hidden lg:inline">{link.label}</span>
                {link.badge ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                    {link.badge > 9 ? "9+" : link.badge}
                  </span>
                ) : null}
              </Link>
            </Button>
          ))}
          <ModeToggle />
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {isPending ? null : isAuth ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Avatar className="size-8">
                    <AvatarImage src={user.image ?? undefined} alt={user.name} />
                    <AvatarFallback>
                      {user.name?.charAt(0)?.toUpperCase() ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5 text-sm">
                  <p className="font-medium">{user.name}{isAdmin && <span className="text-xs text-muted-foreground ml-1">| Admin</span>}</p>
                  <p className="text-muted-foreground text-xs truncate">
                    {user.email}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile/my-listings">
                    <Package className="size-4 mr-2" />
                    My Listings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/profile/saved">
                    <Heart className="size-4 mr-2" />
                    Saved
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <User className="size-4 mr-2" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/profile/admin">
                      <ShieldCheck className="size-4 mr-2" />
                      Admin Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  <LogOut className="size-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/auth/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/auth/signup">Sign up</Link>
              </Button>
            </div>
          )}
        </div>

        {isMobile && <div className="flex items-center gap-2 ml-auto">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72" onOpenAutoFocus={(e) => e.preventDefault()}>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <div className="flex flex-col gap-4 mt-15 px-4">

                <nav className="flex flex-col gap-1">
                  <ModeToggle />
                  {navLinks.map((link) => (
                    <Button
                      key={link.href}
                      variant={pathname === link.href ? "secondary" : "ghost"}
                      className="justify-start"
                      asChild
                      onClick={() => setOpen(false)}
                    >
                      <Link href={link.href}>
                        <link.icon className="size-4 mr-2" />
                        {link.label}
                      </Link>
                    </Button>
                  ))}
                </nav>

                {isAuth ? (
                  <>
                    <div className="border-t pt-4">
                      <div className="flex items-center gap-3 mb-3 px-2">
                        <Avatar className="size-9">
                          <AvatarImage src={user.image ?? undefined} />
                          <AvatarFallback>
                            {user.name?.charAt(0)?.toUpperCase() ?? "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="text-sm">
                          <p className="font-medium">{user.name}{isAdmin && <span className="text-xs text-muted-foreground ml-1">| Admin</span>}</p>
                          <p className="text-muted-foreground text-xs truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        className="justify-start w-full"
                        asChild
                        onClick={() => setOpen(false)}
                      >
                        <Link href="/profile/my-listings">
                          <Package className="size-4 mr-2" />
                          My Listings
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        className="justify-start w-full"
                        asChild
                        onClick={() => setOpen(false)}
                      >
                        <Link href="/profile/saved">
                          <Heart className="size-4 mr-2" />
                          Saved
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        className="justify-start w-full"
                        asChild
                        onClick={() => setOpen(false)}
                      >
                        <Link href="/profile">
                          <User className="size-4 mr-2" />
                          Profile
                        </Link>
                      </Button>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          className="justify-start w-full"
                          asChild
                          onClick={() => setOpen(false)}
                        >
                          <Link href="/profile/admin">
                            <Shield className="size-4 mr-2" />
                            Admin
                          </Link>
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        className="justify-start w-full text-destructive"
                        onClick={() => {
                          setOpen(false);
                          handleSignOut();
                        }}
                      >
                        <LogOut className="size-4 mr-2" />
                        Sign Out
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-2 border-t pt-4">
                    <Button asChild onClick={() => setOpen(false)}>
                      <Link href="/auth/login">Log in</Link>
                    </Button>
                    <Button variant="outline" asChild onClick={() => setOpen(false)}>
                      <Link href="/auth/signup">Sign up</Link>
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>}
      </div>
    </header>
  );
}
