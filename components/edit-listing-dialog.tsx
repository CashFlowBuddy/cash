"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateListing, uploadListingImage, deletePicture } from "@/lib/api";
import { LISTING_CATEGORIES, CATEGORY_LABELS, type Listing, type Picture } from "@/lib/types";

interface EditListingDialogProps {
  listing: Listing | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (updated: Listing) => void;
}

export function EditListingDialog({
  listing,
  open,
  onOpenChange,
  onSaved,
}: EditListingDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  // pictures state
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [removedPictureIds, setRemovedPictureIds] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  useEffect(() => {
    if (listing) {
      setTitle(listing.title);
      setDescription(listing.description);
      setCategory(listing.category);
      setPrice(String(listing.price));
      setPictures(listing.pictures ?? []);
      setRemovedPictureIds([]);
      setNewFiles([]);
      setNewPreviews([]);
    }
  }, [listing]);

  function handleDeletePicture(pic: Picture) {
    setRemovedPictureIds((prev) => [...prev, pic.id]);
    setPictures((prev) => prev.filter((p) => p.id !== pic.id));
  }

  function handleNewImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const total = pictures.length + newFiles.length + files.length;
    if (total > 6) {
      toast.error("You can have up to 6 images");
      return;
    }
    const oversized = files.filter((f) => f.size > 10 * 1024 * 1024);
    if (oversized.length > 0) {
      toast.error("Each image must be under 10 MB");
      return;
    }
    setNewFiles((prev) => [...prev, ...files]);
    setNewPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
    e.target.value = "";
  }

  function removeNewImage(index: number) {
    URL.revokeObjectURL(newPreviews[index]);
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setNewPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    if (!listing) return;
    if (!title || !description || !category || !price) {
      toast.error("Please fill in all fields");
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setSaving(true);
    try {
      for (const pictureId of removedPictureIds) {
        await deletePicture(pictureId);
      }

      const uploaded: Picture[] = [];
      for (let i = 0; i < newFiles.length; i++) {
        setUploadingIdx(i);
        const pic = await uploadListingImage(listing.id, newFiles[i]);
        uploaded.push(pic);
      }
      setUploadingIdx(null);

      const updated = await updateListing(listing.id, {
        title,
        description,
        category,
        price: priceNum,
      });

      onSaved({ ...updated, pictures: [...pictures, ...uploaded] });
      toast.success("Listing updated");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update listing");
    } finally {
      setSaving(false);
      setUploadingIdx(null);
    }
  }

  const totalImages = pictures.length + newFiles.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Listing</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {LISTING_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-price">Price (Ft)</Label>
            <Input
              id="edit-price"
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Photos</Label>
            <div className="flex flex-wrap gap-3">
              {pictures.map((pic) => (
                <div key={pic.id} className="relative w-24 h-24">
                  <img
                    src={pic.url}
                    alt="listing"
                    className="w-full h-full object-cover rounded-md border"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePicture(pic)}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {newPreviews.map((src, i) => (
                <div key={`new-${i}`} className="relative w-24 h-24">
                  <img
                    src={src}
                    alt={`new ${i + 1}`}
                    className="w-full h-full object-cover rounded-md border opacity-80"
                  />
                  {uploadingIdx === i ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-md">
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeNewImage(i)}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}

              {totalImages < 6 && (
                <label className="w-24 h-24 flex flex-col items-center justify-center border-2 border-dashed rounded-md cursor-pointer hover:bg-muted transition-colors text-muted-foreground text-xs gap-1">
                  <ImagePlus className="w-5 h-5" />
                  Add photo
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={handleNewImages}
                  />
                </label>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
