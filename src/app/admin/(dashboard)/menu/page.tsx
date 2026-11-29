"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FolderPlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isBestSeller: boolean;
  category: Category;
}

const PAGE_SIZE = 5;

export default function AdminMenuPage() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Add/Edit Menu Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/menu-pastel.jpg");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Quick Add Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/menus", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMenus(data.menus || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return menus;
    return menus.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.category.name.toLowerCase().includes(q)
    );
  }, [menus, search]);

  const totalPages = Math.max(1, Math.ceil(filteredMenus.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedMenus = filteredMenus.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function openCreateModal() {
    setEditingMenu(null);
    setName("");
    setCategoryId(categories[0]?.id || "");
    setDescription("");
    setPrice("");
    setImageUrl("/images/menu-pastel.jpg");
    setIsAvailable(true);
    setIsBestSeller(false);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(menu: MenuItem) {
    setEditingMenu(menu);
    setName(menu.name);
    setCategoryId(menu.categoryId);
    setDescription(menu.description);
    setPrice(String(menu.price));
    setImageUrl(menu.imageUrl);
    setIsAvailable(menu.isAvailable);
    setIsBestSeller(menu.isBestSeller);
    setFormError("");
    setModalOpen(true);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Gagal upload gambar.");
      } else {
        setImageUrl(data.url);
      }
    } catch {
      setFormError("Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveMenu(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      const payload = {
        name,
        categoryId,
        description,
        price: Number(price),
        imageUrl,
        isAvailable,
        isBestSeller,
      };

      const url = editingMenu
        ? `/api/admin/menus/${editingMenu.id}`
        : "/api/admin/menus";
      const method = editingMenu ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Gagal menyimpan menu.");
        setSaving(false);
        return;
      }

      setModalOpen(false);
      await loadData();
    } catch {
      setFormError("Terjadi kesalahan server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStock(menu: MenuItem) {
    const nextVal = !menu.isAvailable;
    setMenus((prev) =>
      prev.map((m) => (m.id === menu.id ? { ...m, isAvailable: nextVal } : m))
    );
    await fetch(`/api/admin/menus/${menu.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextVal }),
    });
  }

  async function handleDelete(menu: MenuItem) {
    if (!confirm(`Hapus menu "${menu.name}" dari daftar?`)) return;
    const res = await fetch(`/api/admin/menus/${menu.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadData();
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName }),
      });
      if (res.ok) {
        setNewCatName("");
        setCatModalOpen(false);
        await loadData();
      }
    } finally {
      setSavingCat(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Row (Screen 6) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#231B16]">Kelola Menu</h1>
          <p className="mt-0.5 text-sm text-[#6B5E55]">
            Kelola daftar kuliner, harga, dan ketersediaan stok harian
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E55]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama menu..."
              className="w-full rounded-xl border border-[#E6DFD5] bg-white py-2.5 pl-10 pr-3 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none focus:border-[#147221]"
            />
          </div>

          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#231B16] transition hover:border-[#147221] hover:text-[#147221]"
          >
            <FolderPlus className="h-4 w-4" />
            Kategori
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#147221] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#0f5c1a]"
          >
            <Plus className="h-4 w-4" />
            Tambah Menu
          </button>
        </div>
      </div>

      {/* Menu Table Card (Screen 6) */}
      <div className="overflow-hidden rounded-2xl border border-[#E6DFD5] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-[#E6DFD5] bg-[#FAF7F2]/80 text-[11px] font-bold uppercase tracking-wider text-[#6B5E55]">
                <th className="px-5 py-3.5">Foto</th>
                <th className="px-4 py-3.5">Nama Menu</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Harga</th>
                <th className="px-4 py-3.5">Status Stok</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5]/70 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-[#6B5E55]">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#147221]" />
                  </td>
                </tr>
              ) : pagedMenus.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6B5E55]">
                    Belum ada menu yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                pagedMenus.map((menu) => (
                  <tr
                    key={menu.id}
                    className="transition hover:bg-[#FAF7F2]/50"
                  >
                    <td className="px-5 py-3.5">
                      <img
                        src={menu.imageUrl || "/images/menu-pastel.jpg"}
                        alt={menu.name}
                        className="h-12 w-12 rounded-xl border border-[#E6DFD5] object-cover"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-[#231B16]">{menu.name}</p>
                        {menu.isBestSeller && (
                          <span className="rounded-full bg-[#F2A852] px-2 py-0.5 text-[10px] font-bold text-[#231B16]">
                            Terlaris
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-[#6B5E55]">
                        {menu.description}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-1 text-xs font-semibold text-[#7C471E]">
                        {menu.category.name}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#7C471E]">
                      {formatRupiah(menu.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(menu)}
                        className="inline-flex items-center gap-2.5"
                      >
                        <span
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            menu.isAvailable ? "bg-[#16A34A]" : "bg-[#D6CFC6]"
                          }`}
                        >
                          <span
                            className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition ${
                              menu.isAvailable
                                ? "translate-x-5.5"
                                : "translate-x-1"
                            }`}
                          />
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            menu.isAvailable
                              ? "text-[#147221]"
                              : "text-[#6B5E55]"
                          }`}
                        >
                          {menu.isAvailable ? "Tersedia" : "Habis"}
                        </span>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(menu)}
                          aria-label={`Edit ${menu.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#147221] transition hover:bg-[#147221] hover:text-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(menu)}
                          aria-label={`Hapus ${menu.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FEE2E2] text-[#DC2626] transition hover:bg-[#DC2626] hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer (Screen 6) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD5] px-5 py-3.5 text-xs text-[#6B5E55]">
          <p>
            Menampilkan{" "}
            {filteredMenus.length === 0
              ? "0"
              : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safePage * PAGE_SIZE,
                  filteredMenus.length
                )}`}{" "}
            dari {filteredMenus.length} menu Manista Food Bali
          </p>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition ${
                  safePage === p
                    ? "bg-[#147221] text-white"
                    : "border border-[#E6DFD5] bg-white text-[#231B16] hover:border-[#147221]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Tambah / Edit Menu */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231B16]/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E6DFD5] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E6DFD5] pb-3">
              <h2 className="text-lg font-bold text-[#231B16]">
                {editingMenu ? "Edit Menu" : "Tambah Menu Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF7F2] text-[#6B5E55] hover:text-[#231B16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMenu} className="space-y-4">
              {/* Photo Upload + Preview */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#231B16]">
                  Foto Menu
                </label>
                <div className="flex items-center gap-4">
                  <img
                    src={imageUrl || "/images/menu-pastel.jpg"}
                    alt="Preview"
                    className="h-20 w-20 rounded-xl border border-[#E6DFD5] object-cover"
                  />
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#147221] bg-[#FAF7F2] px-3.5 py-2 text-xs font-bold text-[#147221] hover:bg-[#147221] hover:text-white transition">
                      {uploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {uploading ? "Mengunggah..." : "Unggah Foto (JPG/PNG/WebP)"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[11px] text-[#6B5E55]">
                      Maks. 5 MB. Atau gunakan URL gambar langsung di bawah.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#231B16]">
                  Nama Menu *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Pastel Ayam Sayur Isi 10"
                  className="w-full rounded-xl border border-[#E6DFD5] px-3.5 py-2.5 text-sm outline-none focus:border-[#147221]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#231B16]">
                    Kategori *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DFD5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#147221]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#231B16]">
                    Harga (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={500}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="45000"
                    className="w-full rounded-xl border border-[#E6DFD5] px-3.5 py-2.5 text-sm outline-none focus:border-[#147221]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#231B16]">
                  Deskripsi Singkat *
                </label>
                <textarea
                  required
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Kulit renyah, isian ayam & sayur fresh"
                  className="w-full rounded-xl border border-[#E6DFD5] px-3.5 py-2.5 text-sm outline-none focus:border-[#147221]"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#231B16]">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="h-4 w-4 accent-[#147221]"
                  />
                  Stok Tersedia
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#231B16]">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                    className="h-4 w-4 accent-[#F2A852]"
                  />
                  Tandai Terlaris
                </label>
              </div>

              {formError && (
                <p className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#DC2626]">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#E6DFD5] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm font-semibold text-[#6B5E55] hover:bg-[#FAF7F2]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#147221] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0f5c1a] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingMenu ? "Simpan Perubahan" : "Simpan Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Kategori */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231B16]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#231B16]">
                Tambah Kategori Menu
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="text-[#6B5E55]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddCategory} className="space-y-3">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Misal: Minuman Tradisional"
                className="w-full rounded-xl border border-[#E6DFD5] px-3.5 py-2.5 text-sm outline-none focus:border-[#147221]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-xl border border-[#E6DFD5] px-4 py-2 text-xs font-semibold text-[#6B5E55]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCat}
                  className="rounded-xl bg-[#147221] px-4 py-2 text-xs font-bold text-white"
                >
                  {savingCat ? "Menyimpan..." : "Tambah"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

