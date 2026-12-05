// Detects how the learner is writing so replies can mirror them (Auto mode).
export type Style = "en" | "hi" | "es" | "hinglish";

// Romanised Hindi words that rarely appear in English sentences.
const HINGLISH = new Set(
  "kya kyaa kyu kyun kyon kaise kaisa kaun kaunsa kitna kitne nahi nahin mujhe mujhko batao bata bataiye batado samajh samjha samjhao samjhaiye jawab dikhao dikhaiye chahiye matlab galat sahi accha acha haan aapko apko aap hai hain hoga hota raha rahi rahe karna karo kijiye toh yaar bhai abhi pehle phir agar lekin".split(" "),
);
const SPANISH = /[¿¡ñ]|\b(?:qué|cómo|cuál|respuesta|porque|por qué|no sé|ayuda|dime|muéstrame)\b/i;

export function detectStyle(text: string): Style {
  if (/[ऀ-ॿ]/.test(text)) return "hi";
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.some((w) => HINGLISH.has(w))) return "hinglish";
  if (SPANISH.test(text)) return "es";
  return "en";
}

export const STYLE_NAME: Record<Style, string> = {
  en: "English",
  hi: "Hindi (Devanagari script)",
  es: "Spanish",
  hinglish:
    "Hinglish: friendly conversational Hindi written in Roman script, mixed with English words the way the learner writes (e.g. \"Chaliye, pehle middle index nikaalte hain\")",
};
