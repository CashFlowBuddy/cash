"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  deleteListingByAdmin,
  deleteUserByAdmin,
  getAdminListings,
  getUsers,
  updateListingStatusByAdmin,
  updateUserRoleByAdmin,
} from "@/lib/api";
import type { Listing, User, UserRole } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";

const LISTING_STATUSES = ["AVAILABLE", "PENDING", "FROZEN", "SOLD", "ARCHIVED"];
const LISTING_FILTER_STATUSES = ["ALL", ...LISTING_STATUSES];

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();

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

  useEffect(() => {
    loadUsers();
  }, []);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Management</h1>
      </div>

      <Tabs defaultValue="users" className="w-full">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="listings">Listings</TabsTrigger>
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
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isCurrentUser}
                            onClick={() => setConfirmUserDeleteId(item.id)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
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
                      <td className="m-3 line-clamp-2">{item.title}</td>
                      <td className="p-3">{item.user?.name ?? "Unknown"}</td>
                      <td className="p-3">{item.category}</td>
                      <td className="p-3">{item.discountedPrice ?? item.price} Ft</td>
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
                          <Button size="sm" variant="destructive" onClick={() => setConfirmListingDeleteId(item.id)}>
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
      </Tabs>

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
