/**
 * Initial data for Jerry Bites Express.
 * Safe to run more than once: existing records (matched by slug) are left untouched,
 * so changes made later in the admin panel are never overwritten.
 */
import { PrismaClient, BuiltinModel, DealType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function upsertCategory(data: {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  builtinModel: BuiltinModel;
  sortOrder: number;
}) {
  return prisma.category.upsert({ where: { slug: data.slug }, update: {}, create: data });
}

async function main() {
  const rolls = await upsertCategory({
    slug: "rolls",
    name: "Rolls",
    tagline: "Giant. Golden. Loaded.",
    description: "Our signature giant poori paratha rolls, wrapped hot and packed edge to edge.",
    builtinModel: "ROLL",
    sortOrder: 1,
  });
  const burgers = await upsertCategory({
    slug: "burgers",
    name: "Burgers",
    tagline: "Stacked with intent.",
    description: "Crunchy, saucy, built to be held with both hands.",
    builtinModel: "BURGER",
    sortOrder: 2,
  });
  const pizza = await upsertCategory({
    slug: "pizza",
    name: "Pizza",
    tagline: "Stretch-worthy cheese.",
    description: "Loaded pizzas in three sizes, with Buy One Get One Free listings.",
    builtinModel: "PIZZA",
    sortOrder: 3,
  });
  const bbq = await upsertCategory({
    slug: "bbq-tikka",
    name: "BBQ & Tikka",
    tagline: "Smoke, spice, fire.",
    description: "Charcoal-kissed tikka served with fresh chapati.",
    builtinModel: "TIKKA",
    sortOrder: 4,
  });
  const steaks = await upsertCategory({
    slug: "steaks",
    name: "Steaks",
    tagline: "Premium cuts.",
    description: "Signature steaks served in Normal mode with photography — no 3D scene.",
    builtinModel: "NONE",
    sortOrder: 5,
  });

  const products = [
    {
      slug: "giant-shapater-roll",
      name: "Giant Shapater Roll",
      description: "Giant poori paratha roll, cooked golden on the tawa and wrapped around a generous filling.",
      categoryId: rolls.id,
      price: 600,
      promoPrice: 280,
      promoActive: false,
      promoLabel: "Special Promo",
      ingredients: ["Poori paratha", "Crispy chicken", "Chicken boti", "Seekh kabab", "Mayonnaise", "Chilli sauce", "Onions"],
      imageUrl: "/images/food/shapater-roll.webp",
      builtinModel: "ROLL" as BuiltinModel,
      featured: true,
      sortOrder: 1,
      adminNote:
        "Supplied menu notes mention a Rs. 280 promotional deal. It is stored as the promo price but NOT active. Confirm the offer before enabling it.",
    },
    {
      slug: "chicken-roll",
      name: "Chicken Roll",
      description: "Classic chicken roll with fresh onions and sauces.",
      categoryId: rolls.id,
      price: null,
      ingredients: ["Paratha", "Chicken", "Onions", "Mayonnaise", "Chutney"],
      imageUrl: "/images/food/chicken-roll.webp",
      builtinModel: "ROLL" as BuiltinModel,
      sortOrder: 4,
      adminNote:
        "No single-roll price was supplied, so this item is currently sold only through the 2 Chicken Rolls deal. Add a price to sell it individually.",
    },
    {
      slug: "zinger-burger",
      name: "Zinger Burger",
      description: "Crispy fried chicken fillet, crunchy lettuce and creamy mayo in a soft sesame bun.",
      categoryId: burgers.id,
      price: 350,
      badge: "Promotional Offer",
      ingredients: ["Sesame bun", "Crispy chicken fillet", "Cheese", "Lettuce", "Tomato", "Onion", "Mayonnaise"],
      imageUrl: "/images/food/burger.webp",
      builtinModel: "BURGER" as BuiltinModel,
      featured: true,
      sortOrder: 1,
      adminNote: "Listed at Rs. 350 as a promotional offer. Confirm whether there is a separate regular price.",
    },
    {
      slug: "small-pizza",
      name: "Small Pizza",
      description: "Loaded small pizza with chicken, onions, peppers and plenty of cheese.",
      categoryId: pizza.id,
      price: null,
      ingredients: ["Hand-stretched dough", "Pizza sauce", "Mozzarella", "Chicken tikka", "Onions", "Capsicum"],
      imageUrl: "/images/food/pizza.webp",
      builtinModel: "PIZZA" as BuiltinModel,
      sortOrder: 1,
      adminNote:
        "Supplied notes list both a Rs. 350 promo price and a Rs. 600 Buy One Get One Free listing. They are kept as two separate options - please verify both.",
      options: [
        { name: "Single - Promo Price", description: "One small pizza at the promotional price.", price: 350, sortOrder: 1 },
        { name: "Buy One Get One Free", description: "Two small pizzas (one free).", price: 600, sortOrder: 2 },
      ],
    },
    {
      slug: "regular-pizza",
      name: "Regular Pizza",
      description: "Regular-size loaded pizza with chicken, onions, peppers and stretchy mozzarella.",
      categoryId: pizza.id,
      price: 1100,
      ingredients: ["Hand-stretched dough", "Pizza sauce", "Mozzarella", "Chicken tikka", "Onions", "Capsicum"],
      imageUrl: "/images/food/pizza.webp",
      builtinModel: "PIZZA" as BuiltinModel,
      featured: true,
      sortOrder: 2,
    },
    {
      slug: "large-pizza",
      name: "Large Pizza",
      description: "Large loaded pizza for sharing - chicken, onions, peppers and a lot of cheese.",
      categoryId: pizza.id,
      price: 1600,
      ingredients: ["Hand-stretched dough", "Pizza sauce", "Mozzarella", "Chicken tikka", "Onions", "Capsicum"],
      imageUrl: "/images/food/pizza.webp",
      builtinModel: "PIZZA" as BuiltinModel,
      sortOrder: 3,
    },
    {
      slug: "chicken-tikka",
      name: "Chicken Tikka",
      description: "Charcoal-grilled chicken tikka marinated in house spices.",
      categoryId: bbq.id,
      price: null,
      ingredients: ["Chicken", "Tikka masala", "Lemon", "Onions", "Chutney"],
      builtinModel: "TIKKA" as BuiltinModel,
      sortOrder: 1,
      adminNote: "No standalone tikka price was supplied - currently sold through the Tikka + 2 Chapati deal. Upload a photo and add a price if needed.",
    },
    {
      slug: "chapati",
      name: "Chapati",
      description: "Fresh, soft chapati straight off the tawa.",
      categoryId: bbq.id,
      price: null,
      ingredients: ["Whole wheat flour"],
      builtinModel: "NONE" as BuiltinModel,
      sortOrder: 2,
      adminNote: "No standalone chapati price was supplied - currently only included in deals.",
    },
    {
      slug: "arabic-steak",
      name: "Arabic Steak",
      description: "Premium Arabic-style grilled steak — a signature cut served hot off the grill.",
      categoryId: steaks.id,
      price: 200_000,
      badge: "Signature",
      ingredients: ["Beef steak", "Arabic spices", "Herbs", "Grilled sides"],
      imageUrl: "/images/food/arabic-steak.webp",
      builtinModel: "NONE" as BuiltinModel,
      model3dEnabled: false,
      animationEnabled: false,
      featured: true,
      sortOrder: 1,
      adminNote: "Normal-mode only (no 3D). Price confirmed by owner at Rs. 200,000.",
    },
  ];

  const bySlug: Record<string, string> = {};
  for (const p of products) {
    const { options, ...data } = p as typeof p & { options?: { name: string; description: string; price: number; sortOrder: number }[] };
    const existing = await prisma.product.findUnique({ where: { slug: data.slug } });
    const product =
      existing ??
      (await prisma.product.create({
        data: { ...data, options: options ? { create: options } : undefined },
      }));
    bySlug[p.slug] = product.id;
  }

  const deals: {
    slug: string;
    title: string;
    type: DealType;
    badge: string;
    description: string;
    price: number | null;
    imageUrl?: string;
    categoryId: string;
    featured?: boolean;
    sortOrder: number;
    items: { slug: string; quantity: number }[];
  }[] = [
    {
      slug: "2-shapater-rolls",
      title: "2 Shapater Rolls",
      type: "BUNDLE",
      badge: "Roll Deal",
      description: "Two giant poori paratha rolls - one for you, one for whoever is lucky.",
      price: 1000,
      imageUrl: "/images/food/shapater-roll.webp",
      categoryId: rolls.id,
      featured: true,
      sortOrder: 2,
      items: [{ slug: "giant-shapater-roll", quantity: 2 }],
    },
    {
      slug: "3-shapater-rolls",
      title: "3 Shapater Rolls",
      type: "BUNDLE",
      badge: "Squad Deal",
      description: "Three giant rolls for the squad. Group deal.",
      price: 1400,
      imageUrl: "/images/food/shapater-roll.webp",
      categoryId: rolls.id,
      featured: true,
      sortOrder: 3,
      items: [{ slug: "giant-shapater-roll", quantity: 3 }],
    },
    {
      slug: "2-chicken-rolls",
      title: "2 Chicken Rolls",
      type: "BUNDLE",
      badge: "Promotional Offer",
      description: "Two classic chicken rolls at a promotional price.",
      price: 250,
      imageUrl: "/images/food/chicken-roll.webp",
      categoryId: rolls.id,
      sortOrder: 5,
      items: [{ slug: "chicken-roll", quantity: 2 }],
    },
    {
      slug: "tikka-2-chapati",
      title: "1 Tikka + 2 Chapati",
      type: "BUNDLE",
      badge: "Promotional Offer",
      description: "One chicken tikka served with two fresh chapati.",
      price: 350,
      categoryId: bbq.id,
      featured: true,
      sortOrder: 1,
      items: [
        { slug: "chicken-tikka", quantity: 1 },
        { slug: "chapati", quantity: 2 },
      ],
    },
    {
      slug: "regular-pizza-bogo",
      title: "Regular Pizza - Buy One Get One Free",
      type: "BOGO",
      badge: "Buy 1 Get 1 Free",
      description: "Order a Regular Pizza and get a second one free.",
      price: null,
      imageUrl: "/images/food/pizza.webp",
      categoryId: pizza.id,
      featured: true,
      sortOrder: 2,
      items: [{ slug: "regular-pizza", quantity: 1 }],
    },
    {
      slug: "large-pizza-bogo",
      title: "Large Pizza - Buy One Get One Free",
      type: "BOGO",
      badge: "Buy 1 Get 1 Free",
      description: "Order a Large Pizza and get a second one free.",
      price: null,
      imageUrl: "/images/food/pizza.webp",
      categoryId: pizza.id,
      sortOrder: 3,
      items: [{ slug: "large-pizza", quantity: 1 }],
    },
  ];

  for (const d of deals) {
    const existing = await prisma.deal.findUnique({ where: { slug: d.slug } });
    if (existing) continue;
    const { items, ...data } = d;
    await prisma.deal.create({
      data: {
        ...data,
        items: { create: items.map((i) => ({ productId: bySlug[i.slug], quantity: i.quantity })) },
      },
    });
  }

  const branches = [
    {
      slug: "garden-west-shoe-market",
      name: "Garden West - Shoe Market",
      address: "Shop No. 05, Shoe Market, Nishtar Road, Garden West, Saddar, Karachi, Pakistan",
      area: "Garden West, Saddar",
      phone: "+92 335 8193709",
      whatsapp: "+92 335 8193709",
      hours: "Open 24 hours, 7 days a week",
      hoursVerified: false,
      sortOrder: 1,
      adminNote: "Listing says open 24/7 - please verify operating hours and mark them as verified.",
    },
    {
      slug: "fb-area-sharifabad",
      name: "F.B. Area / Sharifabad",
      address: "Plot No. R-551, near Jamia Masjid Al-Safa, F.B. Area Block 1, Sharifabad, Karachi, Pakistan",
      area: "F.B. Area Block 1",
      sortOrder: 2,
      adminNote: "No phone number or hours were supplied. Add them when available.",
    },
    {
      slug: "gulshan-e-iqbal-block-4",
      name: "Gulshan-e-Iqbal Block 4",
      address: "Shop No. 08, Saima Plaza, near Disco Bakery, Gulshan-e-Iqbal, Karachi, Pakistan",
      area: "Gulshan-e-Iqbal",
      phone: "+92 345 3956208",
      sortOrder: 3,
      adminNote: "Hours were not supplied.",
    },
    {
      slug: "maskan",
      name: "Maskan",
      address: "Near Kababjees Bakers, Maskan, Karachi, Pakistan",
      area: "Maskan",
      sortOrder: 4,
      adminNote: "Exact address, phone number and hours were not supplied.",
    },
  ];
  for (const b of branches) {
    await prisma.branch.upsert({ where: { slug: b.slug }, update: {}, create: b });
  }

  await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      contactPhone: "+92 335 8193709",
      whatsappNumber: "+92 335 8193709",
      footerText: "Jerry Bites Express - giant rolls, burgers, pizza and BBQ across Karachi.",
      deliveryNote: "Delivery charges are confirmed by the branch when your order is accepted.",
      burgerProductId: bySlug["zinger-burger"],
      rollProductId: bySlug["giant-shapater-roll"],
    },
  });

  const adminCount = await prisma.adminUser.count();
  if (adminCount === 0) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 10) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 characters) in .env before seeding.");
    }
    await prisma.adminUser.create({
      data: { email, name: "Owner", passwordHash: await bcrypt.hash(password, 12), role: "OWNER" },
    });
    console.log(`Created initial admin user ${email}`);
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
