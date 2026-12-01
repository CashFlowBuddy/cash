"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, ArrowUp, ArrowDown, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCategories } from "@/components/categories-provider";
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  getAdminCategories,
  reorderCategory,
  updateCategory,
  updateSubcategory,
} from "@/lib/api";
import type { Category } from "@/lib/types";

export function CategoriesAdmin() {
  const { refetch: refetchPublic } = useCategories();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // create category dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);

  // rename dialog
  const [renameTarget, setRenameTarget] = useState<Category | null>(null);
  const [renameLabel, setRenameLabel] = useState("");
  const [renaming, setRenaming] = useState(false);

  // subcategory creation
  const [subLabels, setSubLabels] = useState<Record<string, string>>({});
  const [creatingSubFor, setCreatingSubFor] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      setCategories(await getAdminCategories());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate() {
    if (!newLabel.trim()) return;
    setCreating(true);
    try {
      await createCategory({ label: newLabel.trim() });
      toast.success("Category created");
      setNewLabel("");
      setCreateOpen(false);
      await Promise.all([load(), refetchPublic()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setCreating(false);
    }
  }

  async function handleRename() {
    if (!renameTarget || !renameLabel.trim()) return;
    setRenaming(true);
    try {
      await updateCategory(renameTarget.id, { label: renameLabel.trim() });
      toast.success("Category renamed");
      setRenameTarget(null);
      await Promise.all([load(), refetchPublic()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to rename category");
    } finally {
      setRenaming(false);
    }
  }

  async function handleToggleActive(category: Category) {
    setBusyId(category.id);
    try {
      await updateCategory(category.id, { active: !category.active });
      await Promise.all([load(), refetchPublic()]);
      toast.success(category.active ? "Category deactivated" : "Category activated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update category");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(category: Category) {
    setBusyId(category.id);
    try {
      await deleteCategory(category.id);
      await Promise.all([load(), refetchPublic()]);
      toast.success("Category deactivated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete category");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReorder(category: Category, direction: "up" | "down") {
    const index = categories.findIndex((c) => c.id === category.id);
    const swapWith = categories[direction === "up" ? index - 1 : index + 1];
    if (!swapWith) return;

    setBusyId(category.id);
    try {
      await reorderCategory(category.id, { swapId: swapWith.id });
      await Promise.all([load(), refetchPublic()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reorder");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateSubcategory(categoryId: string) {
    const label = (subLabels[categoryId] ?? "").trim();
    if (!label) return;
    setCreatingSubFor(categoryId);
    try {
      await createSubcategory(categoryId, { label });
      setSubLabels((prev) => ({ ...prev, [categoryId]: "" }));
      await Promise.all([load(), refetchPublic()]);
      toast.success("Subcategory added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add subcategory");
    } finally {
      setCreatingSubFor(null);
    }
  }

  async function handleDeleteSubcategory(categoryId: string, subcategoryId: string) {
    setBusyId(subcategoryId);
    try {
      await deleteSubcategory(subcategoryId);
      await Promise.all([load(), refetchPublic()]);
      toast.success("Subcategory deactivated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete subcategory");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Deactivating is blocked while listings still use a category.
        </p>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          New category
        </Button>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-lg border p-6 text-center text-muted-foreground">
          No categories yet.
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category, index) => (
            <div key={category.id} className="rounded-lg border">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    disabled={index === 0 || busyId === category.id}
                    onClick={() => handleReorder(category, "up")}
                    aria-label="Move up"
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    disabled={index === categories.length - 1 || busyId === category.id}
                    onClick={() => handleReorder(category, "down")}
                    aria-label="Move down"
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                </div>

                <span className="font-medium">{category.label}</span>
                {!category.active && <Badge variant="secondary">Inactive</Badge>}
                <Badge variant="outline" className="text-[10px]">
                  {category.listingCount ?? 0} listings
                </Badge>

                <div className="ml-auto flex items-center gap-1.5">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    onClick={() => {
                      setRenameTarget(category);
                      setRenameLabel(category.label);
                    }}
                    aria-label="Rename category"
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === category.id}
                    onClick={() => handleToggleActive(category)}
                  >
                    {category.active ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive"
                    disabled={busyId === category.id}
                    onClick={() => handleDelete(category)}
                    aria-label="Deactivate category"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="border-t px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {category.subcategories.map((sub) => (
                    <span
                      key={sub.id}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-3 py-1 text-xs"
                    >
                      {sub.label}
                      <button
                        type="button"
                        disabled={busyId === sub.id}
                        onClick={() => handleDeleteSubcategory(category.id, sub.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Remove ${sub.label}`}
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </span>
                  ))}

                  <form
                    className="flex items-center gap-1.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCreateSubcategory(category.id);
                    }}
                  >
                    <Input
                      value={subLabels[category.id] ?? ""}
                      onChange={(e) =>
                        setSubLabels((prev) => ({ ...prev, [category.id]: e.target.value }))
                      }
                      placeholder="New subcategory…"
                      className="h-7 w-44 text-xs"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      disabled={creatingSubFor === category.id || !(subLabels[category.id] ?? "").trim()}
                      aria-label="Add subcategory"
                    >
                      {creatingSubFor === category.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Plus className="size-3.5" />
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New category</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="new-category-label">Label</Label>
            <Input
              id="new-category-label"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Garden"
              maxLength={60}
            />
            <p className="text-xs text-muted-foreground">
              The URL slug is derived from the label automatically.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating || !newLabel.trim()}>
              {creating && <Loader2 className="mr-2 size-4 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!renameTarget}
        onOpenChange={(open) => !open && setRenameTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename category</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="rename-category-label">Label</Label>
            <Input
              id="rename-category-label"
              value={renameLabel}
              onChange={(e) => setRenameLabel(e.target.value)}
              maxLength={60}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleRename} disabled={renaming || !renameLabel.trim()}>
              {renaming && <Loader2 className="mr-2 size-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
