import type { PortalRole } from "./session-token";

export function canUpdateAlert(
  role: PortalRole | null,
  status: "Acknowledged" | "Resolved",
) {
  return role === "Admin" || (role === "Manager" && status === "Acknowledged");
}
