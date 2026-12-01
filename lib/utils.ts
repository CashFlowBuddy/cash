import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number) {
  return price === 0 ? "Free" : `${price.toLocaleString('hu-HU')} Ft`;
}

/** True when the listing's current price is a drop from a previous price. */
export function isPriceReduced(listing: {
  previousPrice?: number | null;
  price: number;
}): boolean {
  return listing.previousPrice != null && listing.previousPrice > listing.price;
}