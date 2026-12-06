"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("jastipmoccabali@gmail.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Email atau password salah.");
        setLoading(false);
        return;
      }

      router.replace("/admin/menu");
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghubungi server.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-3xl border border-[#E6DFD5] bg-white p-7 sm:p-8 shadow-sm">
        {/* Official Brand Logo (Screen 5) */}
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/images/logo-manista-food.png"
            alt="Logo Manista Food Bali"
            className="mb-3 h-20 w-auto object-contain"
          />
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#147221]">
            MANISTA FOOD BALI
          </p>
          <h1 className="mt-1 text-[24px] font-bold text-[#231B16]">
            Owner Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6B5E55]">
            Masuk untuk mengelola menu &amp; pesanan
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-[13px] font-semibold text-[#231B16]"
            >
              Email / Username
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5E55]" />
              <input
                id="email"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jastipmoccabali@gmail.com"
                className="w-full rounded-xl border border-[#E6DFD5] bg-white py-3 pl-10 pr-4 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-[13px] font-semibold text-[#147221]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#147221]" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password..."
                className="w-full rounded-xl border border-[#E6DFD5] bg-white py-3 pl-10 pr-11 text-sm text-[#231B16] placeholder-[#6B5E55] outline-none transition focus:border-[#147221] focus:ring-2 focus:ring-[#147221]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Tampilkan atau sembunyikan password"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B5E55] hover:text-[#231B16]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#147221] px-5 py-3.5 text-[15px] font-bold text-white shadow-xs transition hover:bg-[#0f5c1a] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memverifikasi...
              </>
            ) : (
              "Masuk"
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-xs text-[#6B5E55]">
            Akses khusus pengelola Manista Food Bali
          </p>
          <p className="mt-2 rounded-lg bg-[#FAF7F2] px-3 py-2 text-[11px] text-[#6B5E55]">
            Akun default lokal:{" "}
            <strong className="text-[#231B16]">jastipmoccabali@gmail.com</strong>{" "}
            / <strong className="text-[#231B16]">manista2026</strong>
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-xs font-semibold text-[#147221] hover:underline"
          >
            ← Kembali ke Halaman Menu Customer
          </Link>
        </div>
      </div>
    </div>
  );
}

