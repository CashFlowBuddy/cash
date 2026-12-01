"use client";

import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/components/auth-provider";
import { authClient } from "@/lib/auth-client";

const PROTECTED_ROUTE_PREFIXES = ["/chat", "/profile"];

function getDefaultRedirectPath(pathname: string | null) {
  if (pathname && PROTECTED_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return "/auth/login";
  }

  return "/browse";
}

type SignOutOptions = {
  redirectTo?: string;
};

export function useSignOut() {
  const pathname = usePathname();
  const router = useRouter();
  const { refetch } = useAuth();

  return async function signOut(options?: SignOutOptions) {
    const redirectTo = options?.redirectTo ?? getDefaultRedirectPath(pathname);

    await authClient.signOut();
    refetch();
    router.replace(redirectTo);
    router.refresh();
  };
}