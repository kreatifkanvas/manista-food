import React from "react";
import { prisma } from "@/lib/prisma";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, menus] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        sortOrder: true,
      },
    }),
    prisma.menu.findMany({
      where: {
        category: { isActive: true },
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: [
        { isAvailable: "desc" },
        { isBestSeller: "desc" },
        { createdAt: "asc" },
      ],
    }),
  ]);

  return <StorefrontClient initialCategories={categories} initialMenus={menus} />;
}

