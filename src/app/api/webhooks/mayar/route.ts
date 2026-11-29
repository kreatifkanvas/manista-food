import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOrderPaidNotifications } from "@/lib/whatsapp";

/**
 * Mayar Webhook Receiver (/api/webhooks/mayar)
 * Handles `payment.received` and `PAID` status updates idempotently.
 */
export async function POST(req: NextRequest) {
  try {
    const configuredSecret = process.env.MAYAR_WEBHOOK_SECRET?.trim();
    if (configuredSecret) {
      const incomingToken =
        req.headers.get("x-callback-token") ||
        req.headers.get("x-mayar-signature") ||
        req.nextUrl.searchParams.get("token");

      if (incomingToken && incomingToken !== configuredSecret) {
        return NextResponse.json(
          { error: "Invalid webhook token" },
          { status: 401 }
        );
      }
    }

    const payload = await req.json();
    const event = String(payload?.event || "").toLowerCase();
    const data = payload?.data || payload;
    const status = String(data?.status || "").toLowerCase();

    const isPaidEvent =
      event === "payment.received" ||
      status === "paid" ||
      status === "success" ||
      status === "settled";

    const mayarInvoiceId =
      data?.invoiceId || data?.id || data?.transactionId || null;
    const extraInvoiceNumber =
      data?.extraData?.invoiceNumber || data?.invoiceNumber || null;

    if (!mayarInvoiceId && !extraInvoiceNumber) {
      return NextResponse.json(
        { error: "Payload webhook tidak menyertakan referensi invoice." },
        { status: 400 }
      );
    }

    const invoice = await prisma.invoice.findFirst({
      where: {
        OR: [
          ...(extraInvoiceNumber
            ? [{ invoiceNumber: String(extraInvoiceNumber) }]
            : []),
          ...(mayarInvoiceId ? [{ mayarPaymentId: String(mayarInvoiceId) }] : []),
        ],
      },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice tidak ditemukan di sistem." },
        { status: 404 }
      );
    }

    if (isPaidEvent) {
      if (invoice.paymentStatus !== "PAID") {
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: {
            paymentStatus: "PAID",
            paymentMethod: data?.paymentMethod || "Mayar",
          },
        });
      }

      // Idempotent WhatsApp dispatch (checks waNotifiedAt)
      const waResult = await sendOrderPaidNotifications(invoice.id);
      return NextResponse.json({
        received: true,
        invoiceNumber: invoice.invoiceNumber,
        status: "PAID",
        waResult,
      });
    }

    if (status === "expired" && invoice.paymentStatus === "PENDING") {
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { paymentStatus: "EXPIRED" },
      });
    }

    return NextResponse.json({
      received: true,
      invoiceNumber: invoice.invoiceNumber,
      ignoredEvent: event || status,
    });
  } catch (err) {
    console.error("POST /api/webhooks/mayar error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

