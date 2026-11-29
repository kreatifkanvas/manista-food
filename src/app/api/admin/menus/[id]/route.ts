import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const updateMenuSchema = z.object({
  name: z.string().trim().min(2).optional(),
  categoryId: z.string().min(1).optional(),
  description: z.string().trim().min(3).optional(),
  price: z.coerce.number().int().min(1000).optional(),
  imageUrl: z.string().trim().optional(),
  isAvailable: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
});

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
    const parsed = updateMenuSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data update tidak valid" },
        { status: 400 }
      );
    }

    const menu = await prisma.menu.update({
      where: { id },
      data: parsed.data,
      include: { category: true },
    });

    return NextResponse.json({ menu });
  } catch (err) {
    console.error("PATCH /api/admin/menus/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui menu." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    await prisma.menu.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/menus/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus menu." },
      { status: 500 }
    );
  }
}

