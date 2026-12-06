"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  formatIndonesianDate,
  formatRupiah,
  getWitaDateString,
  isTodayWita,
} from "@/lib/format";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalItems, totalAmount, hydrated, updateQty, setItemNotes } =
    useCart();

  const todayWita = useMemo(() => getWitaDateString(0), []);
  const tomorrowWita = useMemo(() => getWitaDateString(1), []);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"" | "DELIVERY" | "PICKUP">("");
  const [deliveryDate, setDeliveryDate] = useState(tomorrowWita);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isSameDaySelected = isTodayWita(deliveryDate);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (items.length === 0) {
      setErrorMsg("Keranjang pesanan masih kosong.");
      return;
    }

    if (!deliveryMethod) {
      setErrorMsg("Silakan pilih metode pemesanan: Dikirim atau Ambil Sendiri.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          deliveryMethod,
          deliveryDate,
          deliveryAddress:
            deliveryMethod === "DELIVERY" ? deliveryAddress : "",
          items: items.map((i) => ({
            menuId: i.menuId,
            quantity: i.quantity,
            notes: i.notes || "",
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal memproses pesanan.");
        setSubmitting(false);
        return;
      }

      if (data.mode === "live" && data.paymentUrl?.startsWith("http")) {
        window.location.href = data.paymentUrl;
      } else {
        router.push(`/payment/${data.invoiceNumber}`);
      }
    } catch {
      setErrorMsg("Koneksi terputus. Silakan coba lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-32">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6DFD5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3.5">
          <Link
            href="/"
            aria-label="Kembali ke menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6DFD5] bg-[#FAF7F2] text-[#231B16] transition hover:border-[#147221] hover:text-[#147221]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-[18px] font-bold text-[#231B16]">
            Data Pemesanan
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-5">
        {!hydrated ? (
          <div className="flex items-center justify-center py-20 text-[#6B5E55]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E6DFD5] bg-white px-6 py-12 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF7F2] text-[#7C471E]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="text-[18px] font-bold text-[#231B16]">
              Keranjang Anda masih kosong
            </h2>
            <p className="mt-1 text-sm text-[#6B5E55]">
              Pilih menu favorit dari Manista Food Bali terlebih dahulu.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#147221] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#0f5c1a]"
            >
              Lihat Daftar Menu
            </Link>
          </div>
        ) : (
          <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
            {/* Card 1: Ringkasan Pesanan */}
            <section className="rounded-2xl border border-[#E6DFD5] bg-white p-4 sm:p-5 shadow-xs">
              <h2 className="mb-3.5 text-[16px] font-bold text-[#231B16]">
                Ringkasan Pesanan ({totalItems} Item)
              </h2>

              <div className="divide-y divide-[#E6DFD5]/70">
                {items.map((item) => (
                  <div key={item.menuId} className="py-3 first:pt-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold text-[#231B16]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-[13px] font-semibold text-[#7C471E]">
                          {formatRupiah(item.price)}
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-2 rounded-full border border-[#E6DFD5] bg-[#FAF7F2] p-1">
                        <button
                          type="button"
                          onClick={() => updateQty(item.menuId, -1)}
                          aria-label={`Kurangi ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E6DFD5] bg-white text-[#231B16]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.menuId, 1)}
                          aria-label={`Tambah ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#147221] text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={item.notes || ""}
                      onChange={(e) => setItemNotes(item.menuId, e.target.value)}
                      placeholder="Catatan khusus item (opsional)..."
                      maxLength={120}
                      className="mt-2 w-full rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#231B16] placeholder-[#6B5E55] outline-none focus:border-[#147221] focus:bg-white"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#E6DFD5] pt-3.5">
                <span className="text-sm font-medium text-[#6B5E55]">
                  Subtotal
                </span>
                <span className="text-[17px] font-bold text-[#231B16]">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </section>

            {/* Card 2: Data Customer & Jadwal Pengiriman */}
            <section className="rounded-2xl border border-[#E6DFD5] bg-white p-5 sm:p-6 shadow-xs">
              <h2 className="mb-5 text-[16px] font-bold text-[#231B16]">
                Data Customer
              </h2>

              <div className="space-y-5">
                {/* Nama Lengkap */}
                <div>
                  <label
                    htmlFor="customerName"
                    className="mb-2 block text-[13px] font-semibold text-[#231B16]"
                  >
                    Nama Lengkap <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="customerName"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Made Ayu"
                    className="w-full rounded-xl border border-[#E6DFD5] bg-white px-4 py-3 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
                  />
                </div>

                {/* No. HP / WhatsApp */}
                <div>
                  <label
                    htmlFor="customerPhone"
                    className="mb-2 block text-[13px] font-semibold text-[#231B16]"
                  >
                    No. HP / WhatsApp <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="customerPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl border border-[#E6DFD5] bg-white px-4 py-3 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
                  />
                  <p className="mt-2 text-[12px] font-medium text-[#16A34A]">
                    Bukti pembayaran akan dikirim otomatis ke WA ini
                  </p>
                </div>

                {/* Email (Opsional) */}
                <div>
                  <label
                    htmlFor="customerEmail"
                    className="mb-2 block text-[13px] font-semibold text-[#231B16]"
                  >
                    Email{" "}
                    <span className="font-normal text-[#6B5E55]">
                      (Opsional)
                    </span>
                  </label>
                  <input
                    id="customerEmail"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-[#E6DFD5] bg-white px-4 py-3 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
                  />
                </div>

                {/* Metode Pengiriman / Pengambilan (Radio Button) */}
                <div>
                  <span className="mb-2 block text-[13px] font-semibold text-[#231B16]">
                    Metode Pengiriman <span className="text-[#DC2626]">*</span>
                  </span>
                  <div className="grid grid-cols-2 gap-3.5">
                    <label
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3.5 transition ${
                        deliveryMethod === "DELIVERY"
                          ? "border-2 border-[#147221] bg-[#DCFCE7]/35 text-[#147221]"
                          : "border-[#E6DFD5] bg-white text-[#231B16] hover:border-[#147221]/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value="DELIVERY"
                        required
                        checked={deliveryMethod === "DELIVERY"}
                        onChange={() => setDeliveryMethod("DELIVERY")}
                        className="h-4 w-4 accent-[#147221]"
                      />
                      <Truck className="h-4 w-4 shrink-0" />
                      <span className="text-sm font-semibold">Dikirim</span>
                    </label>

                    <label
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3.5 transition ${
                        deliveryMethod === "PICKUP"
                          ? "border-2 border-[#147221] bg-[#DCFCE7]/35 text-[#147221]"
                          : "border-[#E6DFD5] bg-white text-[#231B16] hover:border-[#147221]/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value="PICKUP"
                        required
                        checked={deliveryMethod === "PICKUP"}
                        onChange={() => setDeliveryMethod("PICKUP")}
                        className="h-4 w-4 accent-[#147221]"
                      />
                      <Store className="h-4 w-4 shrink-0" />
                      <span className="text-sm font-semibold">
                        Ambil Sendiri
                      </span>
                    </label>
                  </div>

                  {deliveryMethod === "DELIVERY" && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#F2A852] bg-[#FEF3C7] px-4 py-3 text-[#92400E]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#92400E]" />
                      <p className="text-[12.5px] font-semibold leading-relaxed">
                        Catatan: Biaya ongkos kirim ditanggung pembeli.
                      </p>
                    </div>
                  )}
                </div>

                {/* Tanggal Pengiriman */}
                <div>
                  <label
                    htmlFor="deliveryDate"
                    className="mb-2 block text-[13px] font-semibold text-[#231B16]"
                  >
                    {deliveryMethod === "PICKUP"
                      ? "Tanggal Pengambilan"
                      : "Tanggal Pengiriman"}{" "}
                    <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="deliveryDate"
                      type="date"
                      required
                      min={todayWita}
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker?.();
                        } catch {
                          // fallback to native behavior
                        }
                      }}
                      className="date-input-clean w-full cursor-pointer rounded-xl border-2 border-[#147221] bg-white py-3.5 pl-4 pr-12 text-sm font-semibold text-[#231B16] outline-none transition focus:ring-2 focus:ring-[#147221]/20"
                    />
                    <Calendar className="pointer-events-none absolute right-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#147221]" />
                  </div>
                  <p className="mt-2 text-[12.5px] text-[#6B5E55]">
                    Dipilih:{" "}
                    <strong className="font-semibold text-[#231B16]">
                      {formatIndonesianDate(deliveryDate, true)}
                    </strong>
                  </p>

                  {/* H-1 Delivery Alert Banner */}
                  <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#F2A852] bg-[#FEF3C7] px-4 py-3.5 text-[#92400E]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#92400E]" />
                    <div className="text-[12.5px] leading-relaxed">
                      <p className="font-semibold">
                        Pemesanan dianjurkan minimal H-1 agar pesanan disiapkan
                        fresh.
                      </p>
                      {isSameDaySelected && (
                        <p className="mt-1.5 font-medium text-[#92400E]">
                          Anda memilih jadwal hari ini (H-0). Ketersediaan
                          pesanan hari ini bergantung pada konfirmasi dapur kami
                          via WhatsApp.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Alamat Pengiriman — hanya muncul ketika memilih "Dikirim" */}
                {deliveryMethod === "DELIVERY" && (
                  <div className="pt-0.5">
                    <label
                      htmlFor="deliveryAddress"
                      className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-[#231B16]"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[#147221]" />
                      Alamat Pengiriman (Area Bali){" "}
                      <span className="text-[#DC2626]">*</span>
                    </label>
                    <textarea
                      id="deliveryAddress"
                      required
                      rows={3}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Contoh: Jl. Tukad Yeh Aya No. 45, Renon, Denpasar (patokan dekat minimarket / link Google Maps)"
                      className="w-full rounded-xl border border-[#E6DFD5] bg-white px-4 py-3 text-sm leading-relaxed text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
                    />
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="mt-4 rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
                  {errorMsg}
                </div>
              )}
            </section>
          </form>
        )}
      </main>

      {/* Sticky Bottom Checkout Action Bar (Screen 2) */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6DFD5] bg-white/95 backdrop-blur-md">
          <div className="mx-auto max-w-2xl px-4 py-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-sm font-medium text-[#6B5E55]">
                Total Pembayaran
              </span>
              <span className="text-[20px] font-extrabold text-[#231B16]">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#147221] px-5 py-3.5 text-[15px] font-bold text-white shadow-sm transition hover:bg-[#0f5c1a] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Membuat Invoice Mayar...
                </>
              ) : (
                "Bayar via Mayar"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

