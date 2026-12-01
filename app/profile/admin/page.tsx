"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Archive,
  Ban,
  CheckCircle2,
  Flag,
  History,
  Loader2,
  MessageSquare,
  Package,
  Trash2,
  Undo2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { StatusBadge } from "@/components/status-badge";
import { CategoriesAdmin } from "@/components/admin/categories-admin";
import { AdminTranscriptDialog } from "@/components/admin/admin-transcript-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  banUser,
  bulkUpdateListingStatus,
  deleteListingByAdmin,
  deleteUserByAdmin,
  getAdminListings,
  getAdminReports,
  getAdminStats,
  getAuditLog,
  getUsers,
  resolveReport,
  unbanUser,
  updateListing,
  updateListingStatusByAdmin,
  updateUserRoleByAdmin,
} from "@/lib/api";
import type {
  AdminAction,
  AdminStats,
  Listing,
  Report,
  User,
  UserRole,
} from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

const LISTING_STATUSES = ["AVAILABLE", "PENDING", "FROZEN", "SOLD", "ARCHIVED", "DRAFT"];
const LISTING_FILTER_STATUSES = ["ALL", ...LISTING_STATUSES];

const REPORT_CATEGORIES = [
  "SCAM",
  "PROHIBITED_ITEM",
  "WRONG_CATEGORY",
  "SPAM",
  "HARASSMENT",
  "OFF_PLATFORM_PAYMENT",
  "OTHER",
] as const;

