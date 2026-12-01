"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import { createReport } from "@/lib/api";

const REASON_CATEGORIES = [
  { value: "SCAM", label: "Scam or fraud" },
  { value: "PROHIBITED_ITEM", label: "Prohibited item" },
  { value: "WRONG_CATEGORY", label: "Wrong category" },
  { value: "SPAM", label: "Spam" },
  { value: "HARASSMENT", label: "Harassment" },
  { value: "OFF_PLATFORM_PAYMENT", label: "Off-platform payment" },
  { value: "OTHER", label: "Other" },
] as const;

export type ReportCategory = (typeof REASON_CATEGORIES)[number]["value"];

interface ReportButtonProps {
  targetType: "LISTING" | "USER" | "CHAT";
  targetId: string;
  label?: string;
  title?: string;
  className?: string;
  /** Renders a full-width sidebar button instead of an icon button */
  variant?: "icon" | "block";
}

export function ReportButton({
  targetType,
  targetId,
  label = "Report",
  title = "Report",
  className,
  variant = "block",
}: ReportButtonProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleClick() {
    if (!session?.user) {
      router.push("/auth/login");
      return;
    }
    setCategory(null);
    setReason("");
    setOpen(true);
  }

  async function handleSubmit() {
    if (!category) return;
    setSubmitting(true);
    try {
      await createReport({
        targetType,
        targetId,
        reasonCategory: category,
        reason: reason.trim() || undefined,
      });
      toast.success(
        "Thanks - our team will review this report and take action if needed.",
      );
      setOpen(false);
      setReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={variant === "icon" ? "ghost" : "outline"}
        size={variant === "icon" ? "icon" : "lg"}
        className={className}
        onClick={handleClick}
        aria-label={label}
      >
        <Flag className="size-4" />
        {variant === "block" ? label : null}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Pick what&apos;s wrong. Reports are anonymous to the reported user.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {REASON_CATEGORIES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setCategory(option.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === option.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "bg-card text-muted-foreground hover:border-primary/40"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Add details (optional)…"
            rows={3}
            maxLength={500}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !category}
            >
              {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Submit report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
