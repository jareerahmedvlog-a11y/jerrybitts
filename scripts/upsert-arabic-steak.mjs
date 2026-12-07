import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const steaks = await prisma.category.upsert({
    where: { slug: "steaks" },
    update: {},
    create: {
      slug: "steaks",
      name: "Steaks",
      tagline: "Premium cuts.",
      description: "Signature steaks served in Normal mode with photography — no 3D scene.",
      builtinModel: "NONE",
      sortOrder: 5,
      active: true,
    },
  });

  const product = await prisma.product.upsert({
    where: { slug: "arabic-steak" },
    update: {
      name: "Arabic Steak",
      description: "Premium Arabic-style grilled steak — a signature cut served hot off the grill.",
      categoryId: steaks.id,
      price: 200_000,
      badge: "Signature",
      ingredients: ["Beef steak", "Arabic spices", "Herbs", "Grilled sides"],
      imageUrl: "/images/food/arabic-steak.webp",
      builtinModel: "NONE",
      model3dEnabled: false,
      animationEnabled: false,
      featured: true,
      available: true,
      active: true,
      sortOrder: 1,
      adminNote: "Normal-mode only (no 3D). Price confirmed by owner at Rs. 200,000.",
    },
    create: {
      slug: "arabic-steak",
      name: "Arabic Steak",
      description: "Premium Arabic-style grilled steak — a signature cut served hot off the grill.",
      categoryId: steaks.id,
      price: 200_000,
      badge: "Signature",
      ingredients: ["Beef steak", "Arabic spices", "Herbs", "Grilled sides"],
      imageUrl: "/images/food/arabic-steak.webp",
      builtinModel: "NONE",
      model3dEnabled: false,
      animationEnabled: false,
      featured: true,
      available: true,
      active: true,
      sortOrder: 1,
      adminNote: "Normal-mode only (no 3D). Price confirmed by owner at Rs. 200,000.",
    },
  });

  console.log({ category: steaks.slug, product: product.slug, price: product.price, model3dEnabled: product.model3dEnabled });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
