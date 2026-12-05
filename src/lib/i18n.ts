// Fixed tutor texts per run language. Used when the AI is unavailable, when an AI reply fails a
// safety check, and for app-owned messages (reveal intros, summary reasons).
import { TEMPLATES } from "./fallback";
import type { Lang } from "./state";

type Templates = Omit<typeof TEMPLATES, "hint"> & { hint: Record<1 | 2, string> };
type Reasons = { demonstrated: string; developing: (hints: number) => string; requested: string; finalOffTopic: string; finalIncorrect: string };

const HI: Templates = {
  redirect:
    "चलिए अभ्यास प्रश्न पर लौटते हैं: array [3, 8, 12, 17, 23, 31, 38, 42, 56] और target 31। Binary Search की शुरुआत कैसे होगी?",
  clarify: "क्या आप अपने कदम क्रम से बता सकते हैं, शुरुआत में low और high के मान से?",
  hint: {
    1: "Binary Search हर element को क्रम से नहीं देखता, वह बीच से शुरू करता है। low को पहले index और high को आख़िरी index पर रखें। floor((low + high) / 2) से कौन-सा middle index मिलता है, और उस element की तुलना 31 से करने पर क्या होता है?",
    2: "पहली तुलना को आगे बढ़ाइए: अगर middle element target से छोटा है, तो mid सहित पूरा बायाँ हिस्सा हटाया जा सकता है, इसलिए low = mid + 1 हो जाता है। नए low और उसी high के साथ अगला mid क्या है, और 31 से तुलना के बाद low या high कैसे बदलेगा?",
  },
  affirm: "बिल्कुल सही: आपने हर iteration को trace किया और 31 को सही ढंग से ढूँढा।",
  solutionAck: "यह रहा पूरा हल।",
  finalOffTopic: "यह आपका आख़िरी turn था और जवाब विषय से भटक गया, इसलिए अब मैं हल दिखा रहा हूँ।",
  finalIncorrect: "यह पूरी तरह सही नहीं है, और यह आपका आख़िरी turn था, इसलिए यह रहा पूरा हल।",
  explanation:
    "low = 0 और high = 8 से शुरू करें। Iteration 1: mid = 4, array[4] = 23 < 31, इसलिए बायाँ हिस्सा हटता है और low = 5। Iteration 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38 > 31, इसलिए high = 5। Iteration 3: mid = 5, array[5] = 31, मिल गया। Target index 5 पर है, और 3 middle elements देखे गए।",
};

const ES: Templates = {
  redirect:
    "Volvamos al problema: el array [3, 8, 12, 17, 23, 31, 38, 42, 56] y el objetivo 31. ¿Cómo empezaría Binary Search?",
  clarify: "¿Puedes explicar tus pasos en orden, empezando por los valores iniciales de low y high?",
  hint: {
    1: "Binary Search no revisa los elementos en orden: salta al centro. Pon low en el primer índice y high en el último. ¿Qué índice central da floor((low + high) / 2) y cómo se compara ese elemento con 31?",
    2: "Sigue desde la primera comparación: si el elemento central es menor que el objetivo, puedes descartar toda la mitad izquierda (incluido mid), así que low = mid + 1. Con el nuevo low y el mismo high, ¿cuál es el siguiente mid y cómo cambia low o high al compararlo con 31?",
  },
  affirm: "Correcto: trazaste cada iteración y encontraste el 31.",
  solutionAck: "Aquí tienes la solución completa.",
  finalOffTopic: "Como este era tu último turno y la respuesta se salió del tema, te muestro la solución ahora.",
  finalIncorrect: "No es del todo correcto y este era tu último turno, así que aquí tienes la solución completa.",
  explanation:
    "Empieza con low = 0 y high = 8. Iteración 1: mid = 4, array[4] = 23 < 31, se descarta la mitad izquierda y low = 5. Iteración 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38 > 31, así que high = 5. Iteración 3: mid = 5, array[5] = 31, encontrado. El objetivo está en el índice 5 tras inspeccionar 3 elementos centrales.",
};

export function templatesFor(lang: Lang = "en"): Templates {
  return lang === "hi" ? HI : lang === "es" ? ES : TEMPLATES;
}

const REASONS: Record<Lang, Reasons> = {
  en: {
    demonstrated: "You gave a complete, correct trace before receiving any hint.",
    developing: (h) => `You reached the correct trace after ${h} hint${h === 1 ? "" : "s"}.`,
    requested: "You asked for the worked solution before completing the trace.",
    finalOffTopic: "The final turn did not include an attempt at the trace, so the worked solution was needed.",
    finalIncorrect: "The trace was still incomplete or incorrect on the final turn, so the worked solution was needed.",
  },
  hi: {
    demonstrated: "आपने बिना किसी hint के पूरा और सही trace दिया।",
    developing: (h) => `आप ${h} hint के बाद सही trace तक पहुँचे।`,
    requested: "आपने trace पूरा करने से पहले हल माँग लिया।",
    finalOffTopic: "आख़िरी turn में trace का कोई प्रयास नहीं था, इसलिए हल दिखाना पड़ा।",
    finalIncorrect: "आख़िरी turn तक trace अधूरा या गलत था, इसलिए हल दिखाना पड़ा।",
  },
  es: {
    demonstrated: "Diste una traza completa y correcta antes de recibir pistas.",
    developing: (h) => `Llegaste a la traza correcta después de ${h} pista${h === 1 ? "" : "s"}.`,
    requested: "Pediste la solución antes de completar la traza.",
    finalOffTopic: "El último turno no incluyó un intento de traza, así que hizo falta la solución.",
    finalIncorrect: "La traza seguía incompleta o incorrecta en el último turno, así que hizo falta la solución.",
  },
};

export const reasonsFor = (lang: Lang = "en") => REASONS[lang];
