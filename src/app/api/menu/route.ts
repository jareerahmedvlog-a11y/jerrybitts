import { getSiteData } from "@/lib/menu";
import { handle, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  return json(await getSiteData());
});
