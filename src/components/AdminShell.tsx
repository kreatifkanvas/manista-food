"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FileText,
  LayoutGrid,
  LogOut,
  Menu as MenuIcon,
  Users,
  X,
} from "lucide-react";

interface AdminShellProps {
  adminName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin/menu", label: "Kelola Menu", icon: LayoutGrid },
  { href: "/admin/customers", label: "Data Customer", icon: Users },
  { href: "/admin/invoices", label: "Data Invoice", icon: FileText },
];

export function AdminShell({ adminName, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        {/* Brand Header (Screens 6-8) */}
        <div className="mb-6 flex items-center gap-3 border-b border-[#E6DFD5] pb-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] p-1">
            <img
              src="/images/logo-manista-food.png"
              alt="Logo Manista Food"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-bold text-[#147221]">
              Manista Food Admin
            </p>
            <p className="truncate text-[12px] font-medium text-[#6B5E55]">
              {adminName || "Owner Dashboard"}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[14px] font-semibold transition ${
                  active
                    ? "bg-[#147221] text-white shadow-xs"
                    : "text-[#231B16] hover:bg-[#FAF7F2] hover:text-[#147221]"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-[#E6DFD5] pt-4">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-semibold text-[#6B5E55] transition hover:border-[#147221] hover:text-[#147221]"
          >
            <span>Lihat Toko Customer</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Logout Button (Screens 6-8) */}
      <div className="border-t border-[#E6DFD5] pt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-4 py-2.5 text-sm font-semibold text-[#DC2626] transition hover:border-[#DC2626]/40 hover:bg-[#FEE2E2]/50"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-[#E6DFD5] bg-white lg:fixed lg:inset-y-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#E6DFD5] bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/logo-manista-food.png"
            alt="Manista Food"
            className="h-9 w-9 rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] object-contain p-0.5"
          />
          <span className="text-sm font-bold text-[#147221]">
            Manista Food Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka menu navigasi"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] text-[#231B16]"
        >
          <MenuIcon className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#231B16]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[82vw] shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF7F2] text-[#231B16]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}

