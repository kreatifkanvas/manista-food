"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Printer,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import {
  formatIndonesianDate,
  formatPhoneDisplay,
  formatRupiah,
  getWaMeUrl,
  isTomorrowWita,
} from "@/lib/format";

interface InvoiceItem {
  id: string;
  menuNameSnapshot: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes?: string | null;
}

interface WaLog {
  id: string;
  recipientType: string;
  recipientPhone: string;
  message: string;
  provider: string;
  status: string;
  createdAt: string;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryMethod?: string;
  deliveryDate: string;
  deliveryAddress: string;
  totalAmount: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  mayarPaymentId: string | null;
  paymentMethod: string | null;
  waStatus: string;
  waNotifiedAt: string | null;
  createdAt: string;
  items: InvoiceItem[];
  waLogs: WaLog[];
}

interface InvoiceStats {
  tomorrowOrdersCount: number;
  tomorrowDate: string;
  todayOrdersCount: number;
  totalPaidRevenue: number;
  pendingCount: number;
  activeMenusCount: number;
}

const FULFILLMENT_LABELS: Record<string, string> = {
  NEW: "Menunggu Diproses",
  PROCESSING: "Sedang Dimasak",
  DELIVERED: "Sedang Dikirim",
  COMPLETED: "Selesai",
};

const PAGE_SIZE = 5;