const REPORT_CATEGORY_LABELS: Record<string, string> = {
  SCAM: "Scam or fraud",
  PROHIBITED_ITEM: "Prohibited item",
  WRONG_CATEGORY: "Wrong category",
  SPAM: "Spam",
  HARASSMENT: "Harassment",
  OFF_PLATFORM_PAYMENT: "Off-platform payment",
  OTHER: "Other",
};

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [roleDraft, setRoleDraft] = useState<Record<string, UserRole>>({});
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [confirmUserDeleteId, setConfirmUserDeleteId] = useState<string | null>(null);

  const [listings, setListings] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [selectedListingStatus, setSelectedListingStatus] = useState<string>("ALL");
  const [pendingReviewCount, setPendingReviewCount] = useState(0);
  const [statusDraft, setStatusDraft] = useState<Record<string, string>>({});
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [deletingListingId, setDeletingListingId] = useState<string | null>(null);
  const [confirmListingDeleteId, setConfirmListingDeleteId] = useState<string | null>(null);

  // bulk moderation
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  // rejection reason dialog
  const [rejectTarget, setRejectTarget] = useState<Listing | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  // bans
  const [banTarget, setBanTarget] = useState<User | null>(null);
  const [banReason, setBanReason] = useState("");
  const [banning, setBanning] = useState(false);
  const [banningUserId, setBanningUserId] = useState<string | null>(null);

  // reports
  const [reports, setReports] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportStatusFilter, setReportStatusFilter] = useState("ALL");
  const [reportCategoryFilter, setReportCategoryFilter] = useState("ALL");
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(null);
  const [transcriptRoomId, setTranscriptRoomId] = useState<string | null>(null);
  const [archivingReportId, setArchivingReportId] = useState<string | null>(null);
  const [banFromReport, setBanFromReport] = useState<Report | null>(null);

  // audit log
  const [auditEntries, setAuditEntries] = useState<AdminAction[]>([]);
  const [auditLoading, setAuditLoading] = useState(true);

  useEffect(() => {
    loadUsers();
    getAdminStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  useEffect(() => {
    loadReports();
  }, [reportStatusFilter, reportCategoryFilter]);

  useEffect(() => {
    getAuditLog(100)
      .then(setAuditEntries)
      .catch(() => setAuditEntries([]))
      .finally(() => setAuditLoading(false));
  }, []);

  async function loadReports() {
    setReportsLoading(true);
    try {
      const all = await getAdminReports(reportStatusFilter);
      setReports(
        reportCategoryFilter === "ALL"
          ? all
          : all.filter((report) => report.reasonCategory === reportCategoryFilter),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load reports");
    } finally {
      setReportsLoading(false);
    }
  }

  useEffect(() => {
    loadListings();
    loadPendingReviewCount();
  }, [selectedListingStatus]);

  async function loadUsers() {
    setUsersLoading(true);
    try {
      const data = await getUsers();
      setUsers(data);

      const nextRoleDraft: Record<string, UserRole> = {};
      for (const item of data) {
        nextRoleDraft[item.id] = item.role;
      }
      setRoleDraft(nextRoleDraft);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  }

  async function loadListings() {
    setListingsLoading(true);
    setSelectedIds(new Set());
    try {
      const data = await getAdminListings(
        selectedListingStatus === "ALL" ? undefined : { status: selectedListingStatus }
      );
      setListings(data);

      const nextStatusDraft: Record<string, string> = {};
      for (const item of data) {
        nextStatusDraft[item.id] = item.status;
      }
      setStatusDraft(nextStatusDraft);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load listings");
    } finally {
      setListingsLoading(false);
    }
  }

  async function loadPendingReviewCount() {
    try {
      const pendingListings = await getAdminListings({ status: "PENDING" });
      setPendingReviewCount(pendingListings.length);
    } catch {
      setPendingReviewCount(0);
    }
  }

  async function handleRoleUpdate(targetUser: User) {
    const nextRole = roleDraft[targetUser.id];
    if (!nextRole || nextRole === targetUser.role) {
      return;
    }

    setUpdatingRoleId(targetUser.id);
    try {
      const updated = await updateUserRoleByAdmin(targetUser.id, nextRole);
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? { ...item, role: updated.role } : item)));
      toast.success("User role updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
      setRoleDraft((prev) => ({ ...prev, [targetUser.id]: targetUser.role }));
    } finally {
      setUpdatingRoleId(null);
    }
  }

  async function handleUserDelete(userId: string) {
    setDeletingUserId(userId);
    try {
      await deleteUserByAdmin(userId);
      setUsers((prev) => prev.filter((item) => item.id !== userId));
      toast.success("User deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setDeletingUserId(null);
      setConfirmUserDeleteId(null);
    }
  }

  async function handleListingStatusUpdate(targetListing: Listing) {
    const nextStatus = statusDraft[targetListing.id];
    if (!nextStatus || nextStatus === targetListing.status) {
      return;
    }

    setUpdatingStatusId(targetListing.id);
    try {
      await updateListingStatusByAdmin(targetListing.id, nextStatus);
      await Promise.all([loadListings(), loadPendingReviewCount()]);
      toast.success("Listing status updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update listing status");
      setStatusDraft((prev) => ({ ...prev, [targetListing.id]: targetListing.status }));
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleListingDelete(listingId: string) {
    setDeletingListingId(listingId);
    try {
      await deleteListingByAdmin(listingId);
      await Promise.all([loadListings(), loadPendingReviewCount()]);
      toast.success("Listing deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete listing");
    } finally {
      setDeletingListingId(null);
      setConfirmListingDeleteId(null);
    }
  }

  async function handleBulkStatus(status: string) {
    if (selectedIds.size === 0 || bulkBusy) return;
    setBulkBusy(true);
    try {
      const result = await bulkUpdateListingStatus([...selectedIds], status);
      toast.success(`${result.updated} listing(s) set to ${STATUS_LABELS[status] ?? status}`);
      setSelectedIds(new Set());
      await Promise.all([loadListings(), loadPendingReviewCount()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Bulk update failed");
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleRejectWithReason() {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await updateListingStatusByAdmin(rejectTarget.id, "ARCHIVED", rejectReason.trim() || undefined);
      await Promise.all([loadListings(), loadPendingReviewCount()]);
      toast.success("Listing archived - the seller will be notified");
      setRejectTarget(null);
      setRejectReason("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to archive listing");
    } finally {
      setRejecting(false);
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const allVisibleSelected =
    listings.length > 0 && listings.every((item) => selectedIds.has(item.id));

  async function handleBan() {
    if (!banTarget || !banReason.trim()) return;
    setBanning(true);
    try {
      const result = await banUser(banTarget.id, banReason.trim());
      toast.success(
        result.listingsArchived > 0
          ? `User banned and ${result.listingsArchived} listing(s) archived`
          : "User banned",
      );
      setBanTarget(null);
      setBanReason("");
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to ban user");
    } finally {
      setBanning(false);
    }
  }

  async function handleUnban(userId: string) {
    setBanningUserId(userId);
    try {
      await unbanUser(userId);
      toast.success("User unbanned");
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to unban user");
    } finally {
      setBanningUserId(null);
    }
  }

  async function handleResolveReport(report: Report, status: "DISMISSED" | "ACTIONED") {
    setResolvingReportId(report.id);
    try {
      await resolveReport(report.id, status);
      toast.success(status === "ACTIONED" ? "Report marked as actioned" : "Report dismissed");
      await loadReports();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resolve report");
    } finally {
      setResolvingReportId(null);
    }
  }

  /** Archive the reported listing straight from the queue, then resolve the report. */
  async function handleArchiveReported(report: Report) {
    setArchivingReportId(report.id);
    try {
      await updateListing(report.targetId, { status: "ARCHIVED", statusReason: "Archived after a user report" });
      await resolveReport(report.id, "ACTIONED", "Listing archived");
      toast.success("Listing archived and report resolved");
      await Promise.all([loadReports(), loadListings(), loadPendingReviewCount()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to archive the reported listing");
    } finally {
      setArchivingReportId(null);
    }
  }

  /** Ban the reported user straight from the queue, then resolve the report. */
  async function handleBanReported(report: Report, reason: string) {
    if (!banTarget) return;
    setBanning(true);
    try {
      const result = await banUser(banTarget.id, reason);
      await resolveReport(report.id, "ACTIONED", `User banned: ${reason}`);
      toast.success(
        result.listingsArchived > 0
          ? `User banned and ${result.listingsArchived} listing(s) archived`
          : "User banned",
      );
      setBanTarget(null);
      setBanReason("");
      await Promise.all([loadReports(), loadUsers()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to ban user");
    } finally {
      setBanning(false);
    }
  }

  function targetHref(report: Report): string | null {
    switch (report.targetType) {
      case "LISTING":
        return null; // listings need a slug; resolved via admin listings tab
      case "USER":
        return `/users/${report.targetId}`;
      case "CHAT":
        return `/chat/${report.targetId}`;
      default:
        return null;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Management</h1>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { icon: Users, label: "Users", value: stats.users },
            { icon: Package, label: "Listings", value: stats.listingsTotal },
            { icon: CheckCircle2, label: "Available", value: stats.available },
            { icon: Archive, label: "Pending review", value: stats.pending },
            { icon: CheckCircle2, label: "Sold", value: stats.sold },
            { icon: Package, label: "New this week", value: stats.newThisWeek },
            { icon: MessageSquare, label: "Chat rooms", value: stats.chatRooms },
            { icon: MessageSquare, label: "Messages this week", value: stats.messagesThisWeek },
          ].map((card) => (
            <div key={card.label} className="rounded-lg border p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <card.icon className="size-4" />
                <p className="text-xs font-medium">{card.label}</p>
              </div>
              <p className="mt-1.5 text-2xl font-bold">{card.value}</p>
            </div>
          ))}
        </div>
      )}

      <Tabs defaultValue="users" className="w-full">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="listings">Listings</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          {usersLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <div className="rounded-lg border p-6 text-center text-muted-foreground">No users found.</div>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full min-w-180 text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left">
                    <th className="p-3 font-medium">Name</th>
                    <th className="p-3 font-medium">Email</th>
                    <th className="p-3 font-medium">Role</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Change Role</th>
                    <th className="p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const isCurrentUser = currentUser?.id === item.id;
                    return (
                      <tr key={item.id} className="border-b last:border-b-0">
                        <td className="p-3">{item.name}</td>
                        <td className="p-3">{item.email}</td>
                        <td className="p-3">
                          <Badge variant={item.role === "ADMIN" ? "default" : "secondary"}>{item.role}</Badge>
                        </td>
                        <td className="p-3">
                          {item.banned ? (
                            <Badge variant="destructive" className="gap-1">
                              <Ban className="size-3" />
                              Banned
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground">Active</Badge>
                          )}
                          {item.banned && item.banReason && (
                            <p className="mt-1 max-w-40 truncate text-[10px] text-muted-foreground" title={item.banReason}>
                              {item.banReason}
                            </p>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <select
                              className="h-9 rounded-md border bg-background px-2"
                              value={roleDraft[item.id] ?? item.role}
                              disabled={isCurrentUser}
                              onChange={(event) => {
                                const value = event.target.value as UserRole;
                                setRoleDraft((prev) => ({ ...prev, [item.id]: value }));
                              }}
                            >
                              <option value="USER">USER</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                            <Button
                              size="sm"
                              disabled={isCurrentUser || updatingRoleId === item.id || (roleDraft[item.id] ?? item.role) === item.role}
                              onClick={() => handleRoleUpdate(item)}
                            >
                              {updatingRoleId === item.id ? <Loader2 className="size-4 animate-spin" /> : "Update"}
                            </Button>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            {item.banned ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={banningUserId === item.id}
                                onClick={() => handleUnban(item.id)}
                              >
                                {banningUserId === item.id ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Undo2 className="size-4" />
                                )}
                                Unban
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={isCurrentUser}
                                onClick={() => {
                                  setBanTarget(item);
                                  setBanReason("");
                                }}
                              >
                                <Ban className="size-4" />
                                Ban
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isCurrentUser}
                              onClick={() => setConfirmUserDeleteId(item.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="listings" className="mt-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Pending review</span>
              <Badge variant={pendingReviewCount > 0 ? "default" : "secondary"}>{pendingReviewCount}</Badge>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Status</span>
              <select
                className="h-9 rounded-md border bg-background px-2 text-sm"
                value={selectedListingStatus}
                onChange={(event) => setSelectedListingStatus(event.target.value)}
              >
                {LISTING_FILTER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status === "ALL" ? "All statuses" : STATUS_LABELS[status] ?? status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedIds.size > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-3">
              <span className="text-sm font-medium">{selectedIds.size} selected</span>
              <Button
                size="sm"
                disabled={bulkBusy}
                onClick={() => handleBulkStatus("AVAILABLE")}
              >
                {bulkBusy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                Approve selected
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={bulkBusy}
                onClick={() => handleBulkStatus("ARCHIVED")}
              >
                <Archive className="size-4" />
                Archive selected
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
                Clear
              </Button>
            </div>
          )}

          {listingsLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-lg border p-6 text-center text-muted-foreground">No listings found.</div>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full min-w-210 text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left">
                    <th className="p-3 font-medium">
                      <Checkbox
                        checked={allVisibleSelected}
                        onCheckedChange={(checked) =>
                          setSelectedIds(checked ? new Set(listings.map((item) => item.id)) : new Set())
                        }
                        aria-label="Select all listings"
                      />
                    </th>
                    <th className="p-3 font-medium">Title</th>
                    <th className="p-3 font-medium">Owner</th>
                    <th className="p-3 font-medium">Category</th>
                    <th className="p-3 font-medium">Price</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">Change Status</th>
                    <th className="p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((item) => (
                    <tr key={item.id} className="border-b last:border-b-0">
                      <td className="p-3">
                        <Checkbox
                          checked={selectedIds.has(item.id)}
                          onCheckedChange={() => toggleSelected(item.id)}
                          aria-label={`Select ${item.title}`}
                        />
                      </td>
                      <td className="m-3 line-clamp-2">{item.title}</td>
                      <td className="p-3">{item.user?.name ?? "Unknown"}</td>
                      <td className="p-3">{item.category?.label ?? "-"}</td>
                      <td className="p-3">{item.price} Ft</td>
                      <td className="p-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <select
                            className="h-9 rounded-md border bg-background px-2"
                            value={statusDraft[item.id] ?? item.status}
                            onChange={(event) => {
                              const value = event.target.value;
                              setStatusDraft((prev) => ({ ...prev, [item.id]: value }));
                            }}
                          >
                            {LISTING_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {STATUS_LABELS[status] ?? status}
                              </option>
                            ))}
                          </select>
                          <Button
                            size="sm"
                            disabled={updatingStatusId === item.id || (statusDraft[item.id] ?? item.status) === item.status}
                            onClick={() => handleListingStatusUpdate(item)}
                          >
                            {updatingStatusId === item.id ? <Loader2 className="size-4 animate-spin" /> : "Update"}
                          </Button>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/${item.url}`}>View</Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setRejectTarget(item);
                              setRejectReason("");
                            }}
                          >
                            <Archive className="size-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmListingDeleteId(item.id)}>
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <CategoriesAdmin />
        </TabsContent>

        <TabsContent value="reports" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Status</span>
            <select
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={reportStatusFilter}
              onChange={(event) => setReportStatusFilter(event.target.value)}
            >
              {["ALL", "OPEN", "DISMISSED", "ACTIONED"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            <span className="text-sm text-muted-foreground">Category</span>
            <select
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={reportCategoryFilter}
              onChange={(event) => setReportCategoryFilter(event.target.value)}
            >
              <option value="ALL">All categories</option>
              {REPORT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {REPORT_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </div>

          {reportsLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : reports.length === 0 ? (
            <div className="rounded-lg border p-6 text-center text-muted-foreground">
              No reports found.
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => {
                const target = report.target as Record<string, unknown> | null;
                const href = targetHref(report);
                const priorReports = (report.targetReports?.total ?? 1) - 1;
                const reporterFiled = report.reporterReports?.total ?? 1;
                let contextStrip: React.ReactNode = null;

                if (report.targetType === "LISTING" && target) {
                  const cover = (target.pictures as Array<{ url: string }> | undefined)?.[0]?.url;
                  const seller = target.user as { id: string; name?: string } | undefined;
                  contextStrip = (
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-2.5">
                      <div className="size-10 shrink-0 overflow-hidden rounded-md border bg-muted">
                        {cover ? (
                          <img src={cover} alt="" className="size-full object-cover" />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {(target.title as string) ?? "Listing"}
                        </p>
                        {seller?.id ? (
                          <Link
                            href={`/users/${seller.id}`}
                            className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                          >
                            by {seller.name ?? "unknown"}
                          </Link>
                        ) : (
                          <p className="text-xs text-muted-foreground">by unknown</p>
                        )}
                        {" · "}
                        {STATUS_LABELS[(target.status as string)] ?? (target.status as string)}
                      </div>
                      <p className="shrink-0 text-sm font-bold text-primary">
                        {formatPrice(target.price as number)}
                      </p>
                    </div>
                  );
                } else if (report.targetType === "USER" && target) {
                  contextStrip = (
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-2.5">
                      <Avatar className="size-9 shrink-0">
                        <AvatarImage src={(target.image as string) ?? undefined} alt="" />
                        <AvatarFallback>{((target.name as string) ?? "U").charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/users/${target.id}`}
                          className="truncate text-sm font-medium underline-offset-2 hover:underline"
                        >
                          {(target.name as string) ?? "User"}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          joined{" "}
                          {new Date(target.createdAt as string).toLocaleDateString("hu-HU")} ·{" "}
                          {(target._count as { listings?: number })?.listings ?? 0} listings
                        </p>
                      </div>
                      {target.banned ? (
                        <Badge variant="destructive" className="gap-1 shrink-0">
                          <Ban className="size-3" />
                          Banned
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="shrink-0 text-muted-foreground">Active</Badge>
                      )}
                    </div>
                  );
                } else if (report.targetType === "CHAT" && target) {
                  const participants = (target.users as Array<{ id: string; name: string }> | undefined) ?? [];
                  const forListing = target.forListing as { title?: string } | undefined;
                  contextStrip = (
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-2.5">
                      <div className="flex -space-x-2 shrink-0">
                        {participants.slice(0, 2).map((user) => (
                          <Avatar key={user.id} className="size-8 border-2 border-card">
                            <AvatarFallback>{user.name?.charAt(0) ?? "U"}</AvatarFallback>
                          </Avatar>
                        ))}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {participants.map((user) => user.name).join(" & ")}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {forListing?.title ?? "Chat"} ·{" "}
                          {(target._count as { messages?: number })?.messages ?? 0} messages
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="shrink-0"
                        onClick={() => setTranscriptRoomId(report.targetId)}
                      >
                        View transcript
                      </Button>
                    </div>
                  );
                }

                return (
                  <div key={report.id} className="rounded-lg border p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{report.targetType}</Badge>
                      <Badge
                        variant={
                          report.status === "OPEN"
                            ? "default"
                            : report.status === "ACTIONED"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {report.status}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {REPORT_CATEGORY_LABELS[report.reasonCategory] ?? report.reasonCategory}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        by{" "}
                        {report.reportedBy?.id ? (
                          <Link
                            href={`/users/${report.reportedBy.id}`}
                            className="underline-offset-2 hover:text-foreground hover:underline"
                          >
                            {report.reportedBy.name}
                          </Link>
                        ) : (
                          "unknown"
                        )}{" "}
                        ·{" "}
                        {new Date(report.createdAt).toLocaleString("hu-HU")}
                      </span>
                      <div className="ml-auto flex items-center gap-2">
                        {report.status === "OPEN" && (
                          <>
                            {report.targetType === "LISTING" && (
                              <Button
                                size="sm"
                                disabled={archivingReportId === report.id}
                                onClick={() => handleArchiveReported(report)}
                              >
                                {archivingReportId === report.id ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Archive className="size-4" />
                                )}
                                Archive listing
                              </Button>
                            )}
                            {report.targetType === "USER" && (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={banning}
                                onClick={() => {
                                  setBanTarget(target as unknown as User);
                                  setBanFromReport(report);
                                  setBanReason("");
                                }}
                              >
                                <Ban className="size-4" />
                                Ban user
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={resolvingReportId === report.id}
                              onClick={() => handleResolveReport(report, "DISMISSED")}
                            >
                              Dismiss
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    {report.reason && <p className="text-sm">{report.reason}</p>}
                    {contextStrip}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>
                        {priorReports > 0
                          ? `${priorReports} prior report${priorReports === 1 ? "" : "s"} on this ${report.targetType.toLowerCase()}`
                          : "First report on this target"}
                        {" · "}
                        reporter has filed {reporterFiled} report{reporterFiled === 1 ? "" : "s"}
                      </span>
                      {href && (
                        <Link href={href} className="text-primary underline-offset-2 hover:underline">
                          Open target
                        </Link>
                      )}
                      {report.actionNote && <span>Note: {report.actionNote}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          {auditLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : auditEntries.length === 0 ? (
            <div className="rounded-lg border p-6 text-center text-muted-foreground">
              No admin actions recorded yet.
            </div>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <table className="w-full min-w-200 text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left">
                    <th className="p-3 font-medium">When</th>
                    <th className="p-3 font-medium">Admin</th>
                    <th className="p-3 font-medium">Action</th>
                    <th className="p-3 font-medium">Target</th>
                    <th className="p-3 font-medium">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {auditEntries.map((entry) => (
                    <tr key={entry.id} className="border-b last:border-b-0">
                      <td className="p-3 whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleString("hu-HU")}
                      </td>
                      <td className="p-3">{entry.admin?.name ?? entry.adminId}</td>
                      <td className="p-3 font-medium">{entry.action}</td>
                      <td className="p-3 max-w-48 truncate" title={entry.targetId}>
                        {entry.targetType}: {entry.targetId}
                      </td>
                      <td className="p-3 max-w-64 truncate text-muted-foreground" title={entry.detail ?? ""}>
                        {entry.detail ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={!!banTarget}
        onOpenChange={(open) => {
          if (!open) {
            setBanTarget(null);
            setBanFromReport(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ban {banTarget?.name}?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            The user is signed out everywhere and cannot sign in again. All of
            their non-archived listings will be archived automatically with a
            note.
          </p>
          <Textarea
            value={banReason}
            onChange={(event) => setBanReason(event.target.value)}
            placeholder="Reason (required, e.g. Repeated scam reports)"
            rows={3}
            maxLength={500}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={banning || !banReason.trim()}
              onClick={() =>
                banFromReport
                  ? handleBanReported(banFromReport, banReason.trim())
                  : handleBan()
              }
            >
              {banning && <Loader2 className="mr-2 size-4 animate-spin" />}
              Ban user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminTranscriptDialog
        roomId={transcriptRoomId}
        onOpenChange={(open) => !open && setTranscriptRoomId(null)}
      />

      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive this listing?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            The seller will be notified with your reason. Optionally add a short
            explanation.
          </p>
          <Textarea
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            placeholder="e.g. Item description does not match the photos"
            rows={3}
            maxLength={500}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={rejecting}
              onClick={handleRejectWithReason}
            >
              {rejecting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Archive & notify
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmUserDeleteId} onOpenChange={(open) => !open && setConfirmUserDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete user?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmUserDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deletingUserId === confirmUserDeleteId}
              onClick={() => confirmUserDeleteId && handleUserDelete(confirmUserDeleteId)}
            >
              {deletingUserId === confirmUserDeleteId ? <Loader2 className="size-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmListingDeleteId} onOpenChange={(open) => !open && setConfirmListingDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmListingDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deletingListingId === confirmListingDeleteId}
              onClick={() => confirmListingDeleteId && handleListingDelete(confirmListingDeleteId)}
            >
              {deletingListingId === confirmListingDeleteId ? <Loader2 className="size-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
