import type { Listing, Picture, ChatRoom, PublicSeller, User, Message, Category, SubcategoryRef, ListingSort, PaginatedListings, AdminStats, Report, Offer, AdminAction } from "./types";

const BASE = "/api";

/**
 * URL-encode a path segment. Route params are user-controlled URLs, so they
 * must never be interpolated raw into fetch paths (a crafted id could
 * otherwise rewrite the request target).
 */
const seg = (v: string) => encodeURIComponent(v);

async function request<T>(
  path: string,
  options?: RequestInit & { cookie?: string }
): Promise<T> {
  const { cookie, ...fetchOptions } = options ?? {};
  const isFormData = typeof FormData !== "undefined" && fetchOptions.body instanceof FormData;
  const headers: HeadersInit = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(cookie ? { cookie } : {}),
    ...(fetchOptions.headers as Record<string, string> ?? {}),
  };

  const res = await fetch(`${BASE}${path}`, {
    ...fetchOptions,
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }

  if (res.status === 204) return undefined as T;

  return res.json();
}

export function getListings(params?: {
  category?: string;
  subcategory?: string;
  search?: string;
  sort?: ListingSort;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  pageSize?: number;
  cookie?: string;
}): Promise<PaginatedListings> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.subcategory) qs.set("subcategory", params.subcategory);
  if (params?.search) qs.set("search", params.search);
  if (params?.sort) qs.set("sort", params.sort);
  if (params?.minPrice !== undefined) qs.set("minPrice", String(params.minPrice));
  if (params?.maxPrice !== undefined) qs.set("maxPrice", String(params.maxPrice));
  if (params?.page !== undefined) qs.set("page", String(params.page));
  if (params?.pageSize !== undefined) qs.set("pageSize", String(params.pageSize));
  const query = qs.toString() ? `?${qs}` : "";
  return request<PaginatedListings>(`/listings${query}`, { cookie: params?.cookie });
}

export function getSimilarListings(idOrUrl: string) {
  return request<Listing[]>(`/listings/${encodeURIComponent(idOrUrl)}/similar`);
}

export function renewListing(listingId: string) {
  return request<Listing>(`/listings/${seg(listingId)}/renew`, { method: "POST" });
}

export function getCategories(cookie?: string) {
  return request<Category[]>("/categories", { cookie });
}

export function getAdminCategories(cookie?: string) {
  return request<Category[]>("/categories/admin", { cookie });
}

