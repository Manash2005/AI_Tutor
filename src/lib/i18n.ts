// Fixed tutor texts per run language. Used when the AI is unavailable, when an AI reply fails a
// safety check, and for app-owned messages (reveal intros, summary reasons).
import { TEMPLATES } from "./fallback";
import type { Style } from "./language";

type Templates = Omit<typeof TEMPLATES, "hint" | "hintProgress"> & { hint: Record<1 | 2, string>; hintProgress: Record<1 | 2, string> };
type Reasons = { demonstrated: string; developing: (hints: number) => string; requested: string; finalOffTopic: string; finalIncorrect: string };

const HI: Templates = {
  redirect:
    "चलिए अभ्यास प्रश्न पर लौटते हैं: array [3, 8, 12, 17, 23, 31, 38, 42, 56] और target 31। Binary Search की शुरुआत कैसे होगी?",
  clarify: "क्या आप अपने कदम क्रम से बता सकते हैं, शुरुआत में low और high के मान से?",
  hint: {
    1: "Binary Search हर element को क्रम से नहीं देखता, वह बीच से शुरू करता है। low को पहले index और high को आख़िरी index पर रखें। floor((low + high) / 2) से कौन-सा middle index मिलता है, और उस element की तुलना 31 से करने पर क्या होता है?",
    2: "पहली तुलना को आगे बढ़ाइए: अगर middle element target से छोटा है, तो mid सहित पूरा बायाँ हिस्सा हटाया जा सकता है, इसलिए low = mid + 1 हो जाता है। नए low और उसी high के साथ अगला mid क्या है, और 31 से तुलना के बाद low या high कैसे बदलेगा?",
  },
  hintProgress: {
    1: "बढ़िया, आपने बीच से शुरू किया और दिशा चुनी। अब इसे सटीक बनाइए: पहली तुलना के बाद low या high का नया मान क्या होगा, और छोटी range से अगला middle index कौन-सा मिलेगा?",
    2: "एक-एक iteration करके आगे बढ़िए: हर कदम पर low, high, mid और array[mid] लिखिए, और तुलना के बाद low या high कैसे बदलता है, जब तक 31 न मिल जाए। आपने कुल कितने middle elements देखे?",
  },
  affirm: "बिल्कुल सही: आपने हर iteration को trace किया और 31 को सही ढंग से ढूँढा।",
  askNudge: "मैं आपको सीधे जवाब नहीं बता सकती, क्योंकि खुद निकालने से ज़्यादा याद रहता है। अगर हल देखना हो तो 'Show solution' दबाइए। वरना चलिए, एक छोटा कदम लेते हैं।",
  guessNudge: "अच्छा है कि आप जवाब देने की कोशिश कर रहे हैं! पर मैं अंदाज़ों को सही या गलत नहीं बताऊँगा, क्योंकि असली मज़ा यह समझने में है कि जवाब क्यों सही है।",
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
  hintProgress: {
    1: "Bien, empezaste por el centro y elegiste una dirección. Ahora hazlo exacto: tras la primera comparación, ¿qué nuevo valor toma low o high, y qué índice central da el rango más pequeño?",
    2: "Sigue una iteración a la vez: en cada paso escribe low, high, mid y array[mid], y cómo cambia low o high tras la comparación, hasta llegar al 31. ¿Cuántos elementos centrales revisaste en total?",
  },
  affirm: "Correcto: trazaste cada iteración y encontraste el 31.",
  askNudge: "No puedo darte la respuesta directamente: descubrirla tú es lo que hace que se quede. Si prefieres verla, elige Show solution. Si no, demos un pasito.",
  guessNudge: "¡Me gusta que te animes a responder! Pero no confirmo suposiciones: lo valioso es descubrir por qué.",
  solutionAck: "Aquí tienes la solución completa.",
  finalOffTopic: "Como este era tu último turno y la respuesta se salió del tema, te muestro la solución ahora.",
  finalIncorrect: "No es del todo correcto y este era tu último turno, así que aquí tienes la solución completa.",
  explanation:
    "Empieza con low = 0 y high = 8. Iteración 1: mid = 4, array[4] = 23 < 31, se descarta la mitad izquierda y low = 5. Iteración 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38 > 31, así que high = 5. Iteración 3: mid = 5, array[5] = 31, encontrado. El objetivo está en el índice 5 tras inspeccionar 3 elementos centrales.",
};

