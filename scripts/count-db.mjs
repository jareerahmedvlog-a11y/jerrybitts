import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
try {
  const [categories, products, deals, branches, admins, orders, settings] = await Promise.all([
    p.category.count(),
    p.product.count(),
    p.deal.count(),
    p.branch.count(),
    p.adminUser.count(),
    p.order.count(),
    p.siteSettings.count(),
  ]);
  console.log({ categories, products, deals, branches, admins, orders, settings });
} finally {
  await p.$disconnect();
}
