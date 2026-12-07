// Pure pricing logic shared by the browser (instant feedback) and the server
// (authoritative totals). The server always recomputes from fresh database data.
import type { MenuData, MenuDeal, MenuProduct, Quote, QuoteLine, SelectionLine } from "./types";

export const MAX_LINE_QUANTITY = 20;
export const MAX_LINES = 30;

export function productLineKey(productId: string, optionId?: string | null) {
  return `p:${productId}:${optionId ?? ""}`;
}

export function dealLineKey(dealId: string) {
  return `d:${dealId}`;
}

/** The price a customer pays for one unit of a product (or one of its options). */
export function productUnitPrice(product: MenuProduct, optionId?: string | null) {
  if (product.options.length > 0) {
    const option = product.options.find((o) => o.id === optionId);
    if (!option) return null;
    return { unitPrice: option.price, regularPrice: option.price, optionName: option.name, promoLabel: null as string | null };
  }
  if (product.price == null) return null;
  if (product.promoPrice != null) {
    return {
      unitPrice: product.promoPrice,
      regularPrice: product.price,
      optionName: null,
      promoLabel: product.promoLabel ?? "Promotion",
    };
  }
  return { unitPrice: product.price, regularPrice: product.price, optionName: null, promoLabel: null };
}

/** Lowest price shown on a product card ("from Rs. X" for multi-option items). */
export function productDisplayPrice(product: MenuProduct) {
  if (product.options.length > 0) {
    const prices = product.options.map((o) => o.price);
    return { price: Math.min(...prices), regular: null as number | null, from: prices.length > 1 };
  }
  if (product.price == null) return null;
  if (product.promoPrice != null) return { price: product.promoPrice, regular: product.price, from: false };
  return { price: product.price, regular: null, from: false };
}

export function bogoFreeQuantity(product: MenuProduct, quantity: number) {
  if (!product.bogo) return 0;
  const { buyQuantity, freeQuantity } = product.bogo;
  if (buyQuantity < 1) return 0;
  return Math.floor(quantity / buyQuantity) * freeQuantity;
}

type QuoteOptions = {
  fulfillment: "DELIVERY" | "TAKEAWAY" | null;
  deliveryFee: number;
  freeDeliveryMinimum: number | null;
  minimumOrderAmount: number;
};

function emptyLine(line: SelectionLine, name: string, error: string): QuoteLine {
  return {
    key: line.key,
    kind: line.kind,
    id: line.id,
    optionId: line.optionId ?? null,
    name,
    optionName: null,
    imageUrl: null,
    unitPrice: 0,
    quantity: line.quantity,
    freeQuantity: 0,
    lineTotal: 0,
    promoLabel: null,
    components: null,
    error,
  };
}

export function quoteSelection(lines: SelectionLine[], menu: MenuData, options: QuoteOptions): Quote {
  const products = new Map(menu.products.map((p) => [p.id, p]));
  const deals = new Map(menu.deals.map((d) => [d.id, d]));
  const errors: string[] = [];
  const quoted: QuoteLine[] = [];

  if (lines.length > MAX_LINES) errors.push(`Please keep your selection under ${MAX_LINES} different items.`);

  for (const line of lines.slice(0, MAX_LINES)) {
    const quantity = Math.trunc(line.quantity);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) {
      const q = emptyLine(line, "Item", `Quantity must be between 1 and ${MAX_LINE_QUANTITY}.`);
      quoted.push(q);
      errors.push(q.error!);
      continue;
    }

    if (line.kind === "product") {
      const product = products.get(line.id);
      if (!product) {
        const q = emptyLine(line, "Unavailable item", "This item is no longer on the menu.");
        quoted.push(q);
        errors.push(q.error!);
        continue;
      }
      const price = productUnitPrice(product, line.optionId);
      let error: string | null = null;
      if (!product.sellable) error = `${product.name} is only available as part of a deal.`;
      else if (!product.available) error = `${product.name} is sold out right now.`;
      else if (!price) error = `Please choose an option for ${product.name}.`;
      const unitPrice = price?.unitPrice ?? 0;
      const free = error ? 0 : bogoFreeQuantity(product, quantity);
      const q: QuoteLine = {
        key: line.key,
        kind: "product",
        id: product.id,
        optionId: line.optionId ?? null,
        name: product.name,
        optionName: price?.optionName ?? null,
        imageUrl: product.imageUrl,
        unitPrice,
        quantity,
        freeQuantity: free,
        lineTotal: error ? 0 : unitPrice * quantity,
        promoLabel: product.bogo && free > 0 ? product.bogo.badge ?? "Buy One Get One Free" : price?.promoLabel ?? null,
        components: null,
        error,
      };
      if (error) errors.push(error);
      quoted.push(q);
      continue;
    }

    const deal = deals.get(line.id);
    if (!deal || deal.type !== "BUNDLE" || deal.price == null) {
      const q = emptyLine(line, deal?.title ?? "Deal", "This deal has ended or is no longer available.");
      quoted.push(q);
      errors.push(q.error!);
      continue;
    }
    const error = deal.available ? null : `${deal.title} is not available right now.`;
    if (error) errors.push(error);
    quoted.push({
      key: line.key,
      kind: "deal",
      id: deal.id,
      optionId: null,
      name: deal.title,
      optionName: null,
      imageUrl: deal.imageUrl,
      unitPrice: deal.price,
      quantity,
      freeQuantity: 0,
      lineTotal: error ? 0 : deal.price * quantity,
      promoLabel: deal.badge,
      components: deal.items.map((i) => ({ name: i.name, quantity: i.quantity })),
      error,
    });
  }

  const subtotal = quoted.reduce((s, l) => s + l.lineTotal, 0);
  let deliveryFee = 0;
  if (options.fulfillment === "DELIVERY") {
    deliveryFee =
      options.freeDeliveryMinimum != null && subtotal >= options.freeDeliveryMinimum ? 0 : Math.max(0, options.deliveryFee);
  }
  if (quoted.length === 0) errors.push("Your selection is empty.");
  if (options.minimumOrderAmount > 0 && subtotal < options.minimumOrderAmount && quoted.length > 0) {
    errors.push(`The minimum order is Rs. ${options.minimumOrderAmount.toLocaleString("en-PK")}.`);
  }

  return {
    lines: quoted,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    itemCount: quoted.reduce((s, l) => s + l.quantity, 0),
    errors,
    valid: errors.length === 0,
  };
}

export function dealsForProduct(menu: MenuData, productId: string): MenuDeal[] {
  return menu.deals.filter((d) => d.type === "BUNDLE" && d.items.some((i) => i.productId === productId));
}
