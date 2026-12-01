"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, CheckCircle2, Loader2, Save, X } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createListing, uploadListingImage } from "@/lib/api";
import { useCategories } from "@/components/categories-provider";
import Image from "next/image";

export default function NewListingPage() {
  const router = useRouter();
  const { categories, loading: categoriesLoading } = useCategories();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState<{ url: string; draft: boolean } | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const subcategories = selectedCategory?.subcategories ?? [];

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (images.length + files.length > 6) {
      toast.error("You can upload up to 6 images");
      return;
    }
    const oversized = files.filter((f) => f.size > 10 * 1024 * 1024);
    if (oversized.length > 0) {
      toast.error("Each image must be under 10 MB");
      return;
    }
    setImages((prev) => [...prev, ...files]);
    setPreviews((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
    e.target.value = "";
  }

  function removeImage(index: number) {
    URL.revokeObjectURL(previews[index]);
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent, asDraft = false) {
    e.preventDefault();
    if (!title || !description || !categoryId || !price) {
      toast.error("Please fill in all required fields");
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setSubmitting(true);
    try {
      const listing = await createListing({
        title,
        description,
        categoryId,
        ...(subcategoryId ? { subcategoryId } : {}),
        price: priceNum,
        ...(asDraft ? { draft: true } : {}),
      });

      for (const file of images) {
        await uploadListingImage(listing.id, file);
      }

      toast.success(asDraft ? "Draft saved" : "Listing created!");
      setPublished({ url: `/${listing.url}`, draft: Boolean(asDraft) });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create listing");
    } finally {
      setSubmitting(false);
    }
  }

  if (published) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center space-y-4">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="size-7 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">
          {published.draft ? "Draft saved" : "Listing published"}
        </h1>
        <p className="text-muted-foreground">
          {published.draft
            ? "Finish it whenever you like - it's waiting in your listings."
            : "Your listing is now in review. It will be publicly visible once an admin approves it."}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button asChild>
            <Link href={published.url}>View listing</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/profile/my-listings">My listings</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold mb-6">New Listing</h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. iPhone 15 Pro"
            maxLength={120}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your item..."
            rows={4}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Category *</Label>
            <Select
              value={categoryId}
              onValueChange={(value) => {
                setCategoryId(value);
                setSubcategoryId("");
              }}
              disabled={categoriesLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Subcategory</Label>
            <Select
              value={subcategoryId}
              onValueChange={setSubcategoryId}
              disabled={!selectedCategory || subcategories.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    subcategories.length === 0
                      ? "No subcategories"
                      : "Optional"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {subcategories.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id}>
                    {sub.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="price">Price (Ft) *</Label>
          <Input
            id="price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0 Ft"
          />
        </div>

        <div className="space-y-2">
          <Label>Photos (up to 6)</Label>
          <div className="flex flex-wrap gap-3">
            {previews.map((src, i) => (
              <div key={i} className="relative w-24 h-24">
                <Image
                  src={src}
                  alt={`preview ${i + 1}`}
                  className="w-full h-full object-cover rounded-md border"
                  layout="fill"
                />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {images.length < 6 && (
              <label className="w-24 h-24 flex flex-col items-center justify-center border-2 border-dashed rounded-md cursor-pointer hover:bg-muted transition-colors text-muted-foreground text-xs gap-1">
                <ImagePlus className="w-5 h-5" />
                Add photo
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={handleImageChange}
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={submitting}
            onClick={(event) => handleSubmit(event, true)}
          >
            {submitting && <Save className="mr-2 h-4 w-4 animate-spin" />}
            Save as draft
          </Button>
          <Button type="submit" className="flex-1" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting ? "Publishing..." : "Publish listing"}
          </Button>
        </div>
      </form>
    </div>
  );
}