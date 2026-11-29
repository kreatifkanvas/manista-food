import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim().toLowerCase() || "";

    const customers = await prisma.customer.findMany({
      include: {
        invoices: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            totalAmount: true,
            paymentStatus: true,
            createdAt: true,
            deliveryDate: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const enriched = customers.map((c) => {
      const paidInvoices = c.invoices.filter((i) => i.paymentStatus === "PAID");
      const totalOrders = c.invoices.length;
      const paidOrders = paidInvoices.length;
      const totalSpend = paidInvoices.reduce((sum, i) => sum + i.totalAmount, 0);
      const lastOrderAt = c.invoices[0]?.createdAt ?? c.createdAt;
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        lastAddress: c.lastAddress,
        totalOrders,
        paidOrders,
        totalSpend,
        lastOrderAt,
        createdAt: c.createdAt,
      };
    });

    const totalCustomers = enriched.length;
    const newThisMonth = enriched.filter(
      (c) => new Date(c.createdAt) >= startOfMonth
    ).length;
    const repeatCustomers = enriched.filter((c) => c.totalOrders > 1).length;
    const repeatRate =
      totalCustomers > 0
        ? Math.round((repeatCustomers / totalCustomers) * 100)
        : 0;

    const filtered = query
      ? enriched.filter(
          (c) =>
            c.name.toLowerCase().includes(query) ||
            c.phone.toLowerCase().includes(query) ||
            (c.email && c.email.toLowerCase().includes(query))
        )
      : enriched;

    return NextResponse.json({
      stats: {
        totalCustomers,
        newThisMonth,
        repeatCustomers,
        repeatRate,
      },
      customers: filtered,
    });
  } catch (err) {
    console.error("GET /api/admin/customers error:", err);
    return NextResponse.json(
      { error: "Gagal memuat data customer." },
      { status: 500 }
    );
  }
}

