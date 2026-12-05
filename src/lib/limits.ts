// Shared input limits (client + server). Kept free of server-only imports so the UI can use it.
// A full, correct answer is ~250–400 characters; 1,000 leaves room for a table while limiting
// prompt-stuffing, free-tier token cost and flooding the model's context.
export const MAX_INPUT_CHARS = 1000;
