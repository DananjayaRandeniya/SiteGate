import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { canUpdateAlert } from "@/lib/auth/alert-access";
import { getPortalRole } from "@/lib/auth/session";
import { isSamePortalOrigin } from "@/lib/http/request";
import { changeAlertStatus } from "@/lib/operations-service";
import { workerIdSchema } from "@/lib/workers/worker-schemas";

export async function PATCH(request: NextRequest) {
  if (!isSamePortalOrigin(request) || !canUpdateAlert(await getPortalRole())) {
    return Response.json(
      { message: "Only Site Managers can update alerts." },
      { status: 403 },
    );
  }
  const data = await request.formData().catch(() => null);
  const id = workerIdSchema.safeParse(data?.get("id"));
  const status = data?.get("status");
  if (!id.success || (status !== "Acknowledged" && status !== "Resolved")) {
    return Response.json(
      { message: "Choose an available action for this alert." },
      { status: 400 },
    );
  }
  try {
    await changeAlertStatus(id.data, status);
  } catch {
    return Response.json(
      { message: "Could not update the alert. Try again." },
      { status: 503 },
    );
  }
  revalidatePath("/alerts");
  revalidatePath("/");
  return new Response(null, { status: 204 });
}
