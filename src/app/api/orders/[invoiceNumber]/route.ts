import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ invoiceNumber: string }> }
) {
  try {
    const { invoiceNumber } = await context.params;

    let invoice = await prisma.invoice.findUnique({
      where: { invoiceNumber },
      include: {
        items: true,
        waLogs: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice tidak ditemukan." },
        { status: 404 }
      );
    }

    // Auto-expire if past expiredAt while still PENDING
    if (
      invoice.paymentStatus === "PENDING" &&
      invoice.expiredAt &&
      invoice.expiredAt.getTime() < Date.now()
    ) {
      invoice = await prisma.invoice.update({
        where: { id: invoice.id },
        data: { paymentStatus: "EXPIRED" },
        include: {
          items: true,
          waLogs: { orderBy: { createdAt: "desc" } },
        },
      });
    }

    // Generate clean scannable QRIS payload representation for UI
    const qrisPayload = `00020101021226580014ID.MAYAR.WWW0118936009143MANISTA0215${invoice.invoiceNumber}5303360540${invoice.totalAmount}5802ID5917MANISTA FOOD BALI6008DENPASAR6304ABCD`;
    const qrisDataUrl = await QRCode.toDataURL(qrisPayload, {
      width: 240,
      margin: 2,
      color: {
        dark: "#231B16",
        light: "#FFFFFF",
      },
    });

    const isLiveMayar = Boolean(process.env.MAYAR_API_KEY?.trim());

    return NextResponse.json({
      invoice,
      qrisDataUrl,
      isLiveMayar,
    });
  } catch (err) {
    console.error("GET /api/orders/[invoiceNumber] error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil detail invoice." },
      { status: 500 }
    );
  }
}

