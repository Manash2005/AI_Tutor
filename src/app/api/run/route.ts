import { ARRAY, LEARNING_OBJECTIVE, TARGET } from "@/lib/concept";
import { newRunState, publicView, signState } from "@/lib/state";

// Start New Run: a fresh, signed state with every counter reset.
export async function POST() {
  const state = newRunState();
  return Response.json({
    token: signState(state),
    view: publicView(state),
    problem: { array: ARRAY, target: TARGET, objective: LEARNING_OBJECTIVE },
  });
}
