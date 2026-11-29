import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getWitaDateString,
  isValidIndonesianPhone,
  normalizeIndonesianPhone,
} from "@/lib/format";
import { createMayarInvoice } from "@/lib/mayar";

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter"),
  customerPhone: z
    .string()
    .trim()
    .refine(isValidIndonesianPhone, "Format No. HP / WhatsApp Indonesia tidak valid (contoh: 0812xxxxxxxx)"),
  customerEmail: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .optional()
    .or(z.literal("")),
  deliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal pengiriman tidak valid"),
  deliveryAddress: z
    .string()
    .trim()
    .min(6, "Alamat pengiriman di area Bali wajib diisi dengan lengkap"),
  items: z
    .array(
      z.object({
        menuId: z.string().min(1),
        quantity: z.number().int().min(1).max(200),
        notes: z.string().trim().max(200).optional(),
      })
    )
    .min(1, "Keranjang pesanan tidak boleh kosong"),
});

async function generateInvoiceNumber(): Promise<string> {
  const todayCompact = getWitaDateString(0).replace(/-/g, "").slice(2);
  const prefix = `INV-MFB-${todayCompact}-`;
  const countToday = await prisma.invoice.count({
    where: {
      invoiceNumber: {
        startsWith: prefix,
      },
    },
  });
  const seq = String(countToday + 1).padStart(2, "0");
  return `${prefix}${seq}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data pemesanan tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const todayWita = getWitaDateString(0);
    if (data.deliveryDate < todayWita) {
      return NextResponse.json(
        { error: "Tanggal pengiriman tidak boleh di masa lalu." },
        { status: 400 }
      );
    }

    const menuIds = data.items.map((i) => i.menuId);
    const dbMenus = await prisma.menu.findMany({
      where: { id: { in: menuIds } },
    });

    const menuMap = new Map(dbMenus.map((m) => [m.id, m]));
    let totalAmount = 0;

    const preparedItems: {
      menuId: string;
      menuNameSnapshot: string;
      unitPrice: number;
      quantity: number;
      subtotal: number;
      notes?: string;
    }[] = [];

    for (const reqItem of data.items) {
      const menu = menuMap.get(reqItem.menuId);
      if (!menu) {
        return NextResponse.json(
          { error: "Salah satu menu yang dipilih tidak ditemukan." },
          { status: 400 }
        );
      }
      if (!menu.isAvailable) {
        return NextResponse.json(
          { error: `Maaf, stok "${menu.name}" saat ini sedang habis.` },
          { status: 400 }
        );
      }
      const subtotal = menu.price * reqItem.quantity;
      totalAmount += subtotal;
      preparedItems.push({
        menuId: menu.id,
        menuNameSnapshot: menu.name,
        unitPrice: menu.price,
        quantity: reqItem.quantity,
        subtotal,
        notes: reqItem.notes || undefined,
      });
    }

    const normalizedPhone = normalizeIndonesianPhone(data.customerPhone);
    const emailClean = data.customerEmail ? data.customerEmail : null;

    // Upsert Customer by normalized WhatsApp number
    const customer = await prisma.customer.upsert({
      where: { phone: normalizedPhone },
      update: {
        name: data.customerName,
        ...(emailClean ? { email: emailClean } : {}),
        lastAddress: data.deliveryAddress,
      },
      create: {
        name: data.customerName,
        phone: normalizedPhone,
        email: emailClean,
        lastAddress: data.deliveryAddress,
      },
    });

    const invoiceNumber = await generateInvoiceNumber();
    const expiredAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      req.nextUrl.origin;

    const mayarResult = await createMayarInvoice({
      invoiceNumber,
      customerName: data.customerName,
      customerPhone: normalizedPhone,
      customerEmail: emailClean,
      totalAmount,
      description: `Pesanan Manista Food Bali (${invoiceNumber}) — Kirim ${data.deliveryDate}`,
      items: preparedItems.map((i) => ({
        name: i.menuNameSnapshot,
        quantity: i.quantity,
        rate: i.unitPrice,
      })),
      redirectUrl: `${origin}/payment/${invoiceNumber}/success`,
      expiredAt,
    });

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        customerId: customer.id,
        customerName: data.customerName,
        customerPhone: normalizedPhone,
        customerEmail: emailClean,
        deliveryDate: data.deliveryDate,
        deliveryAddress: data.deliveryAddress,
        totalAmount,
        paymentStatus: "PENDING",
        fulfillmentStatus: "NEW",
        mayarPaymentId: mayarResult.mayarPaymentId,
        mayarPaymentUrl: mayarResult.mayarPaymentUrl,
        expiredAt,
        items: {
          create: preparedItems,
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json(
      {
        invoiceNumber: invoice.invoiceNumber,
        mode: mayarResult.mode,
        paymentUrl: mayarResult.mayarPaymentUrl,
        invoice,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat membuat pesanan.",
      },
      { status: 500 }
    );
  }
}