// Hinglish: Hindi in Roman script, mirrored when the learner writes that way (Auto mode).
const HINGLISH: Templates = {
  redirect:
    "Chaliye, practice problem par wapas aate hain: array [3, 8, 12, 17, 23, 31, 38, 42, 56] aur target 31. Binary Search shuru kaise hoga?",
  clarify: "Kya aap apne steps order mein bata sakte hain, shuru ki low aur high values se?",
  hint: {
    1: "Binary Search har element ko ek-ek karke nahi dekhta, seedha beech se shuru karta hai. low ko pehle index aur high ko last index par rakhiye. floor((low + high) / 2) se kaunsa middle index milta hai, aur us element ko 31 se compare karne par kya pata chalta hai?",
    2: "Ek bada hint: agar middle element target se chhota hai, toh mid samet poora left half hata sakte hain, isliye low = mid + 1 ho jata hai. Naye low aur same high ke saath agla mid kya hoga, aur 31 se compare karne ke baad low ya high kaise badlega?",
  },
  hintProgress: {
    1: "Badhiya, aapne beech se shuru kiya aur direction chuni. Ab ise exact banaiye: pehle comparison ke baad low ya high ki nayi value kya hogi, aur chhoti range se agla middle index kaunsa milega?",
    2: "Ek-ek iteration karke aage badhiye: har step par low, high, mid aur array[mid] likhiye, aur comparison ke baad low ya high kaise badalta hai, jab tak 31 na mil jaye. Aapne total kitne middle elements dekhe?",
  },
  affirm: "Bilkul sahi! Aapne har iteration trace kiya aur 31 sahi dhoondh liya.",
  askNudge:
    "Main aapko seedha answer nahi bata sakti, kyunki khud nikaaloge toh zyada yaad rahega. Agar solution dekhna hai toh 'Show solution' dabaiye. Warna chaliye, ek chhota step lete hain.",
  guessNudge:
    "Achha laga ki aap answer try kar rahe ho! Par main guesses ko sahi ya galat nahi bataungi, kyunki asli maza yeh samajhne mein hai ki answer kyun sahi hai.",
  solutionAck: "Yeh raha poora solution.",
  finalOffTopic: "Yeh aapka last turn tha aur jawab topic se hat gaya, isliye ab main solution dikha rahi hoon.",
  finalIncorrect: "Yeh poori tarah sahi nahi hai, aur yeh aapka last turn tha, toh yeh raha poora solution.",
  explanation:
    "low = 0 aur high = 8 se shuru kijiye. Iteration 1: mid = 4, array[4] = 23 < 31, toh left half hat jata hai aur low = 5. Iteration 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38 > 31, toh high = 5. Iteration 3: mid = 5, array[5] = 31, mil gaya! Target index 5 par hai, aur 3 middle elements dekhe gaye.",
};

export function templatesFor(style: Style = "en"): Templates {
  return style === "hi" ? HI : style === "es" ? ES : style === "hinglish" ? HINGLISH : TEMPLATES;
}

const REASONS: Record<Style, Reasons> = {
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
  hinglish: {
    demonstrated: "Aapne bina kisi hint ke poora aur sahi trace diya.",
    developing: (h) => `Aap ${h} hint ke baad sahi trace tak pahunche.`,
    requested: "Aapne trace poora karne se pehle solution maang liya.",
    finalOffTopic: "Last turn mein trace ki koi koshish nahi thi, isliye solution dikhana pada.",
    finalIncorrect: "Last turn tak trace adhoora ya galat tha, isliye solution dikhana pada.",
  },
  es: {
    demonstrated: "Diste una traza completa y correcta antes de recibir pistas.",
    developing: (h) => `Llegaste a la traza correcta después de ${h} pista${h === 1 ? "" : "s"}.`,
    requested: "Pediste la solución antes de completar la traza.",
    finalOffTopic: "El último turno no incluyó un intento de traza, así que hizo falta la solución.",
    finalIncorrect: "La traza seguía incompleta o incorrecta en el último turno, así que hizo falta la solución.",
  },
};

export const reasonsFor = (style: Style = "en") => REASONS[style];
