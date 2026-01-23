"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function AuthActions(props: { homeHref?: string; afterSignOutHref?: string }) {
  const router = useRouter();
  const homeHref = props.homeHref ?? "/";
  const afterSignOutHref = props.afterSignOutHref ?? "/login";

  return (
    <div className="mt-6 flex gap-3">
      <button
        className="rounded-md bg-black text-white dark:bg-zinc-50 dark:text-black px-4 py-2"
        onClick={() => router.push(homeHref)}
        type="button"
      >
        Go Home
      </button>
      <button
        className="rounded-md bg-zinc-200 text-black dark:bg-zinc-800 dark:text-zinc-50 px-4 py-2"
        onClick={async () => {
          await authClient.signOut();
          router.replace(afterSignOutHref);
          router.refresh();
        }}
        type="button"
      >
        Sign Out
      </button>
    </div>
  );
}
