import "server-only";

/**
 * Optional WhatsApp Cloud API notification for new orders.
 * Requires WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID (Meta Business). When
 * WHATSAPP_TEMPLATE is set, an approved template is sent (needed for messages
 * outside the 24-hour customer-service window) with parameters:
 * {{1}} order number, {{2}} customer name, {{3}} total, {{4}} branch.
 * The admin dashboard remains the official order record either way.
 */
export function whatsappConfigured() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

type OrderSummary = {
  orderNumber: string;
  customerName: string;
  total: number;
  branchName: string;
  fulfillment: string;
  items: { name: string; quantity: number; optionName: string | null }[];
};

export async function notifyNewOrderOnWhatsApp(to: string, order: OrderSummary) {
  if (!whatsappConfigured()) return;
  const recipient = to.replace(/\D/g, "");
  const total = `Rs. ${order.total.toLocaleString("en-PK")}`;
  const template = process.env.WHATSAPP_TEMPLATE;
  const body = template
    ? {
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [
            {
              type: "body",
              parameters: [order.orderNumber, order.customerName, total, order.branchName].map((text) => ({ type: "text", text })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: recipient,
        type: "text",
        text: {
          body: [
            `New order ${order.orderNumber}`,
            `${order.customerName} - ${order.fulfillment === "DELIVERY" ? "Delivery" : "Takeaway"} - ${order.branchName}`,
            ...order.items.map((i) => `${i.quantity} x ${i.name}${i.optionName ? ` (${i.optionName})` : ""}`),
            `Total: ${total}`,
          ].join("\n"),
        },
      };

  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`WhatsApp API ${res.status}: ${await res.text()}`);
}