export function createCategory(data: { label: string; slug?: string; order?: number }) {
  return request<Category>("/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCategory(id: string, data: { label?: string; order?: number; active?: boolean }) {
  return request<Category>(`/categories/${seg(id)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function reorderCategory(id: string, data: { order?: number; swapId?: string }) {
  return request<{ ok: boolean }>(`/categories/${seg(id)}/reorder`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteCategory(id: string) {
  return request<{ ok: boolean }>(`/categories/${seg(id)}`, { method: "DELETE" });
}

export function createSubcategory(categoryId: string, data: { label: string; slug?: string; order?: number }) {
  return request<SubcategoryRef>(`/categories/${seg(categoryId)}/subcategories`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateSubcategory(id: string, data: { label?: string; order?: number; active?: boolean }) {
  return request<SubcategoryRef>(`/subcategories/${seg(id)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteSubcategory(id: string) {
  return request<{ ok: boolean }>(`/subcategories/${seg(id)}`, { method: "DELETE" });
}

export function getListing(id: string, cookie?: string) {
  return request<Listing>(`/listings/${seg(id)}`, { cookie });
}

export function saveListing(listingId: string, cookie?: string) {
  return request(`/listings/${seg(listingId)}/save`, {
    method: "POST",
    cookie,
  });
}

export function unsaveListing(listingId: string, cookie?: string) {
  return request(`/listings/${seg(listingId)}/save`, {
    method: "DELETE",
    cookie,
  });
}

export function getSavedListings(cookie?: string) {
  return request<Listing[]>("/listings/saved", { cookie });
}

export function updateListing(listingId: string, data: Record<string, unknown>, cookie?: string) {
  return request<Listing>(`/listings/${seg(listingId)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
    cookie,
  });
}

export function getMyListings(cookie?: string) {
  return request<Listing[]>('/listings/my', { cookie });
}

export function getMe(cookie?: string) {
  return request<User>("/users/me", { cookie });
}

export function getUserById(id: string, cookie?: string) {
  return request<PublicSeller>(`/users/${seg(id)}`, { cookie });
}

export function getUsers(cookie?: string) {
  return request<User[]>("/users", { cookie });
}

export function updateUserRoleByAdmin(userId: string, role: "USER" | "ADMIN", cookie?: string) {
  return request<User>(`/users/admin/${seg(userId)}`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
    cookie,
  });
}

export function deleteUserByAdmin(userId: string, cookie?: string) {
  return request<User>(`/users/admin/${seg(userId)}`, {
    method: "DELETE",
    cookie,
  });
}

export function getAdminListings(params?: { status?: string; cookie?: string }) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  const query = qs.toString() ? `?${qs.toString()}` : "";
  return request<Listing[]>(`/listings/admin${query}`, { cookie: params?.cookie });
}

export function updateListingStatusByAdmin(listingId: string, status: string, statusReason?: string, cookie?: string) {
  return request<Listing>(`/listings/${seg(listingId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...(statusReason ? { statusReason } : {}) }),
    cookie,
  });
}

export function bulkUpdateListingStatus(ids: string[], status: string) {
  return request<{ updated: number }>("/listings/admin/bulk", {
    method: "PATCH",
    body: JSON.stringify({ ids, status }),
  });
}

export function getAdminStats(cookie?: string) {
  return request<AdminStats>("/users/admin/stats", { cookie });
}

// ─── Bans ─────────────────────────────────────────────────────

export function banUser(userId: string, reason: string) {
  return request<{ ok: boolean; listingsArchived: number }>(`/users/admin/${seg(userId)}/ban`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function unbanUser(userId: string) {
  return request<{ ok: boolean }>(`/users/admin/${seg(userId)}/unban`, { method: "POST" });
}

// ─── Reports ──────────────────────────────────────────────────

export function createReport(data: {
  targetType: "LISTING" | "USER" | "CHAT";
  targetId: string;
  reasonCategory:
    | "SCAM"
    | "PROHIBITED_ITEM"
    | "WRONG_CATEGORY"
    | "SPAM"
    | "HARASSMENT"
    | "OFF_PLATFORM_PAYMENT"
    | "OTHER";
  reason?: string;
}) {
  return request<Report>("/reports", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getAdminChatTranscript(roomId: string) {
  return request<{
    id: string;
    users: Array<Pick<User, "id" | "name" | "image">>;
    forListing?: {
      id: string;
      title: string;
      url: string;
      price: number;
      pictures?: Array<{ url: string }>;
    } | null;
    messages: Array<{
      byUserId: string;
      byUser?: { name: string } | null;
      content: string;
      createdAt: string;
    }>;
  }>(`/reports/admin/chat/${encodeURIComponent(roomId)}/messages`);
}

export function getAdminReports(status?: string, cookie?: string) {
  const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  return request<Report[]>(`/reports/admin${qs}`, { cookie });
}

export function resolveReport(id: string, status: "DISMISSED" | "ACTIONED", actionNote?: string) {
  return request<Report>(`/reports/admin/${seg(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...(actionNote ? { actionNote } : {}) }),
  });
}

// ─── Offers ───────────────────────────────────────────────────

export function getOffers(chatRoomId: string) {
  return request<Offer[]>(`/offers?chatRoomId=${encodeURIComponent(chatRoomId)}`);
}

export function makeOffer(chatRoomId: string, amount: number) {
  return request<Offer>("/offers", {
    method: "POST",
    body: JSON.stringify({ chatRoomId, amount }),
  });
}

export function respondToOffer(offerId: string, action: "accept" | "decline") {
  return request<Offer>(`/offers/${seg(offerId)}/${action}`, { method: "POST" });
}

export function counterOffer(offerId: string, amount: number) {
  return request<Offer>(`/offers/${seg(offerId)}/counter`, {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
}

export function withdrawOffer(offerId: string) {
  return request<Offer>(`/offers/${seg(offerId)}/withdraw`, { method: "POST" });
}

// ─── Audit log ────────────────────────────────────────────────

export function getAuditLog(limit = 100, cookie?: string) {
  return request<AdminAction[]>(`/admin/audit?limit=${limit}`, { cookie });
}

export function deleteListingByAdmin(listingId: string, cookie?: string) {
  return request<Listing>(`/listings/${seg(listingId)}`, {
    method: "DELETE",
    cookie,
  });
}

export function updateUser(id: string, data: { name?: string }) {
  return request<User>(`/users/${seg(id)}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function deleteListing(listingId: string, cookie?: string) {
  return request<Listing>(`/listings/${seg(listingId)}`, {
    method: 'DELETE',
    cookie,
  });
}

export function uploadAvatar(id: string, file: File) {
  const form = new FormData();
  form.append("file", file);

  return request<User>(`/users/${seg(id)}/avatar`, {
    method: "POST",
    body: form,
    headers: {},          // let browser set multipart boundary
  });
}

export function createListing(data: {
  title: string;
  description: string;
  categoryId: string;
  subcategoryId?: string;
  price: number;
  draft?: boolean;
}) {
  return request<Listing>("/listings", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function reorderPictures(listingId: string, orderedIds: string[]) {
  return request<Picture[]>("/pictures/reorder", {
    method: "PATCH",
    body: JSON.stringify({ listingId, orderedIds }),
  });
}

export function getUserOnline(userId: string) {
  return request<{ online: boolean }>(`/users/${seg(userId)}/online`);
}

export function getUserResponseTime(userId: string) {
  return request<{ label: string | null }>(`/users/${seg(userId)}/response-time`);
}

export function uploadListingImage(listingId: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("listingId", listingId);

  return request<Picture>("/pictures", {
    method: "POST",
    body: form,
    headers: {},
  });
}

export function deletePicture(pictureId: string) {
  return request<Picture>(`/pictures/${seg(pictureId)}`, { method: "DELETE" });
}

export function createChatRoom(listingId: string, cookie?: string) {
  return request<{ room: ChatRoom; existed: boolean }>("/chat-rooms", {
    method: "POST",
    body: JSON.stringify({ listingId }),
    cookie,
  });
}

export function getChatRooms(cookie?: string) {
  return request<ChatRoom[]>("/chat-rooms", { cookie });
}

export function getMessageHistory(
  chatRoomId: string,
  opts?: { before?: string; limit?: number },
  cookie?: string,
) {
  const qs = new URLSearchParams();
  if (opts?.before) qs.set("before", opts.before);
  if (opts?.limit) qs.set("limit", String(opts.limit));
  const query = qs.toString() ? `?${qs}` : "";
  return request<{
    messages: Message[];
    hasMore: boolean;
    oldestCursor: string | null;
  }>(`/chat-rooms/${seg(chatRoomId)}/messages${query}`, {
    cookie,
  });
}
