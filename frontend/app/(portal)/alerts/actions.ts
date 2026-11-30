"use server";

import { revalidatePath } from "next/cache";
import { canUpdateAlert } from "@/lib/auth/alert-access";
import { getPortalRole } from "@/lib/auth/session";
import { changeAlertStatus } from "@/lib/operations-service";
import { workerIdSchema } from "@/lib/workers/worker-schemas";

export async function updateAlert(_: string, data: FormData) {
  const id = workerIdSchema.safeParse(data.get("id"));
  const status = data.get("status");
  if (!id.success || (status !== "Acknowledged" && status !== "Resolved")) {
    return "Choose an available action for this alert.";
  }
  if (!canUpdateAlert(await getPortalRole(), status)) {
    return status === "Resolved"
      ? "Sign in as a Site Admin to resolve an alert."
      : "Sign in as a Site Admin or Site Manager to acknowledge an alert.";
  }
  try {
    await changeAlertStatus(id.data, status);
  } catch {
    return "Could not update the alert. Try again.";
  }
  revalidatePath("/alerts");
  revalidatePath("/");
  return "";
}
