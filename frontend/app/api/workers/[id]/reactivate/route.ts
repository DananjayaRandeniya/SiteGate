import type { NextRequest } from "next/server";
import { withWorkerMutation, workerJson } from "@/lib/workers/worker-route";
import { reactivateWorker } from "@/lib/workers/worker-service";

export function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/workers/[id]/reactivate">,
) {
  return withWorkerMutation(request, async (input) => {
    const { id } = await context.params;
    return workerJson(await reactivateWorker(id, input));
  });
}
