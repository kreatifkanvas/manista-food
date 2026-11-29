import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOrderPaidNotifications } from "@/lib/whatsapp";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ invoiceNumber: string }> }
) {
  try {
    const { invoiceNumber } = await context.params;
    const body = await req.json().catch(() => ({}));
    const paymentMethod =
      typeof body?.paymentMethod === "string" && body.paymentMethod.trim()
        ? body.paymentMethod.trim()
        : "QRIS (Mayar Sandbox)";

    const invoice = await prisma.invoice.findUnique({
      where: { invoiceNumber },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice tidak ditemukan." },
        { status: 404 }
      );
    }

    if (invoice.paymentStatus === "EXPIRED") {
      return NextResponse.json(
        { error: "Batas waktu pembayaran invoice ini sudah habis." },
        { status: 400 }
      );
    }

    if (invoice.paymentStatus !== "PAID") {
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          paymentStatus: "PAID",
          paymentMethod,
        },
      });
    }

    const waResult = await sendOrderPaidNotifications(invoice.id);

    const updated = await prisma.invoice.findUnique({
      where: { id: invoice.id },
      include: { items: true, waLogs: true },
    });

    return NextResponse.json({
      ok: true,
      invoice: updated,
      whatsapp: waResult,
    });
  } catch (err) {
    console.error("POST simulate-pay error:", err);
    return NextResponse.json(
      { error: "Gagal memproses simulasi pembayaran." },
      { status: 500 }
    );
  }
}

