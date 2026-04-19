import type { Listing, Picture, ChatRoom, PublicSeller, User, Message } from "./types";

const BASE = "/api";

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
  search?: string;
  cookie?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.search) qs.set("search", params.search);
  const query = qs.toString() ? `?${qs}` : "";
  return request<Listing[]>(`/listings${query}`, { cookie: params?.cookie });
}

export function getListing(id: string, cookie?: string) {
  return request<Listing>(`/listings/${id}`, { cookie });
}

export function saveListing(listingId: string, cookie?: string) {
  return request(`/listings/${listingId}/save`, {
    method: "POST",
    cookie,
  });
}

export function unsaveListing(listingId: string, cookie?: string) {
  return request(`/listings/${listingId}/save`, {
    method: "DELETE",
    cookie,
  });
}

export function getSavedListings(cookie?: string) {
  return request<Listing[]>("/listings/saved", { cookie });
}

export function updateListing(listingId: string, data: Record<string, unknown>, cookie?: string) {
  return request<Listing>(`/listings/${listingId}`, {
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
  return request<PublicSeller>(`/users/${id}`, { cookie });
}

export function getUsers(cookie?: string) {
  return request<User[]>("/users", { cookie });
}

export function updateUserRoleByAdmin(userId: string, role: "USER" | "ADMIN", cookie?: string) {
  return request<User>(`/users/admin/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
    cookie,
  });
}

export function deleteUserByAdmin(userId: string, cookie?: string) {
  return request<User>(`/users/admin/${userId}`, {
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

export function updateListingStatusByAdmin(listingId: string, status: string, cookie?: string) {
  return request<Listing>(`/listings/${listingId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
    cookie,
  });
}

export function deleteListingByAdmin(listingId: string, cookie?: string) {
  return request<Listing>(`/listings/${listingId}`, {
    method: "DELETE",
    cookie,
  });
}

export function updateUser(id: string, data: { name?: string }) {
  return request<User>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function deleteListing(listingId: string, cookie?: string) {
  return request<Listing>(`/listings/${listingId}`, {
    method: 'DELETE',
    cookie,
  });
}

export function uploadAvatar(id: string, file: File) {
  const form = new FormData();
  form.append("file", file);

  return request<User>(`/users/${id}/avatar`, {
    method: "POST",
    body: form,
    headers: {},          // let browser set multipart boundary
  });
}

export function createListing(data: {
  title: string;
  description: string;
  category: string;
  price: number;
}) {
  return request<Listing>("/listings", {
    method: "POST",
    body: JSON.stringify(data),
  });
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
  return request<Picture>(`/pictures/${pictureId}`, { method: "DELETE" });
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

export function getMessageHistory(chatRoomId: string, cookie?: string) {
  return request<Message[]>(`/chat-rooms/${chatRoomId}/messages`, { cookie });
}