export default function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [stats, setStats] = useState<InvoiceStats>({
    tomorrowOrdersCount: 0,
    tomorrowDate: "",
    todayOrdersCount: 0,
    totalPaidRevenue: 0,
    pendingCount: 0,
    activeMenusCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(
    null
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resendingWa, setResendingWa] = useState(false);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (dateFilter) params.set("deliveryDate", dateFilter);
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/admin/invoices?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
        if (data.stats) setStats(data.stats);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFilter, search]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const totalPages = Math.max(1, Math.ceil(invoices.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => invoices.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [invoices, safePage]
  );

  async function handleUpdateFulfillment(
    invoiceId: string,
    fulfillmentStatus: string
  ) {
    setUpdatingId(invoiceId);
    try {
      const res = await fetch(`/api/admin/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fulfillmentStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedInvoice(data.invoice);
        await loadInvoices();
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleResendWa(invoiceId: string) {
    setResendingWa(true);
    try {
      const res = await fetch(`/api/admin/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resend_wa" }),
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedInvoice(data.invoice);
        await loadInvoices();
      }
    } finally {
      setResendingWa(false);
    }
  }

  function renderStatusBadge(status: string) {
    if (status === "PAID") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-bold text-[#147221]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
          Lunas
        </span>
      );
    }
    if (status === "PENDING") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-bold text-[#92400E]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F2A852]" />
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-bold text-[#DC2626]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
        {status === "EXPIRED" ? "Expired" : "Dibatalkan"}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row + Filters (Screen 8) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#231B16]">
            Data Invoice &amp; Pengiriman
          </h1>
          <p className="mt-0.5 text-sm text-[#6B5E55]">
            Pantau status pembayaran Mayar, notifikasi WA, &amp; jadwal kirim
            H-1
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-48 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E55]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="No. invoice / nama..."
              className="w-full rounded-xl border border-[#E6DFD5] bg-white py-2 pl-9 pr-3 text-xs text-[#231B16] outline-none focus:border-[#147221]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E6DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#231B16] outline-none focus:border-[#147221]"
          >
            <option value="ALL">Status Mayar: Semua</option>
            <option value="PAID">Lunas (Paid)</option>
            <option value="PENDING">Menunggu Bayar (Pending)</option>
            <option value="EXPIRED">Kedaluwarsa (Expired)</option>
          </select>

          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#6B5E55]" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[#E6DFD5] bg-white py-2 pl-8 pr-3 text-xs font-semibold text-[#231B16] outline-none focus:border-[#147221]"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="ml-1.5 text-xs font-semibold text-[#DC2626] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3 KPI Cards (Screen 8) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            if (stats.tomorrowDate) {
              setDateFilter(
                dateFilter === stats.tomorrowDate ? "" : stats.tomorrowDate
              );
              setPage(1);
            }
          }}
          className={`rounded-2xl border p-5 text-left shadow-xs transition ${
            dateFilter === stats.tomorrowDate && stats.tomorrowDate
              ? "border-2 border-[#7C471E] bg-[#FEF3C7]/40"
              : "border-[#E6DFD5] bg-white hover:border-[#F2A852]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B5E55]">
              Pesanan Kirim Besok (H-1)
            </span>
            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
              Prioritas H-1
            </span>
          </div>
          <p className="mt-3 text-[30px] font-extrabold text-[#7C471E]">
            {stats.tomorrowOrdersCount}
          </p>
          <p className="mt-1 text-xs text-[#6B5E55]">
            Jadwal pengiriman{" "}
            {stats.tomorrowDate
              ? formatIndonesianDate(stats.tomorrowDate, false)
              : "Besok"}{" "}
            (klik untuk filter)
          </p>
        </button>

        <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B5E55]">
              Total Pemasukan Lunas
            </span>
            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#147221]">
              Mayar Lunas
            </span>
          </div>
          <p className="mt-3 text-[28px] font-extrabold text-[#147221]">
            {formatRupiah(stats.totalPaidRevenue)}
          </p>
          <p className="mt-1 text-xs text-[#6B5E55]">
            Pembayaran terverifikasi otomatis • {stats.activeMenusCount} menu
            aktif
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B5E55]">
              Menunggu Pembayaran
            </span>
            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
              Pending
            </span>
          </div>
          <p className="mt-3 text-[30px] font-extrabold text-[#231B16]">
            {stats.pendingCount}
          </p>
          <p className="mt-1 text-xs text-[#6B5E55]">
            Invoice aktif belum dibayar
          </p>
        </div>
      </div>

      {/* Invoice Table (Screen 8) */}
      <div className="overflow-hidden rounded-2xl border border-[#E6DFD5] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead>
              <tr className="border-b border-[#E6DFD5] bg-[#FAF7F2]/80 text-[11px] font-bold uppercase tracking-wider text-[#6B5E55]">
                <th className="px-5 py-3.5">No. Invoice</th>
                <th className="px-4 py-3.5">Nama Customer</th>
                <th className="px-4 py-3.5">Tgl Pengiriman</th>
                <th className="px-4 py-3.5">Total</th>
                <th className="px-4 py-3.5">Status Mayar</th>
                <th className="px-4 py-3.5">Notifikasi WA</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5]/70 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#147221]" />
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-[#6B5E55]">
                    Tidak ada invoice yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                paged.map((inv) => {
                  const isH1 = isTomorrowWita(inv.deliveryDate);
                  return (
                    <tr
                      key={inv.id}
                      className="transition hover:bg-[#FAF7F2]/50"
                    >
                      <td className="px-5 py-4 font-bold text-[#231B16]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-bold text-[#231B16]">
                          {inv.customerName}
                        </p>
                        <p className="text-xs text-[#6B5E55]">
                          {FULFILLMENT_LABELS[inv.fulfillmentStatus] ||
                            inv.fulfillmentStatus}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`font-semibold ${
                            isH1 ? "text-[#7C471E]" : "text-[#231B16]"
                          }`}
                        >
                          {formatIndonesianDate(inv.deliveryDate, false)}
                          {isH1 && " (H-1)"}
                        </span>
                        <span className="mt-1 block text-[11px] font-semibold text-[#6B5E55]">
                          {inv.deliveryMethod === "PICKUP"
                            ? "Ambil Sendiri"
                            : "Dikirim"}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-bold text-[#231B16]">
                        {formatRupiah(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-4">
                        {renderStatusBadge(inv.paymentStatus)}
                      </td>
                      <td className="px-4 py-4">
                        {inv.waStatus === "SENT" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16A34A]">
                            <Check className="h-3.5 w-3.5" />
                            Terkirim
                          </span>
                        ) : inv.waStatus === "FAILED" ? (
                          <span className="text-xs font-bold text-[#DC2626]">
                            Gagal
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B5E55]">
                            <Clock className="h-3.5 w-3.5" />
                            Menunggu
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="rounded-lg border border-[#147221] bg-white px-3 py-1.5 text-xs font-bold text-[#147221] transition hover:bg-[#147221] hover:text-white"
                          >
                            Detail
                          </button>
                          <Link
                            href={`/admin/invoices/${inv.invoiceNumber}/print`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#231B16] transition hover:border-[#231B16]"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Cetak
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD5] px-5 py-3.5 text-xs text-[#6B5E55]">
          <p>
            Menampilkan{" "}
            {invoices.length === 0
              ? "0"
              : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safePage * PAGE_SIZE,
                  invoices.length
                )}`}{" "}
            dari {invoices.length} invoice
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

      {/* Modal Detail Invoice (PRD 4D) */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231B16]/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6DFD5] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between border-b border-[#E6DFD5] pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-bold text-[#231B16]">
                    {selectedInvoice.invoiceNumber}
                  </h2>
                  {renderStatusBadge(selectedInvoice.paymentStatus)}
                </div>
                <p className="mt-1 text-xs text-[#6B5E55]">
                  ID Transaksi Mayar:{" "}
                  <code className="font-mono">
                    {selectedInvoice.mayarPaymentId || "—"}
                  </code>{" "}
                  {selectedInvoice.paymentMethod &&
                    `• ${selectedInvoice.paymentMethod}`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF7F2] text-[#6B5E55]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Customer & Delivery Details */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] p-4 sm:grid-cols-2">
              <div className="space-y-1 text-xs">
                <p className="font-bold uppercase tracking-wider text-[#6B5E55]">
                  Customer
                </p>
                <p className="text-sm font-bold text-[#231B16]">
                  {selectedInvoice.customerName}
                </p>
                <p className="text-[#231B16]">
                  WA: {formatPhoneDisplay(selectedInvoice.customerPhone)}
                </p>
                {selectedInvoice.customerEmail && (
                  <p className="text-[#6B5E55]">
                    {selectedInvoice.customerEmail}
                  </p>
                )}
                <a
                  href={getWaMeUrl(
                    selectedInvoice.customerPhone,
                    `Halo Kak ${selectedInvoice.customerName}, mengenai pesanan ${selectedInvoice.invoiceNumber} dari Manista Food Bali...`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Hubungi via WA
                </a>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold uppercase tracking-wider text-[#6B5E55]">
                  {selectedInvoice.deliveryMethod === "PICKUP"
                    ? "Jadwal Pengambilan"
                    : "Jadwal & Alamat Pengiriman"}
                </p>
                <span className="inline-block rounded-full bg-white border border-[#E6DFD5] px-2.5 py-0.5 text-[11px] font-bold text-[#147221]">
                  {selectedInvoice.deliveryMethod === "PICKUP"
                    ? "Ambil Sendiri"
                    : "Dikirim"}
                </span>
                <p className="text-sm font-bold text-[#7C471E]">
                  {formatIndonesianDate(selectedInvoice.deliveryDate, true)}
                </p>
                {selectedInvoice.deliveryMethod !== "PICKUP" &&
                  selectedInvoice.deliveryAddress && (
                    <p className="flex items-start gap-1.5 leading-relaxed text-[#231B16]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147221]" />
                      {selectedInvoice.deliveryAddress}
                    </p>
                  )}
              </div>
            </div>

            {/* Operational Fulfillment Status (PRD 4D) */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
                Status Operasional Dapur
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries(FULFILLMENT_LABELS).map(([key, label]) => {
                  const active = selectedInvoice.fulfillmentStatus === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={updatingId === selectedInvoice.id}
                      onClick={() =>
                        handleUpdateFulfillment(selectedInvoice.id, key)
                      }
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        active
                          ? "border-[#147221] bg-[#147221] text-white"
                          : "border-[#E6DFD5] bg-white text-[#231B16] hover:border-[#147221]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Itemized Order */}
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
                Rincian Menu Dipesan
              </p>
              <div className="divide-y divide-[#E6DFD5]/70 rounded-xl border border-[#E6DFD5]">
                {selectedInvoice.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-[#231B16]">
                        {item.quantity}x {item.menuNameSnapshot}
                      </p>
                      <p className="text-xs text-[#6B5E55]">
                        @ {formatRupiah(item.unitPrice)}
                      </p>
                      {item.notes && (
                        <p className="mt-0.5 text-xs italic text-[#7C471E]">
                          Catatan: {item.notes}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-[#7C471E]">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between bg-[#FAF7F2] px-4 py-3">
                  <span className="text-sm font-bold text-[#231B16]">
                    Total Pembayaran
                  </span>
                  <span className="text-lg font-extrabold text-[#147221]">
                    {formatRupiah(selectedInvoice.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* WhatsApp Notification Logs */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6B5E55]">
                  Riwayat Notifikasi WhatsApp Otomatis
                </p>
                {selectedInvoice.paymentStatus === "PAID" && (
                  <button
                    type="button"
                    disabled={resendingWa}
                    onClick={() => handleResendWa(selectedInvoice.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#147221] px-2.5 py-1 text-xs font-bold text-[#147221] hover:bg-[#147221] hover:text-white transition"
                  >
                    {resendingWa ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <Send className="h-3 w-3" />
                    )}
                    Kirim Ulang WA
                  </button>
                )}
              </div>

              {selectedInvoice.waLogs.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E6DFD5] p-3 text-xs text-[#6B5E55]">
                  Belum ada log notifikasi WhatsApp untuk invoice ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedInvoice.waLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-[#231B16]">
                          Ke {log.recipientType === "OWNER" ? "Owner" : "Customer"}{" "}
                          ({formatPhoneDisplay(log.recipientPhone)})
                        </span>
                        <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] text-[#147221]">
                          {log.status} • {log.provider}
                        </span>
                      </div>
                      <pre className="mt-1.5 whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[#6B5E55]">
                        {log.message}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2.5 border-t border-[#E6DFD5] pt-4">
              <Link
                href={`/admin/invoices/${selectedInvoice.invoiceNumber}/print`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#147221] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0f5c1a]"
              >
                <Printer className="h-4 w-4" />
                Cetak / Simpan PDF
              </Link>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-xl border border-[#E6DFD5] px-4 py-2.5 text-sm font-semibold text-[#6B5E55]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

