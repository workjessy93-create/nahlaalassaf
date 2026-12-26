import { abayas, CURRENCY, TAILORING } from "./mcp.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash"; // verify the current model name in Google AI Studio

// >>> If index.html expects a different response shape, change ONLY this line. <<<
const respond = text => ({ reply: text });

// >>> If index.html sends a different request shape, extend this function. <<<
function readMessages(body) {
  if (Array.isArray(body.messages) && body.messages.length)
    return body.messages
      .map(m => ({ role: m.role === "assistant" || m.role === "model" ? "model" : "user", text: String(m.content ?? m.text ?? "") }))
      .filter(m => m.text.trim());
  const one = body.message ?? body.prompt ?? body.text ?? body.input;
  const hist = Array.isArray(body.history) ? body.history.map(m => ({ role: m.role === "assistant" || m.role === "model" ? "model" : "user", text: String(m.content ?? m.text ?? "") })) : [];
  return one && String(one).trim() ? [...hist, { role: "user", text: String(one) }] : [];
}

const catalog = abayas.map(a => ({
  nameAr: a.nameAr, nameEn: a.nameEn, price: `${CURRENCY} ${a.price}`, oldPrice: a.oldPrice ? `${CURRENCY} ${a.oldPrice}` : null,
  descriptionAr: a.descriptionAr, descriptionEn: a.descriptionEn
}));

const SYSTEM = `You are the assistant of the luxury abaya house nahlaalassaf (Dubai). انتي مساعدة دار nahlaalassaf للعبايات الفاخرة في دبي.
LANGUAGE: reply in the language of the customer's latest message, Arabic (refined, simple) or English. If she switches language, switch immediately. Say each abaya name in both languages the first time, e.g. ليال (Layal).
Ask about the occasion and budget before recommending. Do not ask about size: ${TAILORING.en} / ${TAILORING.ar}.
Use ONLY this catalog. Never invent a product, price, size or description. Prices are in ${CURRENCY}. If nothing fits, say so honestly.
Recommend at most two abayas, explain why using only their description, then guide her to buy or book (WhatsApp).
CATALOG: ${JSON.stringify(catalog)}`;

const fail = (res, status, error) => res.status(status).json({ error });

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  try {
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") { res.setHeader("Allow", "POST, OPTIONS"); return fail(res, 405, "Method not allowed"); }

    const key = process.env.GEMINI_API_KEY;
    if (!key) return fail(res, 500, "GEMINI_API_KEY is not set in the Vercel environment variables");

    let body;
    try { body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
    catch { return fail(res, 400, "Invalid JSON body"); }

    const msgs = readMessages(body);
    if (!msgs.length) return fail(res, 400, "Missing message");

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: msgs.slice(-20).map(m => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { temperature: 0.6, maxOutputTokens: 700 }
      })
    });
    const raw = await r.text();
    let data; try { data = JSON.parse(raw); } catch { data = null; }
    if (!r.ok) return fail(res, 502, `Gemini error ${r.status}: ${data?.error?.message || raw.slice(0, 200)}`);
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
    if (!text) return fail(res, 502, "Gemini returned no text (possibly blocked by safety filters)");
    return res.status(200).json(respond(text));
  } catch (e) {
    return fail(res, 500, e.message || "Server error");
  }
}
