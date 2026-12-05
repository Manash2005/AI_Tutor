import { clientKey, rateLimited } from "@/lib/rateLimit";
import { publicView, signState, verifyState } from "@/lib/state";
import { MAX_INPUT_CHARS, RunEndedError, takeTurn } from "@/lib/tutor";

// Whole request body cap (signed token for a full 3-turn run is well under this). Checked before parsing.
const MAX_BODY_BYTES = 80_000;

const error = (status: number, message: string) => Response.json({ error: message }, { status });

export async function POST(req: Request) {
  if (rateLimited(clientKey(req), 40)) return error(429, "Too many requests. Please wait a moment.");

  // Reject oversized bodies before reading/parsing them.
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return error(413, "Request too large.");

  let body: { token?: unknown; message?: unknown; action?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return error(413, "Request too large."); // header can be absent or wrong
    body = JSON.parse(raw);
  } catch {
    return error(400, "Invalid request body.");
  }
  if (!body || typeof body !== "object") return error(400, "Invalid request body.");

  const state = verifyState(body.token);
  if (!state) return error(400, "Invalid or expired run. Start a new run.");
  if (typeof body.message === "string" && body.message.length > MAX_INPUT_CHARS) {
    return error(413, `Message too long (max ${MAX_INPUT_CHARS} characters).`);
  }

  try {
    const result = await takeTurn(state, { message: body.message, showSolution: body.action === "show_solution" });
    return Response.json({
      token: signState(result.state),
      view: publicView(result.state),
      tutor: result.tutor,
      summary: result.summary ?? null,
      solution: result.solution ?? null,
      fallbackUsed: result.fallbackUsed,
    });
  } catch (err) {
    if (err instanceof RunEndedError) return error(409, err.message);
    console.error("tutor turn failed", err instanceof Error ? err.name : "unknown");
    return error(500, "Something went wrong. Please try again.");
  }
}
