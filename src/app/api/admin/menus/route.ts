import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const createMenuSchema = z.object({
  name: z.string().trim().min(2, "Nama menu wajib diisi"),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  description: z.string().trim().min(3, "Deskripsi singkat wajib diisi"),
  price: z.coerce.number().int().min(1000, "Harga minimal Rp 1.000"),
  imageUrl: z.string().trim().optional().default("/images/menu-pastel.jpg"),
  isAvailable: z.boolean().optional().default(true),
  isBestSeller: z.boolean().optional().default(false),
});

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q")?.trim().toLowerCase() || "";

  const [categories, menus] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.menu.findMany({
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const filtered = query
    ? menus.filter(
        (m) =>
          m.name.toLowerCase().includes(query) ||
          m.description.toLowerCase().includes(query) ||
          m.category.name.toLowerCase().includes(query)
      )
    : menus;

  return NextResponse.json({ categories, menus: filtered });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createMenuSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data menu tidak valid" },
        { status: 400 }
      );
    }

    const menu = await prisma.menu.create({
      data: {
        name: parsed.data.name,
        categoryId: parsed.data.categoryId,
        description: parsed.data.description,
        price: parsed.data.price,
        imageUrl: parsed.data.imageUrl || "/images/menu-pastel.jpg",
        isAvailable: parsed.data.isAvailable,
        isBestSeller: parsed.data.isBestSeller,
      },
      include: { category: true },
    });

    return NextResponse.json({ menu }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/menus error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan menu baru." },
      { status: 500 }
    );
  }
}

