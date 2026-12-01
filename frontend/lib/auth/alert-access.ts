import type { PortalRole } from "./session-token";

export function canUpdateAlert(role: PortalRole | null) {
  return role === "Manager";
}
