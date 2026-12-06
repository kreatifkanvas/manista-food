import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function formatDateOffset(offsetDays: number): string {
  const now = new Date();
  const wita = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  wita.setUTCDate(wita.getUTCDate() + offsetDays);
  return wita.toISOString().slice(0, 10);
}

async function main() {
  console.log("Seeding database Manista Food Bali...");

  // 1. Seed Owner Admin
  const passwordHash = await bcrypt.hash("manista2026", 10);
  await prisma.admin.upsert({
    where: { email: "jastipmoccabali@gmail.com" },
    update: {},
    create: {
      name: "Owner Manista Food Bali",
      email: "jastipmoccabali@gmail.com",
      passwordHash,
    },
  });

  // 2. Seed Categories
  const categoriesData = [
    { name: "Pastel & Jajanan", slug: "pastel-jajanan", sortOrder: 1 },
    { name: "Paket Box", slug: "paket-box", sortOrder: 2 },
    { name: "Sambal", slug: "sambal", sortOrder: 3 },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: cat,
    });
    categories[cat.slug] = created.id;
  }

  // 3. Seed Menus
  const existingMenus = await prisma.menu.count();
  if (existingMenus === 0) {
    const menus = await Promise.all([
      prisma.menu.create({
        data: {
          categoryId: categories["pastel-jajanan"],
          name: "Pastel Ayam Sayur Isi 10",
          description: "Kulit renyah gurih, isian ayam suwir & sayur wortel kentang fresh.",
          price: 45000,
          imageUrl: "/images/menu-pastel.jpg",
          isAvailable: true,
          isBestSeller: true,
        },
      }),
      prisma.menu.create({
        data: {
          categoryId: categories["pastel-jajanan"],
          name: "Risoles Mayo Spesial Isi 10",
          description: "Smoked beef premium, telur rebus & saus mayo creamy homemade.",
          price: 45000,
          imageUrl: "/images/menu-risoles.jpg",
          isAvailable: true,
          isBestSeller: true,
        },
      }),
      prisma.menu.create({
        data: {
          categoryId: categories["paket-box"],
          name: "Paket Snack Box Bali",
          description: "Isi 3 jajanan pasar pilihan fresh + air mineral, cocok untuk rapat & acara.",
          price: 35000,
          imageUrl: "/images/menu-snackbox.jpg",
          isAvailable: true,
          isBestSeller: false,
        },
      }),
      prisma.menu.create({
        data: {
          categoryId: categories["sambal"],
          name: "Sambal Matah Homemade 200ml",
          description: "Bawang merah segar, serai, cabai rawit & minyak kelapa murni khas Bali.",
          price: 32000,
          imageUrl: "/images/menu-sambal.jpg",
          isAvailable: true,
          isBestSeller: true,
        },
      }),
      prisma.menu.create({
        data: {
          categoryId: categories["pastel-jajanan"],
          name: "Kue Lumpur Kentang Isi 8",
          description: "Lembut, wangi pandan alami & topping kismis manis pilihan.",
          price: 40000,
          imageUrl: "/images/menu-kuelumpur.jpg",
          isAvailable: false,
          isBestSeller: false,
        },
      }),
      prisma.menu.create({
        data: {
          categoryId: categories["paket-box"],
          name: "Paket Hampers Pastel & Sambal",
          description: "1 Box Pastel Ayam Isi 10 + 1 Botol Sambal Matah 200ml dengan pita cantik.",
          price: 75000,
          imageUrl: "/images/menu-pastel.jpg",
          isAvailable: true,
          isBestSeller: false,
        },
      }),
    ]);

    // 4. Seed Sample Customers & Invoices for Owner Dashboard showcase
    const tomorrow = formatDateOffset(1);
    const dayAfter = formatDateOffset(2);
    const inThreeDays = formatDateOffset(3);

    const cust1 = await prisma.customer.upsert({
      where: { phone: "6281238901122" },
      update: {},
      create: {
        name: "Made Ayu Lestari",
        phone: "6281238901122",
        email: "made.ayu@gmail.com",
        lastAddress: "Jl. Tukad Yeh Aya No. 45, Renon, Denpasar Selatan, Bali",
      },
    });

    const cust2 = await prisma.customer.upsert({
      where: { phone: "6281355418890" },
      update: {},
      create: {
        name: "I Ketut Wirawan",
        phone: "6281355418890",
        email: "ketut.w@yahoo.com",
        lastAddress: "Jl. Sunset Road No. 88, Seminyak, Kuta, Badung, Bali",
      },
    });

    const cust3 = await prisma.customer.upsert({
      where: { phone: "6281999204411" },
      update: {},
      create: {
        name: "Ni Luh Putu Sari",
        phone: "6281999204411",
        email: "putu.sari@gmail.com",
        lastAddress: "Jl. Raya Ubud No. 12, Gianyar, Bali (seberang Puri Ubud)",
      },
    });

    const cust4 = await prisma.customer.upsert({
      where: { phone: "6285737006215" },
      update: {},
      create: {
        name: "Komang Aditya",
        phone: "6285737006215",
        email: "komang.adit@mail.id",
        lastAddress: "Jl. Bypass Ngurah Rai No. 110, Sanur, Denpasar, Bali",
      },
    });

    const cust5 = await prisma.customer.upsert({
      where: { phone: "6281139887731" },
      update: {},
      create: {
        name: "Dewi Kartika",
        phone: "6281139887731",
        email: "dewi.k@gmail.com",
        lastAddress: "Perum Dalung Permai Blok G No. 7, Kuta Utara, Badung, Bali",
      },
    });

    const dateCompact = formatDateOffset(0).replace(/-/g, "").slice(2);

    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-MFB-${dateCompact}-01`,
        customerId: cust1.id,
        customerName: cust1.name,
        customerPhone: cust1.phone,
        customerEmail: cust1.email,
        deliveryDate: tomorrow,
        deliveryAddress: cust1.lastAddress,
        totalAmount: 90000,
        paymentStatus: "PAID",
        fulfillmentStatus: "PROCESSING",
        mayarPaymentId: "mayar-sim-001",
        paymentMethod: "QRIS",
        waNotifiedAt: new Date(),
        waStatus: "SENT",
        items: {
          create: [
            {
              menuId: menus[0].id,
              menuNameSnapshot: menus[0].name,
              unitPrice: menus[0].price,
              quantity: 1,
              subtotal: 45000,
              notes: "Cabai rawit dipisah",
            },
            {
              menuId: menus[1].id,
              menuNameSnapshot: menus[1].name,
              unitPrice: menus[1].price,
              quantity: 1,
              subtotal: 45000,
            },
          ],
        },
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-MFB-${dateCompact}-02`,
        customerId: cust2.id,
        customerName: cust2.name,
        customerPhone: cust2.phone,
        customerEmail: cust2.email,
        deliveryDate: tomorrow,
        deliveryAddress: cust2.lastAddress,
        totalAmount: 210000,
        paymentStatus: "PAID",
        fulfillmentStatus: "NEW",
        mayarPaymentId: "mayar-sim-002",
        paymentMethod: "Virtual Account BCA",
        waNotifiedAt: new Date(),
        waStatus: "SENT",
        items: {
          create: [
            {
              menuId: menus[2].id,
              menuNameSnapshot: menus[2].name,
              unitPrice: menus[2].price,
              quantity: 6,
              subtotal: 210000,
              notes: "Untuk rapat kantor jam 09.00 WITA",
            },
          ],
        },
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-MFB-${dateCompact}-03`,
        customerId: cust3.id,
        customerName: cust3.name,
        customerPhone: cust3.phone,
        customerEmail: cust3.email,
        deliveryDate: dayAfter,
        deliveryAddress: cust3.lastAddress,
        totalAmount: 175000,
        paymentStatus: "PENDING",
        fulfillmentStatus: "NEW",
        mayarPaymentId: "mayar-sim-003",
        expiredAt: new Date(Date.now() + 15 * 60 * 1000),
        waStatus: "PENDING",
        items: {
          create: [
            {
              menuId: menus[2].id,
              menuNameSnapshot: menus[2].name,
              unitPrice: menus[2].price,
              quantity: 5,
              subtotal: 175000,
            },
          ],
        },
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-MFB-${dateCompact}-04`,
        customerId: cust4.id,
        customerName: cust4.name,
        customerPhone: cust4.phone,
        customerEmail: cust4.email,
        deliveryDate: dayAfter,
        deliveryAddress: cust4.lastAddress,
        totalAmount: 135000,
        paymentStatus: "PAID",
        fulfillmentStatus: "COMPLETED",
        mayarPaymentId: "mayar-sim-004",
        paymentMethod: "GoPay",
        waNotifiedAt: new Date(),
        waStatus: "SENT",
        items: {
          create: [
            {
              menuId: menus[0].id,
              menuNameSnapshot: menus[0].name,
              unitPrice: menus[0].price,
              quantity: 3,
              subtotal: 135000,
            },
          ],
        },
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-MFB-${dateCompact}-05`,
        customerId: cust5.id,
        customerName: cust5.name,
        customerPhone: cust5.phone,
        customerEmail: cust5.email,
        deliveryDate: inThreeDays,
        deliveryAddress: cust5.lastAddress,
        totalAmount: 90000,
        paymentStatus: "EXPIRED",
        fulfillmentStatus: "NEW",
        mayarPaymentId: "mayar-sim-005",
        expiredAt: new Date(Date.now() - 60 * 60 * 1000),
        waStatus: "PENDING",
        items: {
          create: [
            {
              menuId: menus[1].id,
              menuNameSnapshot: menus[1].name,
              unitPrice: menus[1].price,
              quantity: 2,
              subtotal: 90000,
            },
          ],
        },
      },
    });

    // Repeat order for cust1 so repeat-order KPI reflects realistically
    await prisma.invoice.create({
      data: {
        invoiceNumber: `INV-MFB-PREV-01`,
        customerId: cust1.id,
        customerName: cust1.name,
        customerPhone: cust1.phone,
        customerEmail: cust1.email,
        deliveryDate: formatDateOffset(-2),
        deliveryAddress: cust1.lastAddress,
        totalAmount: 122000,
        paymentStatus: "PAID",
        fulfillmentStatus: "COMPLETED",
        mayarPaymentId: "mayar-sim-prev01",
        paymentMethod: "QRIS",
        waNotifiedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        waStatus: "SENT",
        items: {
          create: [
            {
              menuId: menus[0].id,
              menuNameSnapshot: menus[0].name,
              unitPrice: menus[0].price,
              quantity: 2,
              subtotal: 90000,
            },
            {
              menuId: menus[3].id,
              menuNameSnapshot: menus[3].name,
              unitPrice: menus[3].price,
              quantity: 1,
              subtotal: 32000,
            },
          ],
        },
      },
    });
  }

  console.log("Seeding selesai!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
