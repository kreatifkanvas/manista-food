import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { getWitaDateString } from "@/lib/format";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim().toUpperCase() || "ALL";
    const deliveryDate = searchParams.get("deliveryDate")?.trim() || "";
    const query = searchParams.get("q")?.trim().toLowerCase() || "";

    // Expire overdue pending invoices
    await prisma.invoice.updateMany({
      where: {
        paymentStatus: "PENDING",
        expiredAt: { lt: new Date() },
      },
      data: { paymentStatus: "EXPIRED" },
    });

    const [allInvoices, activeMenusCount] = await Promise.all([
      prisma.invoice.findMany({
        include: {
          items: true,
          waLogs: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.menu.count({ where: { isAvailable: true } }),
    ]);

    const todayWita = getWitaDateString(0);
    const tomorrowWita = getWitaDateString(1);

    const tomorrowOrdersCount = allInvoices.filter(
      (inv) => inv.deliveryDate === tomorrowWita && inv.paymentStatus === "PAID"
    ).length;

    const todayOrdersCount = allInvoices.filter(
      (inv) => inv.createdAt.toISOString().slice(0, 10) === todayWita
    ).length;

    const totalPaidRevenue = allInvoices
      .filter((inv) => inv.paymentStatus === "PAID")
      .reduce((sum, inv) => sum + inv.totalAmount, 0);

    const pendingCount = allInvoices.filter(
      (inv) => inv.paymentStatus === "PENDING"
    ).length;

    const filtered = allInvoices.filter((inv) => {
      if (status !== "ALL" && inv.paymentStatus !== status) return false;
      if (deliveryDate && inv.deliveryDate !== deliveryDate) return false;
      if (query) {
        const hit =
          inv.invoiceNumber.toLowerCase().includes(query) ||
          inv.customerName.toLowerCase().includes(query) ||
          inv.customerPhone.toLowerCase().includes(query);
        if (!hit) return false;
      }
      return true;
    });

    return NextResponse.json({
      stats: {
        tomorrowOrdersCount,
        tomorrowDate: tomorrowWita,
        todayOrdersCount,
        totalPaidRevenue,
        pendingCount,
        activeMenusCount,
      },
      invoices: filtered,
    });
  } catch (err) {
    console.error("GET /api/admin/invoices error:", err);
    return NextResponse.json(
      { error: "Gagal memuat data invoice." },
      { status: 500 }
    );
  }
}

