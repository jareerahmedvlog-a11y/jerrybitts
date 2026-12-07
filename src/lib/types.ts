// Public data shapes shared by the server (menu loader, pricing) and the browser.

export type BuiltinModel = "NONE" | "BURGER" | "ROLL" | "PIZZA" | "TIKKA";
export type DealType = "BUNDLE" | "BOGO";
export type Fulfillment = "DELIVERY" | "TAKEAWAY";
export type OrderStatus =
  | "NEW"
  | "ACCEPTED"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "CANCELLED";

export type MenuCategory = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  builtinModel: BuiltinModel;
};

export type MenuOption = {
  id: string;
  name: string;
  description: string | null;
  price: number;
};

export type MenuBogo = {
  dealId: string;
  title: string;
  badge: string | null;
  buyQuantity: number;
  freeQuantity: number;
};

export type MenuProduct = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  categoryId: string;
  /** Regular price. Null when the item is only sold inside deals. */
  price: number | null;
  /** Set only while a promotion is currently running. */
  promoPrice: number | null;
  promoLabel: string | null;
  badge: string | null;
  dealNote: string | null;
  ingredients: string[];
  imageUrl: string | null;
  /** Uploaded GLB/GLTF, only present when 3D is enabled for the product. */
  modelUrl: string | null;
  builtinModel: BuiltinModel;
  animationEnabled: boolean;
  available: boolean;
  featured: boolean;
  options: MenuOption[];
  bogo: MenuBogo | null;
  sellable: boolean;
};

export type MenuDealItem = { productId: string; name: string; quantity: number };

export type MenuDeal = {
  id: string;
  slug: string;
  type: DealType;
  title: string;
  description: string | null;
  badge: string | null;
  /** Bundle price. For BOGO deals this mirrors the target product's price. */
  price: number | null;
  /** Sum of the regular prices of the items, when all are individually priced. */
  compareAtPrice: number | null;
  imageUrl: string | null;
  categoryId: string | null;
  featured: boolean;
  endsAt: string | null;
  items: MenuDealItem[];
  available: boolean;
  buyQuantity: number;
  freeQuantity: number;
};

export type MenuData = {
  categories: MenuCategory[];
  products: MenuProduct[];
  deals: MenuDeal[];
};

export type PublicBranch = {
  id: string;
  slug: string;
  name: string;
  address: string;
  area: string | null;
  city: string;
  phone: string | null;
  whatsapp: string | null;
  hours: string | null;
  hoursVerified: boolean;
  mapUrl: string | null;
  acceptingOrders: boolean;
  deliveryAvailable: boolean;
  takeawayAvailable: boolean;
};

export type PublicSettings = {
  siteName: string;
  tagline: string;
  logoUrl: string;
  heroHeading: string;
  heroDescription: string;
  contactPhone: string | null;
  whatsappNumber: string | null;
  email: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  youtubeUrl: string | null;
  promoBannerActive: boolean;
  promoBannerText: string | null;
  promoBannerLink: string | null;
  mode3dEnabled: boolean;
  modeNormalEnabled: boolean;
  footerText: string | null;
  operatingHours: string | null;
  acceptingOrders: boolean;
  deliveryEnabled: boolean;
  takeawayEnabled: boolean;
  deliveryFee: number;
  freeDeliveryMinimum: number | null;
  minimumOrderAmount: number;
  deliveryNote: string | null;
  burgerProductId: string | null;
  rollProductId: string | null;
};

export type SelectionLine = {
  key: string;
  kind: "product" | "deal";
  id: string;
  optionId?: string | null;
  quantity: number;
};

export type QuoteLine = {
  key: string;
  kind: "product" | "deal";
  id: string;
  optionId: string | null;
  name: string;
  optionName: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  freeQuantity: number;
  lineTotal: number;
  promoLabel: string | null;
  components: { name: string; quantity: number }[] | null;
  error: string | null;
};

export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
  errors: string[];
  valid: boolean;
};
