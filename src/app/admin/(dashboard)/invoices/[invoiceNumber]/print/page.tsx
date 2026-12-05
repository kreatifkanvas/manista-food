"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, Printer } from "lucide-react";
import {
  formatIndonesianDate,
  formatPhoneDisplay,
  formatRupiah,
} from "@/lib/format";

interface PrintableInvoice {
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryMethod?: string;
  deliveryDate: string;
  deliveryAddress: string;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod: string | null;
  createdAt: string;
  items: {
    id: string;
    menuNameSnapshot: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
    notes?: string | null;
  }[];
}

export default function PrintInvoicePage() {
  const params = useParams<{ invoiceNumber: string }>();
  const [invoice, setInvoice] = useState<PrintableInvoice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${params.invoiceNumber}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data?.invoice) setInvoice(data.invoice);
      })
      .finally(() => setLoading(false));
  }, [params.invoiceNumber]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-7 w-7 animate-spin text-[#147221]" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="py-20 text-center text-sm font-bold text-[#231B16]">
        Invoice tidak ditemukan.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="no-print mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#147221] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#0f5c1a]"
        >
          <Printer className="h-4 w-4" />
          Cetak / Simpan PDF
        </button>
      </div>

      <div className="rounded-2xl border border-[#E6DFD5] bg-white p-8 shadow-xs">
        {/* Header with Official Logo */}
        <div className="flex items-start justify-between border-b border-[#E6DFD5] pb-6">
          <div className="flex items-center gap-4">
            <img
              src="/images/logo-manista-food.png"
              alt="Logo Manista Food Bali"
              className="h-16 w-auto object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-[#147221]">
                Manista Food Bali
              </h1>
              <p className="text-xs text-[#6B5E55]">Fresh Homemade Bali</p>
              <p className="text-xs text-[#6B5E55]">
                WhatsApp: +62 858-0113-2410
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
              INVOICE PESANAN
            </p>
            <p className="mt-1 text-base font-extrabold text-[#231B16]">
              {invoice.invoiceNumber}
            </p>
            <span
              className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${
                invoice.paymentStatus === "PAID"
                  ? "bg-[#DCFCE7] text-[#147221]"
                  : "bg-[#FEF3C7] text-[#92400E]"
              }`}
            >
              {invoice.paymentStatus === "PAID" ? "LUNAS (MAYAR)" : invoice.paymentStatus}
            </span>
          </div>
        </div>

        {/* Customer & Delivery Info */}
        <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
              Kepada
            </p>
            <p className="mt-1 font-bold text-[#231B16]">
              {invoice.customerName}
            </p>
            <p className="text-xs text-[#231B16]">
              {formatPhoneDisplay(invoice.customerPhone)}
            </p>
            {invoice.customerEmail && (
              <p className="text-xs text-[#6B5E55]">{invoice.customerEmail}</p>
            )}
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
              {invoice.deliveryMethod === "PICKUP"
                ? "Jadwal Pengambilan"
                : "Jadwal & Alamat Pengiriman"}
            </p>
            <p className="mt-1 text-xs font-bold text-[#147221]">
              Metode:{" "}
              {invoice.deliveryMethod === "PICKUP"
                ? "Ambil Sendiri"
                : "Dikirim"}
            </p>
            <p className="mt-0.5 font-bold text-[#7C471E]">
              {formatIndonesianDate(invoice.deliveryDate, true)}
            </p>
            {invoice.deliveryMethod !== "PICKUP" && invoice.deliveryAddress && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#231B16]">
                {invoice.deliveryAddress}
              </p>
            )}
          </div>
        </div>

        {/* Items Table */}
        <table className="mt-7 w-full text-left text-sm">
          <thead>
            <tr className="border-y border-[#E6DFD5] bg-[#FAF7F2] text-xs font-bold uppercase text-[#6B5E55]">
              <th className="py-2.5 pl-3">Menu</th>
              <th className="py-2.5 text-center">Qty</th>
              <th className="py-2.5 text-right">Harga</th>
              <th className="py-2.5 pr-3 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6DFD5]/70">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pl-3">
                  <p className="font-semibold text-[#231B16]">
                    {item.menuNameSnapshot}
                  </p>
                  {item.notes && (
                    <p className="text-xs italic text-[#6B5E55]">
                      Catatan: {item.notes}
                    </p>
                  )}
                </td>
                <td className="py-3 text-center font-medium">
                  {item.quantity}
                </td>
                <td className="py-3 text-right text-[#6B5E55]">
                  {formatRupiah(item.unitPrice)}
                </td>
                <td className="py-3 pr-3 text-right font-bold text-[#231B16]">
                  {formatRupiah(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 flex items-center justify-between border-t-2 border-[#147221] pt-4">
          <span className="text-base font-bold text-[#231B16]">
            Total Pembayaran
          </span>
          <span className="text-2xl font-extrabold text-[#147221]">
            {formatRupiah(invoice.totalAmount)}
          </span>
        </div>

        <p className="mt-8 border-t border-[#E6DFD5] pt-4 text-center text-xs text-[#6B5E55]">
          Terima kasih telah memesan di Manista Food Bali — Fresh Homemade Bali.
        </p>
      </div>
    </div>
  );
}

