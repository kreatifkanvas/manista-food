import { prisma } from "./prisma";
import {
  formatIndonesianDate,
  formatPhoneDisplay,
  formatRupiah,
  normalizeIndonesianPhone,
} from "./format";

const OWNER_WA =
  process.env.OWNER_WHATSAPP_NUMBER || "6285801132410";

interface SendWaResult {
  status: "SENT" | "FAILED" | "SIMULATED";
  provider: string;
  responseRaw: string;
}

async function sendWhatsAppMessage(
  toPhone: string,
  message: string
): Promise<SendWaResult> {
  const provider = (process.env.WA_PROVIDER || "simulation").toLowerCase();
  const normalizedPhone = normalizeIndonesianPhone(toPhone);

  try {
    if (provider === "fonnte" && process.env.FONNTE_TOKEN) {
      const res = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: process.env.FONNTE_TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          target: normalizedPhone,
          message,
          countryCode: "62",
        }),
      });
      const text = await res.text();
      return {
        status: res.ok ? "SENT" : "FAILED",
        provider: "fonnte",
        responseRaw: text,
      };
    }

    if (
      provider === "wablas" &&
      process.env.WABLAS_BASE_URL &&
      process.env.WABLAS_TOKEN
    ) {
      const url = `${process.env.WABLAS_BASE_URL.replace(/\/$/, "")}/api/send-message`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: process.env.WABLAS_TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: normalizedPhone,
          message,
        }),
      });
      const text = await res.text();
      return {
        status: res.ok ? "SENT" : "FAILED",
        provider: "wablas",
        responseRaw: text,
      };
    }

    if (
      provider === "meta" &&
      process.env.META_WA_PHONE_NUMBER_ID &&
      process.env.META_WA_ACCESS_TOKEN
    ) {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${process.env.META_WA_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.META_WA_ACCESS_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: normalizedPhone,
            type: "text",
            text: { body: message },
          }),
        }
      );
      const text = await res.text();
      return {
        status: res.ok ? "SENT" : "FAILED",
        provider: "meta",
        responseRaw: text,
      };
    }

    // Default Simulation Mode (Logs message cleanly to DB & console)
    console.log(
      `\n[WA SIMULATION] -> ${normalizedPhone}\n${message}\n${"-".repeat(48)}`
    );
    return {
      status: "SIMULATED",
      provider: "simulation",
      responseRaw: JSON.stringify({
        ok: true,
        simulated: true,
        to: normalizedPhone,
        timestamp: new Date().toISOString(),
      }),
    };
  } catch (err) {
    return {
      status: "FAILED",
      provider,
      responseRaw: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function sendOrderPaidNotifications(
  invoiceId: string,
  forceResend = false
): Promise<{ skipped: boolean; customerStatus?: string; ownerStatus?: string }> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true },
  });

  if (!invoice) {
    throw new Error("Invoice tidak ditemukan");
  }

  // Idempotency guard (PRD Section 8)
  if (invoice.waNotifiedAt && !forceResend) {
    return { skipped: true };
  }

  const formattedDate = formatIndonesianDate(invoice.deliveryDate, true);
  const isDelivery = invoice.deliveryMethod !== "PICKUP";
  const methodLabel = isDelivery ? "Dikirim" : "Ambil Sendiri";
  const itemLines = invoice.items
    .map(
      (item) =>
        `• ${item.quantity}x ${item.menuNameSnapshot} — ${formatRupiah(item.subtotal)}${item.notes ? ` (Catatan: ${item.notes})` : ""}`
    )
    .join("\n");

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://manistafoodbali.com"
  ).replace(/\/$/, "");

  // 1. Format Pesan Notifikasi ke Owner (+62 858-0113-2410) — PRD Section 5B.1
  const ownerMessage = [
    `*PESANAN BARU LUNAS — MANISTA FOOD BALI*`,
    ``,
    `No. Invoice: *${invoice.invoiceNumber}*`,
    `Status: *LUNAS (Mayar)*`,
    ``,
    `*Data Customer:*`,
    `• Nama: ${invoice.customerName}`,
    `• WA: ${formatPhoneDisplay(invoice.customerPhone)}`,
    `• Metode: *${methodLabel}*`,
    `• ${isDelivery ? "Tgl Pengiriman" : "Tgl Pengambilan"}: *${formattedDate}*`,
    ...(isDelivery && invoice.deliveryAddress
      ? [`• Alamat: ${invoice.deliveryAddress}`]
      : []),
    ``,
    `*Detail Pesanan:*`,
    itemLines,
    ``,
    `*Total Dibayar: ${formatRupiah(invoice.totalAmount)}*`,
    ``,
    `Lihat detail di Dashboard Admin:`,
    `${appUrl}/admin/invoices`,
  ].join("\n");

  // 2. Format Pesan Bukti Pembayaran ke Customer — PRD Section 5B.2
  const customerMessage = [
    `Halo *${invoice.customerName}*, terima kasih telah memesan di *Manista Food Bali*! 🌿🥟`,
    ``,
    `Pembayaran Anda telah kami terima.`,
    ``,
    `No. Invoice: *${invoice.invoiceNumber}*`,
    `Metode: *${methodLabel}*`,
    `${isDelivery ? "Jadwal Pengiriman" : "Jadwal Pengambilan"}: *${formattedDate}*`,
    ...(isDelivery && invoice.deliveryAddress
      ? [`Alamat: ${invoice.deliveryAddress}`]
      : []),
    ``,
    `*Ringkasan Pesanan:*`,
    itemLines,
    ``,
    `*Total Pembayaran: ${formatRupiah(invoice.totalAmount)} (LUNAS)*`,
    ``,
    `Jika ada pertanyaan terkait pengiriman, silakan balas pesan ini atau hubungi kami di +62 858-0113-2410.`,
  ].join("\n");

  const [ownerResult, customerResult] = await Promise.all([
    sendWhatsAppMessage(OWNER_WA, ownerMessage),
    sendWhatsAppMessage(invoice.customerPhone, customerMessage),
  ]);

  await prisma.whatsappLog.createMany({
    data: [
      {
        invoiceId: invoice.id,
        recipientType: "OWNER",
        recipientPhone: normalizeIndonesianPhone(OWNER_WA),
        message: ownerMessage,
        provider: ownerResult.provider,
        status: ownerResult.status,
        responseRaw: ownerResult.responseRaw,
      },
      {
        invoiceId: invoice.id,
        recipientType: "CUSTOMER",
        recipientPhone: normalizeIndonesianPhone(invoice.customerPhone),
        message: customerMessage,
        provider: customerResult.provider,
        status: customerResult.status,
        responseRaw: customerResult.responseRaw,
      },
    ],
  });

  const overallSuccess =
    ownerResult.status !== "FAILED" && customerResult.status !== "FAILED";

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      waNotifiedAt: overallSuccess ? new Date() : invoice.waNotifiedAt,
      waStatus: overallSuccess ? "SENT" : "FAILED",
    },
  });

  return {
    skipped: false,
    ownerStatus: ownerResult.status,
    customerStatus: customerResult.status,
  };
}

