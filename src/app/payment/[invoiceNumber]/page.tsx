"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryDate: string;
  totalAmount: number;
  paymentStatus: string;
  mayarPaymentUrl: string | null;
  expiredAt: string | null;
}

type PayMethodKey = "qris" | "va" | "ewallet";

export default function PaymentPage() {
  const params = useParams<{ invoiceNumber: string }>();
  const router = useRouter();
  const invoiceNumber = params.invoiceNumber;

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [qrisDataUrl, setQrisDataUrl] = useState<string>("");
  const [isLiveMayar, setIsLiveMayar] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<PayMethodKey>("qris");
  const [selectedBank, setSelectedBank] = useState("BCA");
  const [selectedWallet, setSelectedWallet] = useState("GoPay");
  const [copiedVa, setCopiedVa] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(900);

  const fetchInvoice = useCallback(
    async (silent = false) => {
      if (!silent) setChecking(true);
      try {
        const res = await fetch(`/api/orders/${invoiceNumber}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Invoice tidak ditemukan.");
          return;
        }
        setInvoice(data.invoice);
        setQrisDataUrl(data.qrisDataUrl || "");
        setIsLiveMayar(Boolean(data.isLiveMayar));

        if (data.invoice.paymentStatus === "PAID") {
          router.replace(`/payment/${invoiceNumber}/success`);
          return;
        }

        if (data.invoice.expiredAt) {
          const diff = Math.max(
            0,
            Math.floor(
              (new Date(data.invoice.expiredAt).getTime() - Date.now()) / 1000
            )
          );
          setSecondsLeft(diff);
        }
      } catch {
        setErrorMsg("Gagal memeriksa status pembayaran.");
      } finally {
        setLoading(false);
        setChecking(false);
      }
    },
    [invoiceNumber, router]
  );

  useEffect(() => {
    fetchInvoice(true);
  }, [fetchInvoice]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll status every 6 seconds automatically
  useEffect(() => {
    if (!invoice || invoice.paymentStatus !== "PENDING") return;
    const poller = setInterval(() => {
      fetchInvoice(true);
    }, 6000);
    return () => clearInterval(poller);
  }, [invoice, fetchInvoice]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const vaNumber =
    selectedBank === "BCA"
      ? "3901085801132410"
      : selectedBank === "Mandiri"
        ? "8870885801132410"
        : "8277085801132410";

  async function handleSimulatePaid() {
    setSimulating(true);
    setErrorMsg("");
    const methodLabel =
      selectedMethod === "qris"
        ? "QRIS (Instan)"
        : selectedMethod === "va"
          ? `Virtual Account ${selectedBank}`
          : `E-Wallet ${selectedWallet}`;

    try {
      const res = await fetch(`/api/orders/${invoiceNumber}/simulate-pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod: methodLabel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal simulasi pembayaran.");
        setSimulating(false);
        return;
      }
      router.replace(`/payment/${invoiceNumber}/success`);
    } catch {
      setErrorMsg("Terjadi kesalahan koneksi.");
      setSimulating(false);
    }
  }

  function handleDownloadQris() {
    if (!qrisDataUrl) return;
    const link = document.createElement("a");
    link.href = qrisDataUrl;
    link.download = `QRIS-${invoiceNumber}.png`;
    link.click();
  }

  function handleCopyVa() {
    navigator.clipboard?.writeText(vaNumber);
    setCopiedVa(true);
    setTimeout(() => setCopiedVa(false), 2000);
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-28">
      {/* Header (Screen 3) */}
      <header className="sticky top-0 z-30 border-b border-[#E6DFD5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/checkout"
              aria-label="Kembali"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6DFD5] bg-[#FAF7F2] text-[#231B16] hover:border-[#147221]"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-[18px] font-bold text-[#231B16]">Pembayaran</h1>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1.5 text-xs font-bold text-[#147221]">
            <Lock className="h-3.5 w-3.5" />
            Secured by Mayar
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-5 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#6B5E55]">
            <Loader2 className="h-7 w-7 animate-spin text-[#147221]" />
            <p className="mt-3 text-sm font-medium">
              Menyiapkan halaman pembayaran Mayar...
            </p>
          </div>
        ) : !invoice ? (
          <div className="rounded-2xl border border-[#E6DFD5] bg-white p-8 text-center">
            <p className="font-bold text-[#231B16]">
              {errorMsg || "Invoice tidak ditemukan"}
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-[#147221] px-5 py-2.5 text-sm font-bold text-white"
            >
              Kembali ke Menu
            </Link>
          </div>
        ) : (
          <>
            {/* Bill Summary Card */}
            <section className="rounded-2xl border border-[#E6DFD5] bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#6B5E55]">
                    Total Pembayaran
                  </p>
                  <p className="mt-1 text-[28px] font-extrabold tracking-tight text-[#147221]">
                    {formatRupiah(invoice.totalAmount)}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                    invoice.paymentStatus === "EXPIRED" || secondsLeft === 0
                      ? "border-[#DC2626]/30 bg-[#FEE2E2] text-[#DC2626]"
                      : "border-[#F2A852] bg-[#FEF3C7] text-[#92400E]"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {invoice.paymentStatus === "EXPIRED" || secondsLeft === 0
                    ? "Kedaluwarsa"
                    : `${mins}:${secs}`}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E6DFD5] pt-3.5 text-sm">
                <span className="text-[#6B5E55]">No. Invoice</span>
                <span className="font-bold text-[#231B16]">
                  {invoice.invoiceNumber}
                </span>
              </div>
            </section>

            {/* Live Mayar External Link Notice if configured */}
            {isLiveMayar && invoice.mayarPaymentUrl?.startsWith("http") && (
              <div className="rounded-2xl border border-[#147221]/30 bg-[#DCFCE7]/50 p-4">
                <p className="text-xs font-medium text-[#231B16]">
                  Selesaikan pembayaran langsung melalui halaman resmi Mayar:
                </p>
                <a
                  href={invoice.mayarPaymentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#147221] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0f5c1a]"
                >
                  Buka Halaman Pembayaran Mayar
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}

            {/* Payment Method Selection (Screen 3) */}
            <div>
              <h2 className="mb-3 text-[15px] font-bold text-[#231B16]">
                Pilih Metode Pembayaran
              </h2>

              <div className="space-y-3">
                {/* 1. QRIS Instan */}
                <div
                  className={`rounded-2xl border bg-white transition ${
                    selectedMethod === "qris"
                      ? "border-2 border-[#147221] shadow-xs"
                      : "border-[#E6DFD5]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("qris")}
                    className="flex w-full items-center justify-between p-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          selectedMethod === "qris"
                            ? "border-[#147221]"
                            : "border-[#6B5E55]/40"
                        }`}
                      >
                        {selectedMethod === "qris" && (
                          <span className="h-2.5 w-2.5 rounded-full bg-[#147221]" />
                        )}
                      </span>
                      <span className="text-[15px] font-bold text-[#231B16]">
                        QRIS (Instan)
                      </span>
                    </div>
                    <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#147221]">
                      Direkomendasikan
                    </span>
                  </button>

                  {selectedMethod === "qris" && (
                    <div className="border-t border-[#E6DFD5]/60 px-4 pb-5 pt-4 text-center">
                      <div className="mx-auto inline-block rounded-2xl border border-[#E6DFD5] bg-[#FAF7F2] p-3">
                        {qrisDataUrl ? (
                          <img
                            src={qrisDataUrl}
                            alt="Kode QRIS Mayar Manista Food Bali"
                            className="h-48 w-48 rounded-lg bg-white p-1"
                          />
                        ) : (
                          <div className="flex h-48 w-48 items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-[#147221]" />
                          </div>
                        )}
                      </div>
                      <p className="mt-3 text-xs text-[#6B5E55]">
                        Scan menggunakan aplikasi perbankan atau e-wallet
                      </p>
                      <button
                        type="button"
                        onClick={handleDownloadQris}
                        className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#147221] bg-white px-4 py-2 text-xs font-bold text-[#147221] transition hover:bg-[#147221] hover:text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Unduh QRIS
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Transfer Bank / Virtual Account */}
                <div
                  className={`rounded-2xl border bg-white transition ${
                    selectedMethod === "va"
                      ? "border-2 border-[#147221] shadow-xs"
                      : "border-[#E6DFD5]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("va")}
                    className="flex w-full items-center justify-between p-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Building2 className="h-5 w-5 text-[#7C471E]" />
                      <span className="text-[14px] font-bold text-[#231B16]">
                        Transfer Bank / Virtual Account
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-[#6B5E55] transition ${
                        selectedMethod === "va" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {selectedMethod === "va" && (
                    <div className="border-t border-[#E6DFD5]/60 px-4 pb-4 pt-3 space-y-3">
                      <div className="flex gap-2">
                        {["BCA", "Mandiri", "BNI"].map((bank) => (
                          <button
                            key={bank}
                            type="button"
                            onClick={() => setSelectedBank(bank)}
                            className={`flex-1 rounded-xl border py-2 text-xs font-bold transition ${
                              selectedBank === bank
                                ? "border-[#147221] bg-[#147221] text-white"
                                : "border-[#E6DFD5] bg-[#FAF7F2] text-[#231B16]"
                            }`}
                          >
                            {bank} VA
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-3">
                        <div>
                          <p className="text-[11px] text-[#6B5E55]">
                            Nomor Virtual Account {selectedBank}
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-bold text-[#231B16]">
                            {vaNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyVa}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#147221] bg-white px-2.5 py-1.5 text-xs font-bold text-[#147221]"
                        >
                          {copiedVa ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Salin
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. E-Wallet */}
                <div
                  className={`rounded-2xl border bg-white transition ${
                    selectedMethod === "ewallet"
                      ? "border-2 border-[#147221] shadow-xs"
                      : "border-[#E6DFD5]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMethod("ewallet")}
                    className="flex w-full items-center justify-between p-4 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <Wallet className="h-5 w-5 text-[#7C471E]" />
                      <span className="text-[14px] font-bold text-[#231B16]">
                        E-Wallet (GoPay, OVO, Dana)
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-[#6B5E55] transition ${
                        selectedMethod === "ewallet" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {selectedMethod === "ewallet" && (
                    <div className="border-t border-[#E6DFD5]/60 px-4 pb-4 pt-3">
                      <div className="grid grid-cols-3 gap-2">
                        {["GoPay", "OVO", "DANA"].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setSelectedWallet(w)}
                            className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                              selectedWallet === w
                                ? "border-[#147221] bg-[#147221] text-white"
                                : "border-[#E6DFD5] bg-[#FAF7F2] text-[#231B16]"
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                      <p className="mt-2.5 text-xs text-[#6B5E55]">
                        Pembayaran via <strong>{selectedWallet}</strong> akan
                        terverifikasi otomatis oleh Mayar.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sandbox Simulation Helper (Only shown when MAYAR_API_KEY is not configured) */}
            {!isLiveMayar && invoice.paymentStatus === "PENDING" && (
              <div className="rounded-2xl border border-[#F2A852] bg-[#FEF3C7] p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-[#92400E]">
                      Mode Sandbox Mayar Lokal
                    </p>
                    <p className="mt-0.5 text-xs text-[#92400E]/90">
                      Klik tombol di bawah untuk mensimulasikan callback webhook{" "}
                      <code className="font-mono font-semibold">
                        payment.received
                      </code>{" "}
                      dari Mayar dan memicu notifikasi WhatsApp otomatis ke
                      Customer & Owner (+62 858-0113-2410).
                    </p>
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={handleSimulatePaid}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#147221] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0f5c1a] disabled:opacity-60"
                    >
                      {simulating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Memverifikasi Webhook Mayar...
                        </>
                      ) : (
                        "Simulasi Pembayaran Lunas (Mayar)"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2] px-4 py-3 text-xs font-semibold text-[#DC2626]">
                {errorMsg}
              </div>
            )}
          </>
        )}
      </main>

      {/* Bottom Sticky Button: Cek Status Pembayaran (Screen 3) */}
      {invoice && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6DFD5] bg-white/95 backdrop-blur-md">
          <div className="mx-auto max-w-xl px-4 py-3.5">
            <button
              type="button"
              disabled={checking}
              onClick={() => fetchInvoice(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#147221] bg-white px-5 py-3 text-[15px] font-bold text-[#147221] transition hover:bg-[#147221] hover:text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${checking ? "animate-spin" : ""}`}
              />
              {checking ? "Memeriksa Status..." : "Cek Status Pembayaran"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

