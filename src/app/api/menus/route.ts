import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category")?.trim() || "";
    const query = searchParams.get("q")?.trim().toLowerCase() || "";

    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    const menus = await prisma.menu.findMany({
      where: {
        category: {
          isActive: true,
          ...(categorySlug && categorySlug !== "semua"
            ? { slug: categorySlug }
            : {}),
        },
      },
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: [
        { isAvailable: "desc" },
        { isBestSeller: "desc" },
        { createdAt: "asc" },
      ],
    });

    const filtered = query
      ? menus.filter(
          (m) =>
            m.name.toLowerCase().includes(query) ||
            m.description.toLowerCase().includes(query) ||
            m.category.name.toLowerCase().includes(query)
        )
      : menus;

    return NextResponse.json({
      categories,
      menus: filtered,
    });
  } catch (err) {
    console.error("GET /api/menus error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar menu." },
      { status: 500 }
    );
  }
}

