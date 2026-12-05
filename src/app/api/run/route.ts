import { ARRAY, LEARNING_OBJECTIVE, TARGET } from "@/lib/concept";
import { isLang, newRunState, publicView, signState } from "@/lib/state";

// Start New Run: a fresh, signed state with every counter reset. Optional body: { lang: "auto" | "en" | "hi" | "es" }.
export async function POST(req: Request) {
  let lang: unknown;
  try {
    lang = (await req.json())?.lang;
  } catch {
    lang = undefined; // empty or non-JSON body → default language
  }
  const state = newRunState(isLang(lang) ? lang : "auto");
  return Response.json({
    token: signState(state),
    view: publicView(state),
    problem: { array: ARRAY, target: TARGET, objective: LEARNING_OBJECTIVE },
  });
}
