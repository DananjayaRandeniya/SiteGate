// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { updateAlert } from "@/app/(portal)/alerts/actions";
import AlertsPage from "@/app/(portal)/alerts/page";
import { getPortalRole } from "@/lib/auth/session";
import { changeAlertStatus, getAlerts } from "@/lib/operations-service";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getPortalRole: vi.fn() }));
vi.mock("@/lib/operations-service", () => ({
  changeAlertStatus: vi.fn(),
  getAlerts: vi.fn(),
}));

const alert = {
  id: "6c0000000000000000000001",
  type: "REPEATED_DENIAL",
  status: "Open",
  severity: "MEDIUM",
  siteId: "S-01",
  credentialNumber: "ALERT-01",
  createdAt: "2026-11-30T00:00:00.000Z",
} as const;

function statusForm(status: "Acknowledged" | "Resolved") {
  const data = new FormData();
  data.set("id", alert.id);
  data.set("status", status);
  return data;
}

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

test.each([
  ["Admin", "Open", true, true],
  ["Manager", "Open", true, false],
  ["Manager", "Acknowledged", false, false],
  ["Admin", "Resolved", false, false],
  [null, "Open", false, false],
] as const)(
  "shows the right actions for %s on %s alerts",
  async (role, status, acknowledge, resolve) => {
    vi.mocked(getPortalRole).mockResolvedValue(role);
    vi.mocked(getAlerts).mockResolvedValue({
      data: [{ ...alert, status }],
      total: 1,
      page: 1,
      pageSize: 20,
    });
    render(await AlertsPage({ searchParams: Promise.resolve({}) }));
    expect(Boolean(screen.queryByRole("button", { name: "Acknowledge" }))).toBe(
      acknowledge,
    );
    expect(Boolean(screen.queryByRole("button", { name: "Resolve" }))).toBe(
      resolve,
    );
  },
);

test.each([
  ["Admin", "Acknowledged", true],
  ["Admin", "Resolved", true],
  ["Manager", "Acknowledged", true],
  ["Manager", "Resolved", false],
  [null, "Acknowledged", false],
  [null, "Resolved", false],
] as const)(
  "checks %s permission for %s on the server",
  async (role, status, allowed) => {
    vi.mocked(getPortalRole).mockResolvedValue(role);
    vi.mocked(changeAlertStatus).mockResolvedValue({ ...alert, status });
    const result = await updateAlert("", statusForm(status));
    if (allowed) {
      expect(result).toBe("");
      expect(changeAlertStatus).toHaveBeenCalledExactlyOnceWith(
        alert.id,
        status,
      );
      expect(revalidatePath).toHaveBeenCalledWith("/alerts");
      expect(revalidatePath).toHaveBeenCalledWith("/");
    } else {
      expect(result).toMatch(/^Sign in/);
      expect(changeAlertStatus).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
    }
  },
);

test("reports an unavailable service to the Manager without refreshing the alert", async () => {
  vi.mocked(getPortalRole).mockResolvedValue("Manager");
  vi.mocked(changeAlertStatus).mockRejectedValue(
    new Error("Service unavailable"),
  );
  expect(await updateAlert("", statusForm("Acknowledged"))).toBe(
    "Could not update the alert. Try again.",
  );
  expect(revalidatePath).not.toHaveBeenCalled();
});
