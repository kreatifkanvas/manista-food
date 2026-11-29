import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter"),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Nama kategori tidak valid" },
        { status: 400 }
      );
    }

    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const count = await prisma.category.count();
    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug: `${slug}-${count + 1}`,
        sortOrder: count + 1,
      },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/categories error:", err);
    return NextResponse.json(
      { error: "Gagal menambah kategori baru." },
      { status: 500 }
    );
  }
}

