import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/admin/PrintButton";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { displayPhone, formatDateTime, formatPKR, STATUS_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Receipt" };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) redirect("/api/admin/auth/expired");
  const { id } = await params;
  const [order, settings] = await Promise.all([
    db.order.findUnique({ where: { id }, include: { items: true, branch: true } }),
    db.siteSettings.findUnique({ where: { id: 1 } }),
  ]);
  if (!order) notFound();

  return (
    <div className="min-h-svh bg-white py-8 text-black print:py-0">
      <div className="mx-auto w-[80mm] max-w-full font-mono text-[12px] leading-snug">
        <div className="no-print mb-6 flex justify-center">
          <PrintButton />
        </div>
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- printed receipt uses the original logo */}
          <img src="/brand/jerry-bites-logo-plate.png" alt="Jerry Bites" className="mx-auto h-14 w-auto" />
          <p className="mt-1 font-bold">{settings?.siteName ?? "Jerry Bites Express"}</p>
          <p>{order.branchName}</p>
          {order.branch?.address && <p className="text-[10px]">{order.branch.address}</p>}
          {order.branch?.phone && <p>{order.branch.phone}</p>}
        </div>
        <hr className="my-3 border-dashed border-black" />
        <p className="text-center text-base font-bold">{order.orderNumber}</p>
        <p className="text-center">{formatDateTime(order.createdAt)}</p>
        <p className="text-center font-bold uppercase">
          {order.fulfillment === "DELIVERY" ? "Delivery" : "Takeaway"} · {STATUS_LABEL[order.status]}
        </p>
        <hr className="my-3 border-dashed border-black" />
        <p className="font-bold">{order.customerName}</p>
        <p>{displayPhone(order.phone)}</p>
        {order.address && <p className="whitespace-pre-wrap">{order.address}</p>}
        {order.instructions && <p className="mt-1 whitespace-pre-wrap">Note: {order.instructions}</p>}
        <hr className="my-3 border-dashed border-black" />
        <table className="w-full">
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id} className="align-top">
                <td className="pr-1">{i.quantity}x</td>
                <td className="pr-1">
                  {i.name}
                  {i.optionName && <div className="text-[10px]">({i.optionName})</div>}
                  {i.freeQuantity > 0 && <div className="text-[10px]">+{i.freeQuantity} free</div>}
                </td>
                <td className="whitespace-nowrap text-right">{formatPKR(i.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="my-3 border-dashed border-black" />
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatPKR(order.subtotal)}</span>
        </div>
        {order.fulfillment === "DELIVERY" && (
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{formatPKR(order.deliveryFee)}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between text-base font-bold">
          <span>TOTAL</span>
          <span>{formatPKR(order.total)}</span>
        </div>
        <hr className="my-3 border-dashed border-black" />
        <p className="text-center">{settings?.tagline ?? "TASTE THE WORLD IN EVERY BITE"}</p>
        <p className="text-center">Thank you!</p>
      </div>
    </div>
  );
}
