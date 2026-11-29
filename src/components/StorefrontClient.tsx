"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  StickyNote,
  Store,
  X,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatRupiah } from "@/lib/format";
import { BrandLogo } from "./BrandLogo";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface MenuItemData {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isBestSeller: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}

interface StorefrontClientProps {
  initialCategories: CategoryItem[];
  initialMenus: MenuItemData[];
}

export function StorefrontClient({
  initialCategories,
  initialMenus,
}: StorefrontClientProps) {
  const router = useRouter();
  const {
    items,
    totalItems,
    totalAmount,
    addItem,
    updateQty,
    setItemNotes,
    getQty,
  } = useCart();

  const [activeCategory, setActiveCategory] = useState<string>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [openNoteMenuId, setOpenNoteMenuId] = useState<string | null>(null);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialMenus.filter((menu) => {
      const catMatch =
        activeCategory === "semua" || menu.category.slug === activeCategory;
      const searchMatch =
        !q ||
        menu.name.toLowerCase().includes(q) ||
        menu.description.toLowerCase().includes(q) ||
        menu.category.name.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [initialMenus, activeCategory, searchQuery]);

  const availableCount = filteredMenus.filter((m) => m.isAvailable).length;

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-28 lg:pb-12">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6DFD5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" showText />
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#6B5E55] transition hover:border-[#147221] hover:text-[#147221]"
            >
              <Store className="h-3.5 w-3.5" />
              Owner
            </Link>

            <button
              type="button"
              onClick={() => {
                if (totalItems > 0) router.push("/checkout");
              }}
              aria-label="Buka keranjang pesanan"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#E6DFD5] bg-[#FAF7F2] text-[#231B16] transition hover:border-[#147221] hover:text-[#147221]"
            >
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F2A852] px-1 text-[11px] font-bold text-[#231B16] shadow-xs">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content — Mobile-First Single Column, Desktop Grid + Right Sticky Cart */}
      <main className="mx-auto max-w-6xl px-4 pt-4">
        {/* H-1 Alert Banner (UI Kit Section 03) */}
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#F2A852] bg-[#FEF3C7] px-3.5 py-2.5 text-[#92400E]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#92400E]" />
          <p className="text-[13px] font-semibold leading-snug">
            Fresh Homemade Bali • Pemesanan dianjurkan minimal H-1
          </p>
        </div>

        {/* Search + Sticky Category Filter Pills */}
        <div className="sticky top-[68px] z-20 -mx-4 bg-[#FAF7F2]/95 px-4 pb-3 pt-1 backdrop-blur-sm">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E55]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pastel, risoles, snack box, sambal..."
              className="w-full rounded-xl border border-[#E6DFD5] bg-white py-2.5 pl-10 pr-9 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B5E55] hover:text-[#231B16]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setActiveCategory("semua")}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                activeCategory === "semua"
                  ? "bg-[#147221] text-white shadow-xs"
                  : "border border-[#E6DFD5] bg-white text-[#231B16] hover:border-[#147221]"
              }`}
            >
              Semua
            </button>
            {initialCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                  activeCategory === cat.slug
                    ? "bg-[#147221] text-white shadow-xs"
                    : "border border-[#E6DFD5] bg-white text-[#231B16] hover:border-[#147221]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Split: Left Menu Grid + Right Sticky Cart Sidebar */}
        <div className="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <div className="mb-3 flex items-baseline justify-between">
              <h1 className="text-[20px] font-bold text-[#231B16]">
                Menu Pilihan
              </h1>
              <span className="text-[12px] font-medium text-[#6B5E55]">
                {availableCount} produk tersedia
              </span>
            </div>

            {filteredMenus.length === 0 ? (
              <div className="rounded-2xl border border-[#E6DFD5] bg-white px-6 py-12 text-center">
                <p className="text-[16px] font-semibold text-[#231B16]">
                  Menu tidak ditemukan
                </p>
                <p className="mt-1 text-sm text-[#6B5E55]">
                  Coba kata kunci lain atau pilih kategori &quot;Semua&quot;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("semua");
                  }}
                  className="mt-4 rounded-xl border border-[#147221] px-4 py-2 text-sm font-semibold text-[#147221] hover:bg-[#147221] hover:text-white transition"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {filteredMenus.map((menu) => {
                  const qty = getQty(menu.id);
                  const cartItem = items.find((i) => i.menuId === menu.id);
                  const isNoteOpen = openNoteMenuId === menu.id;

                  return (
                    <article
                      key={menu.id}
                      className={`group flex flex-col justify-between rounded-2xl border bg-white p-3.5 transition ${
                        menu.isAvailable
                          ? "border-[#E6DFD5] hover:border-[#147221]/40 hover:shadow-sm"
                          : "border-[#E6DFD5]/80 opacity-75"
                      }`}
                    >
                      <div className="flex gap-3.5">
                        {/* Menu Image */}
                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E6DFD5] bg-[#FAF7F2]">
                          <img
                            src={menu.imageUrl || "/images/menu-pastel.jpg"}
                            alt={menu.name}
                            loading="lazy"
                            className={`h-full w-full object-cover transition duration-300 ${
                              menu.isAvailable
                                ? "group-hover:scale-105"
                                : "grayscale"
                            }`}
                          />
                          {menu.isBestSeller && menu.isAvailable && (
                            <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#F2A852] px-2 py-0.5 text-[10px] font-bold text-[#231B16] shadow-xs">
                              ● Terlaris
                            </span>
                          )}
                          {!menu.isAvailable && (
                            <span className="absolute inset-0 flex items-center justify-center bg-[#231B16]/55 text-xs font-bold uppercase tracking-wide text-white">
                              Habis
                            </span>
                          )}
                        </div>

                        {/* Menu Info */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <h2 className="text-[15px] font-bold leading-snug text-[#231B16]">
                              {menu.name}
                            </h2>
                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#6B5E55]">
                              {menu.description}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-[15px] font-bold text-[#7C471E]">
                              {formatRupiah(menu.price)}
                            </span>

                            {!menu.isAvailable ? (
                              <span className="rounded-lg bg-[#E6DFD5]/60 px-3 py-1.5 text-xs font-semibold text-[#6B5E55]">
                                Stok Habis
                              </span>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  addItem({
                                    menuId: menu.id,
                                    name: menu.name,
                                    price: menu.price,
                                    imageUrl: menu.imageUrl,
                                  })
                                }
                                className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#147221] px-3.5 text-[13px] font-semibold text-white transition hover:bg-[#0f5c1a] active:scale-95"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Tambah
                              </button>
                            ) : (
                              /* UI Kit Section 02: Quantity Stepper */
                              <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DFD5] bg-[#FAF7F2] p-1">
                                <button
                                  type="button"
                                  onClick={() => updateQty(menu.id, -1)}
                                  aria-label={`Kurangi ${menu.name}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#231B16] border border-[#E6DFD5] transition hover:border-[#147221] active:scale-95"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="min-w-5 text-center text-sm font-bold text-[#231B16]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(menu.id, 1)}
                                  aria-label={`Tambah ${menu.name}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#147221] text-white transition hover:bg-[#0f5c1a] active:scale-95"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Optional per-item note input (PRD 3A.2) */}
                      {qty > 0 && (
                        <div className="mt-2.5 border-t border-[#E6DFD5]/70 pt-2">
                          {!isNoteOpen && !cartItem?.notes ? (
                            <button
                              type="button"
                              onClick={() => setOpenNoteMenuId(menu.id)}
                              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B5E55] hover:text-[#147221]"
                            >
                              <StickyNote className="h-3.5 w-3.5" />
                              Tambah catatan (misal: cabai dipisah)
                            </button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <StickyNote className="h-3.5 w-3.5 shrink-0 text-[#7C471E]" />
                              <input
                                type="text"
                                value={cartItem?.notes || ""}
                                onChange={(e) =>
                                  setItemNotes(menu.id, e.target.value)
                                }
                                placeholder="Catatan item (opsional)..."
                                maxLength={120}
                                className="w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-2.5 py-1 text-xs text-[#231B16] placeholder-[#6B5E55] outline-none focus:border-[#147221] focus:bg-white"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Desktop Right Sticky Cart Sidebar (PRD Section 2) */}
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-[84px] rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E6DFD5] pb-3">
                <h2 className="text-[16px] font-bold text-[#231B16]">
                  Keranjang Pesanan
                </h2>
                <span className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-xs font-semibold text-[#7C471E]">
                  {totalItems} Item
                </span>
              </div>

              {items.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF7F2] text-[#6B5E55]">
                    <ShoppingCart className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#231B16]">
                    Keranjang masih kosong
                  </p>
                  <p className="mt-1 text-xs text-[#6B5E55]">
                    Pilih menu homemade favorit Anda di sebelah kiri.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="my-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <li
                        key={item.menuId}
                        className="flex items-start justify-between gap-3 border-b border-[#E6DFD5]/60 pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#231B16]">
                            {item.name}
                          </p>
                          <p className="text-xs font-medium text-[#7C471E]">
                            {formatRupiah(item.price * item.quantity)}
                          </p>
                          {item.notes && (
                            <p className="mt-0.5 text-[11px] italic text-[#6B5E55]">
                              Catatan: {item.notes}
                            </p>
                          )}
                        </div>
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFD5] bg-[#FAF7F2] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.menuId, -1)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#231B16]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-4 text-center text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.menuId, 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#147221] text-white"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="border-t border-[#E6DFD5] pt-4">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-sm text-[#6B5E55]">Subtotal</span>
                      <span className="text-lg font-bold text-[#231B16]">
                        {formatRupiah(totalAmount)}
                      </span>
                    </div>
                    <Link
                      href="/checkout"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#147221] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0f5c1a]"
                    >
                      Lanjut Checkout
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        {/* Footer mini link for mobile Owner access */}
        <footer className="mt-10 border-t border-[#E6DFD5] pt-5 pb-4 text-center text-xs text-[#6B5E55]">
          <p className="font-semibold text-[#231B16]">Manista Food Bali</p>
          <p className="mt-0.5">
            Fresh Homemade Bali • WhatsApp +62 858-0113-2410
          </p>
          <Link
            href="/admin/login"
            className="mt-2 inline-block font-medium text-[#147221] underline-offset-4 hover:underline sm:hidden"
          >
            Masuk Dashboard Owner
          </Link>
        </footer>
      </main>

      {/* Mobile Floating Sticky Bottom Checkout Bar (Screen 1) */}
      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-4 lg:hidden">
          <Link
            href="/checkout"
            className="mx-auto flex max-w-lg items-center justify-between rounded-2xl bg-[#147221] px-5 py-3.5 text-white shadow-lg shadow-[#147221]/25 transition hover:bg-[#0f5c1a] active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingCart className="h-5 w-5 text-[#F2A852]" />
              <span className="text-[14px] font-bold">
                {totalItems} Item • {formatRupiah(totalAmount)}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[14px] font-bold">
              Checkout
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

