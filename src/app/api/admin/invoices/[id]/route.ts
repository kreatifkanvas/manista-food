import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sendOrderPaidNotifications } from "@/lib/whatsapp";

const VALID_FULFILLMENT = ["NEW", "PROCESSING", "DELIVERED", "COMPLETED"];
const VALID_PAYMENT = ["PENDING", "PAID", "EXPIRED", "CANCELLED"];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    if (body?.action === "resend_wa") {
      const result = await sendOrderPaidNotifications(id, true);
      const updated = await prisma.invoice.findUnique({
        where: { id },
        include: { items: true, waLogs: { orderBy: { createdAt: "desc" } } },
      });
      return NextResponse.json({ invoice: updated, waResult: result });
    }

    const updateData: {
      fulfillmentStatus?: string;
      paymentStatus?: string;
    } = {};

    if (
      typeof body?.fulfillmentStatus === "string" &&
      VALID_FULFILLMENT.includes(body.fulfillmentStatus)
    ) {
      updateData.fulfillmentStatus = body.fulfillmentStatus;
    }

    if (
      typeof body?.paymentStatus === "string" &&
      VALID_PAYMENT.includes(body.paymentStatus)
    ) {
      updateData.paymentStatus = body.paymentStatus;
    }

    const invoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
      include: { items: true, waLogs: { orderBy: { createdAt: "desc" } } },
    });

    if (updateData.paymentStatus === "PAID" && !invoice.waNotifiedAt) {
      await sendOrderPaidNotifications(invoice.id);
    }

    const refreshed = await prisma.invoice.findUnique({
      where: { id },
      include: { items: true, waLogs: { orderBy: { createdAt: "desc" } } },
    });

    return NextResponse.json({ invoice: refreshed });
  } catch (err) {
    console.error("PATCH /api/admin/invoices/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui invoice." },
      { status: 500 }
    );
  }
}

