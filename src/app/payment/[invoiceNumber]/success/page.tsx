"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Check,
  Loader2,
  MessageCircle,
  Printer,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import {
  formatIndonesianDate,
  formatRupiah,
  getWaMeUrl,
} from "@/lib/format";

interface InvoiceItemDetail {
  id: string;
  menuNameSnapshot: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes?: string | null;
}

interface InvoiceDetail {
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod?: string;
  deliveryDate: string;
  deliveryAddress: string;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod?: string | null;
  items: InvoiceItemDetail[];
}

export default function PaymentSuccessPage() {
  const params = useParams<{ invoiceNumber: string }>();
  const { clearCart } = useCart();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clearCart();
    fetch(`/api/orders/${params.invoiceNumber}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.invoice) setInvoice(data.invoice);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.invoiceNumber]);

  const ownerWaLink = invoice
    ? getWaMeUrl(
        "6285801132410",
        `Halo Manista Food Bali, saya ${invoice.customerName} ingin konfirmasi pesanan ${invoice.invoiceNumber} untuk pengiriman tanggal ${formatIndonesianDate(invoice.deliveryDate, true)}.`
      )
    : getWaMeUrl("6285801132410");

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-4 py-8">
      <main className="mx-auto max-w-lg">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-[#6B5E55]">
            <Loader2 className="h-7 w-7 animate-spin text-[#147221]" />
          </div>
        ) : !invoice ? (
          <div className="rounded-2xl border border-[#E6DFD5] bg-white p-8 text-center">
            <p className="font-bold text-[#231B16]">Invoice tidak ditemukan.</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-[#147221] px-5 py-2.5 text-sm font-bold text-white"
            >
              Kembali ke Menu
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Success Hero (Screen 4) */}
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#DCFCE7]">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm">
                  <Check className="h-8 w-8 stroke-[3]" />
                </div>
              </div>
              <h1 className="text-[24px] font-bold text-[#231B16]">
                Pembayaran Berhasil!
              </h1>
              <p className="mt-1.5 text-sm text-[#6B5E55]">
                Terima kasih, pesanan Anda sedang dijadwalkan oleh dapur Manista
                Food Bali.
              </p>
            </div>

            {/* Transaction Details Card (Screen 4) */}
            <section className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between border-b border-[#E6DFD5] pb-3.5">
                <h2 className="text-[15px] font-bold text-[#231B16]">
                  Detail Transaksi
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold text-[#147221]">
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                  Lunas (Mayar)
                </span>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#6B5E55]">No. Invoice</dt>
                  <dd className="font-bold text-[#231B16]">
                    {invoice.invoiceNumber}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#6B5E55]">Nama Customer</dt>
                  <dd className="font-bold text-[#231B16]">
                    {invoice.customerName}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#6B5E55]">Metode</dt>
                  <dd className="font-bold text-[#147221]">
                    {invoice.deliveryMethod === "PICKUP"
                      ? "Ambil Sendiri"
                      : "Dikirim"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#6B5E55]">
                    {invoice.deliveryMethod === "PICKUP"
                      ? "Tanggal Pengambilan"
                      : "Tanggal Pengiriman"}
                  </dt>
                  <dd className="font-bold text-[#231B16]">
                    {formatIndonesianDate(invoice.deliveryDate, true)}
                  </dd>
                </div>
                {invoice.deliveryMethod !== "PICKUP" &&
                  invoice.deliveryAddress && (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-[#6B5E55]">Alamat</dt>
                      <dd className="text-right font-medium text-[#231B16]">
                        {invoice.deliveryAddress}
                      </dd>
                    </div>
                  )}
              </dl>

              {/* Itemized List */}
              <div className="mt-4 border-t border-[#E6DFD5] pt-3.5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B5E55]">
                  Rincian Menu
                </p>
                <ul className="space-y-1.5 text-sm">
                  {invoice.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="text-[#231B16]">
                        {item.quantity}x {item.menuNameSnapshot}
                        {item.notes && (
                          <span className="block text-xs italic text-[#6B5E55]">
                            Catatan: {item.notes}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-semibold text-[#7C471E]">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E6DFD5] pt-3.5">
                <span className="text-sm font-bold text-[#231B16]">
                  Total Lunas
                </span>
                <span className="text-[20px] font-extrabold text-[#16A34A]">
                  {formatRupiah(invoice.totalAmount)}
                </span>
              </div>
            </section>

            {/* WhatsApp Confirmation Banner (Screen 4) */}
            <div className="flex items-start gap-3 rounded-2xl border border-[#16A34A]/35 bg-[#DCFCE7]/70 p-4 text-[#14532D]">
              <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
              <p className="text-[13px] font-medium leading-relaxed">
                Bukti pembayaran telah dikirim ke WhatsApp Anda &amp; notifikasi
                pesanan telah diterima Owner Manista Food Bali (+62
                858-0113-2410).
              </p>
            </div>

            {/* Action Buttons */}
            <div className="no-print space-y-2.5 pt-1">
              <Link
                href="/"
                className="flex w-full items-center justify-center rounded-xl bg-[#147221] px-5 py-3.5 text-[15px] font-bold text-white shadow-sm transition hover:bg-[#0f5c1a]"
              >
                Kembali ke Menu
              </Link>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={ownerWaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Hubungi via WA
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#147221] bg-white px-4 py-3 text-sm font-bold text-[#147221] transition hover:bg-[#FAF7F2]"
                >
                  <Printer className="h-4 w-4" />
                  Cetak Struk
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

