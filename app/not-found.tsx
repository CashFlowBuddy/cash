import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center space-y-4">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
        <PackageSearch className="size-6 text-primary" />
      </div>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="pt-2">
        <Button asChild>
          <Link href="/browse">Back to listings</Link>
        </Button>
      </div>
    </div>
  );
}
