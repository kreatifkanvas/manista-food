"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, MessageCircle, Search } from "lucide-react";
import {
  formatIndonesianDate,
  formatPhoneDisplay,
  formatRupiah,
  getInitials,
  getWaMeUrl,
} from "@/lib/format";

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  lastAddress: string;
  totalOrders: number;
  paidOrders: number;
  totalSpend: number;
  lastOrderAt: string;
}

interface CustomerStats {
  totalCustomers: number;
  newThisMonth: number;
  repeatCustomers: number;
  repeatRate: number;
}

const PAGE_SIZE = 5;

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [stats, setStats] = useState<CustomerStats>({
    totalCustomers: 0,
    newThisMonth: 0,
    repeatCustomers: 0,
    repeatRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/admin/customers", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.customers) setCustomers(data.customers);
        if (data.stats) setStats(data.stats);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        formatPhoneDisplay(c.phone).includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }, [customers, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Header Row (Screen 7) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#231B16]">
            Data Customer
          </h1>
          <p className="mt-0.5 text-sm text-[#6B5E55]">
            Daftar pelanggan terdaftar beserta riwayat belanja &amp; kontak WA
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E55]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau no. WA..."
            className="w-full rounded-xl border border-[#E6DFD5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none focus:border-[#147221]"
          />
        </div>
      </div>

      {/* 3 KPI Overview Cards (Screen 7) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B5E55]">
              Total Customer
            </span>
            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#147221]">
              Aktif
            </span>
          </div>
          <p className="mt-3 text-[30px] font-extrabold text-[#231B16]">
            {stats.totalCustomers}
          </p>
          <p className="mt-1 text-xs text-[#6B5E55]">
            Pelanggan aktif Manista Food Bali
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B5E55]">
              Customer Baru Bulan Ini
            </span>
            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
              {monthLabel}
            </span>
          </div>
          <p className="mt-3 text-[30px] font-extrabold text-[#147221]">
            {stats.newThisMonth}
          </p>
          <p className="mt-1 text-xs text-[#6B5E55]">
            Terdata otomatis saat checkout
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B5E55]">
              Repeat Order
            </span>
            <span className="rounded-full bg-[#FAF7F2] border border-[#E6DFD5] px-2.5 py-0.5 text-[11px] font-bold text-[#7C471E]">
              Loyal
            </span>
          </div>
          <p className="mt-3 text-[30px] font-extrabold text-[#7C471E]">
            {stats.repeatRate}%
          </p>
          <p className="mt-1 text-xs text-[#6B5E55]">
            {stats.repeatCustomers} pelanggan memesan &gt; 1 kali
          </p>
        </div>
      </div>

      {/* Customer Table (Screen 7) */}
      <div className="overflow-hidden rounded-2xl border border-[#E6DFD5] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-[#E6DFD5] bg-[#FAF7F2]/80 text-[11px] font-bold uppercase tracking-wider text-[#6B5E55]">
                <th className="px-5 py-3.5">Nama Customer</th>
                <th className="px-4 py-3.5">No. WhatsApp</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Total Pesanan</th>
                <th className="px-4 py-3.5">Total Belanja</th>
                <th className="px-5 py-3.5">Terakhir Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5]/70 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#147221]" />
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6B5E55]">
                    Tidak ada data customer ditemukan.
                  </td>
                </tr>
              ) : (
                paged.map((c) => (
                  <tr
                    key={c.id}
                    className="transition hover:bg-[#FAF7F2]/50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-xs font-bold text-[#147221]">
                          {getInitials(c.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#231B16]">{c.name}</p>
                          {c.lastAddress && (
                            <p className="line-clamp-1 max-w-[200px] text-[11px] text-[#6B5E55]">
                              {c.lastAddress}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium text-[#231B16]">
                          {formatPhoneDisplay(c.phone)}
                        </span>
                        <a
                          href={getWaMeUrl(
                            c.phone,
                            `Halo Kak ${c.name}, kami dari Manista Food Bali...`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-3 w-3" />
                          Chat WA
                        </a>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[#6B5E55]">
                      {c.email || "—"}
                    </td>
                    <td className="px-4 py-4 font-bold text-[#231B16]">
                      {c.totalOrders} Pesanan
                    </td>
                    <td className="px-4 py-4 font-bold text-[#7C471E]">
                      {formatRupiah(c.totalSpend)}
                    </td>
                    <td className="px-5 py-4 text-[#6B5E55]">
                      {formatIndonesianDate(
                        new Date(c.lastOrderAt).toISOString().slice(0, 10),
                        false
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6DFD5] px-5 py-3.5 text-xs text-[#6B5E55]">
          <p>
            Menampilkan{" "}
            {filtered.length === 0
              ? "0"
              : `${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safePage * PAGE_SIZE,
                  filtered.length
                )}`}{" "}
            dari {filtered.length} customer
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
    </div>
  );
}

