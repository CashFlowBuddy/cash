export type UserRole = "USER" | "ADMIN";

export interface CategoryRef {
  id: string;
  slug: string;
  label: string;
}

export interface SubcategoryRef extends CategoryRef {
  active?: boolean;
  categoryId?: string;
}

export interface Category extends CategoryRef {
  order: number;
  active?: boolean;
  listingCount?: number;
  subcategories: SubcategoryRef[];
}

export const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Available",
  PENDING: "Pending Review",
  FROZEN: "Frozen",
  SOLD: "Sold",
  ARCHIVED: "Archived",
  DRAFT: "Draft",
};

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: UserRole;
  banned?: boolean;
  banReason?: string | null;
  createdAt: string;
  updatedAt: string;
  listings?: Listing[];
  savedListings?: Listing[];
}

export interface PublicSeller {
  id: string;
  name: string;
  image?: string | null;
  role?: UserRole;
  createdAt: string;
  listings?: Listing[];
}

export interface Listing {
  id: string;
  title: string;
  url: string;
  description: string;
  status: string;
  category: CategoryRef;
  subcategory?: CategoryRef | null;
  statusReason?: string | null;
  viewCount?: number;
  watchersCount?: number;
  /** The buyer's own accepted offer price (only present for that buyer). */
  acceptedOfferPrice?: number | null;
  /** Single source of truth for the asking price. */
  price: number;
  /** The price before the most recent drop - powers the "was" strikethrough. */
  previousPrice?: number | null;
  priceChangedAt?: string | null;
  /** @deprecated old dual-price model; always null now. */
  discountedPrice?: number | null;
  isSaved?: boolean;
  userId: string;
  user?: User;
  pictures?: Picture[];
  chatRooms?: ChatRoom[];
  savedBy?: User[];
  createdAt: string;
  updatedAt: string;
}

export type ListingSort = "newest" | "price_asc" | "price_desc";

export interface PaginatedListings {
  items: Listing[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export interface AdminStats {
  users: number;
  listingsTotal: number;
  pending: number;
  available: number;
  sold: number;
  newThisWeek: number;
  chatRooms: number;
  messagesThisWeek: number;
}

export type ReportTarget = "LISTING" | "USER" | "CHAT";
export type ReportStatus = "OPEN" | "DISMISSED" | "ACTIONED";

export interface Report {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  reasonCategory:
    | "SCAM"
    | "PROHIBITED_ITEM"
    | "WRONG_CATEGORY"
    | "SPAM"
    | "HARASSMENT"
    | "OFF_PLATFORM_PAYMENT"
    | "OTHER";
  reason: string;
  status: ReportStatus;
  actionNote?: string | null;
  reportedBy?: Pick<User, "id" | "name" | "email">;
  resolvedBy?: Pick<User, "id" | "name"> | null;
  /** Live target snapshot, enriched by the admin endpoint */
  target?: Record<string, unknown> | null;
  targetReports?: { total: number };
  reporterReports?: { total: number };
  createdAt: string;
}

export type OfferStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "WITHDRAWN" | "COUNTERED";

export interface Offer {
  id: string;
  chatRoomId: string;
  listingId: string;
  buyerId: string;
  buyer?: Pick<User, "id" | "name" | "image">;
  /** Set when this offer is the seller's counteroffer to a buyer's offer. */
  counteredById?: string | null;
  amount: number;
  status: OfferStatus;
  respondedAt?: string | null;
  createdAt: string;
}

export interface AdminAction {
  id: string;
  adminId: string;
  admin?: Pick<User, "id" | "name" | "email">;
  action: string;
  targetType: string;
  targetId: string;
  detail?: string | null;
  createdAt: string;
}

export interface Picture {
  id: string;
  url: string;
  listingId: string;
  order?: number;
}

export interface ChatRoom {
  id: string;
  users?: User[];
  forListingId: string;
  forListing?: Listing;
  messages?: Message[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Message {
  id?: string;
  content: string;
  byUserId: string;
  byUser?: User;
  chatRoomId?: string;
  createdAt: string;
}
