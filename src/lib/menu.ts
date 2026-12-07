import "server-only";
import { db } from "./db";
import type { MenuData, MenuDeal, MenuProduct, PublicBranch, PublicSettings } from "./types";

function inWindow(start: Date | null, end: Date | null, now: Date) {
  if (start && start > now) return false;
  if (end && end < now) return false;
  return true;
}

/**
 * Loads the live, customer-visible menu. Inactive items, disabled categories and
 * expired or not-yet-started promotions are filtered out here, so anything that
 * relies on this data (display and server-side pricing) sees the same rules.
 */
export async function getMenuData(now = new Date()): Promise<MenuData> {
  const [categories, products, deals] = await Promise.all([
    db.category.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.product.findMany({
      where: { active: true, category: { active: true } },
      include: { options: { where: { active: true }, orderBy: [{ sortOrder: "asc" }, { price: "asc" }] } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    db.deal.findMany({
      where: { active: true },
      include: { items: { include: { product: { include: { category: true } } } } },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    }),
  ]);

  const liveDeals = deals.filter((d) => inWindow(d.startsAt, d.endsAt, now));

  const bogoByProduct = new Map<string, (typeof liveDeals)[number]>();
  for (const d of liveDeals) {
    if (d.type !== "BOGO" || d.items.length === 0) continue;
    const target = d.items[0].productId;
    if (!bogoByProduct.has(target)) bogoByProduct.set(target, d);
  }

  const menuProducts: MenuProduct[] = products.map((p) => {
    const promoLive =
      p.promoActive && p.promoPrice != null && p.price != null && inWindow(p.promoStartsAt, p.promoEndsAt, now);
    const bogo = bogoByProduct.get(p.id);
    const sellable = p.options.length > 0 || p.price != null;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      price: p.price,
      promoPrice: promoLive ? p.promoPrice : null,
      promoLabel: promoLive ? p.promoLabel : null,
      badge: p.badge,
      dealNote: p.dealNote,
      ingredients: p.ingredients,
      imageUrl: p.imageUrl,
      modelUrl: p.model3dEnabled ? p.modelUrl : null,
      builtinModel: p.model3dEnabled ? p.builtinModel : "NONE",
      animationEnabled: p.animationEnabled,
      available: p.available,
      featured: p.featured,
      options: p.options.map((o) => ({ id: o.id, name: o.name, description: o.description, price: o.price })),
      bogo:
        bogo && sellable
          ? {
              dealId: bogo.id,
              title: bogo.title,
              badge: bogo.badge,
              buyQuantity: Math.max(1, bogo.buyQuantity),
              freeQuantity: Math.max(1, bogo.freeQuantity),
            }
          : null,
      sellable,
    };
  });
  const productById = new Map(menuProducts.map((p) => [p.id, p]));

  const menuDeals: MenuDeal[] = [];
  for (const d of liveDeals) {
    if (d.items.length === 0) continue;
    const componentsLive = d.items.every((i) => i.product.active && i.product.category.active);
    if (!componentsLive) continue;
    const available = d.items.every((i) => i.product.available);
    let price = d.price;
    if (d.type === "BOGO") {
      const target = productById.get(d.items[0].productId);
      if (!target || !target.sellable) continue;
      price = target.options.length > 0 ? null : target.promoPrice ?? target.price;
    } else if (price == null) {
      continue;
    }
    const allPriced = d.items.every((i) => i.product.price != null);
    const compareAtPrice =
      d.type === "BUNDLE" && allPriced ? d.items.reduce((s, i) => s + (i.product.price ?? 0) * i.quantity, 0) : null;
    menuDeals.push({
      id: d.id,
      slug: d.slug,
      type: d.type,
      title: d.title,
      description: d.description,
      badge: d.badge,
      price,
      compareAtPrice: compareAtPrice && price != null && compareAtPrice > price ? compareAtPrice : null,
      imageUrl: d.imageUrl ?? d.items[0].product.imageUrl,
      categoryId: d.categoryId,
      featured: d.featured,
      endsAt: d.endsAt ? d.endsAt.toISOString() : null,
      items: d.items.map((i) => ({ productId: i.productId, name: i.product.name, quantity: i.quantity })),
      available,
      buyQuantity: d.buyQuantity,
      freeQuantity: d.freeQuantity,
    });
  }

  return {
    categories: categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      builtinModel: c.builtinModel,
    })),
    products: menuProducts,
    deals: menuDeals,
  };
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const s =
    (await db.siteSettings.findUnique({ where: { id: 1 } })) ??
    (await db.siteSettings.create({ data: { id: 1 } }));
  return {
    siteName: s.siteName,
    tagline: s.tagline,
    logoUrl: s.logoUrl,
    heroHeading: s.heroHeading,
    heroDescription: s.heroDescription,
    contactPhone: s.contactPhone,
    whatsappNumber: s.whatsappNumber,
    email: s.email,
    facebookUrl: s.facebookUrl,
    instagramUrl: s.instagramUrl,
    tiktokUrl: s.tiktokUrl,
    youtubeUrl: s.youtubeUrl,
    promoBannerActive: s.promoBannerActive,
    promoBannerText: s.promoBannerText,
    promoBannerLink: s.promoBannerLink,
    mode3dEnabled: s.mode3dEnabled,
    modeNormalEnabled: s.modeNormalEnabled,
    footerText: s.footerText,
    operatingHours: s.operatingHours,
    acceptingOrders: s.acceptingOrders,
    deliveryEnabled: s.deliveryEnabled,
    takeawayEnabled: s.takeawayEnabled,
    deliveryFee: s.deliveryFee,
    freeDeliveryMinimum: s.freeDeliveryMinimum,
    minimumOrderAmount: s.minimumOrderAmount,
    deliveryNote: s.deliveryNote,
    burgerProductId: s.burgerProductId,
    rollProductId: s.rollProductId,
  };
}

export async function getPublicBranches(): Promise<PublicBranch[]> {
  const branches = await db.branch.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return branches.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: b.name,
    address: b.address,
    area: b.area,
    city: b.city,
    phone: b.phone,
    whatsapp: b.whatsapp,
    hours: b.hours,
    hoursVerified: b.hoursVerified,
    mapUrl: b.mapUrl,
    acceptingOrders: b.acceptingOrders,
    deliveryAvailable: b.deliveryAvailable,
    takeawayAvailable: b.takeawayAvailable,
  }));
}

export async function getSiteData() {
  const [menu, settings, branches] = await Promise.all([getMenuData(), getPublicSettings(), getPublicBranches()]);
  return { menu, settings, branches };
}
