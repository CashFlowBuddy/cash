export type UserRole = "USER" | "ADMIN";

export const LISTING_CATEGORIES: string[] = [
  "ELECTRONICS",
  "FASHION",
  "HOME",
  "TOYS",
  "BOOKS",
  "SPORTS",
  "OTHER",
];

export const CATEGORY_LABELS: Record<string, string> = {
  ELECTRONICS: "Electronics",
  FASHION: "Fashion",
  HOME: "Home & Garden",
  TOYS: "Toys & Games",
  BOOKS: "Books",
  SPORTS: "Sports",
  OTHER: "Other",
};

export const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Available",
  PENDING: "Pending Review",
  FROZEN: "Frozen",
  SOLD: "Sold",
  ARCHIVED: "Archived",
};

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: UserRole;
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
  category: string;
  price: number;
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

export interface Picture {
  id: string;
  url: string;
  listingId: string;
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
