/* الاتصال بـ Gemini. المفتاح بيتبعت في header بس، ومايتكتبش في الرابط. */
"use strict";
const Coach = (() => {
  const BASE = "https://generativelanguage.googleapis.com/v1beta/";
  const MSG = {
    nokey: "حط مفتاح Gemini الأول من صفحة «مستوايا».",
    key: "المفتاح غلط أو اتلغى. راجعه، أو اعمل واحد جديد من AI Studio.",
    denied: "Google رفضت المفتاح ده. اتأكد إنه مسموح له يستخدم Gemini API.",
    quota: "الحد المجاني خلص دلوقتي. استنى شوية وجرب، ولو فضل كده يبقى حد اليوم خلص.",
    offline: "مفيش نت. تقدر تراجع غلطاتك بالكتابة لحد ما يرجع.",
    net: "معرفتش أوصل لـ Google. اتأكد من النت وجرب تاني.",
    model: "اسم الموديل مش موجود. غيّره من الإعدادات في «مستوايا».",
    busy: "سيرفر Google زحمة. جرب كمان دقيقة.",
    slow: "الرد اتأخر قوي. جرب تاني، أو خلي كلامك أقصر.",
    bad: "الرد وصل ناقص. جرب تاني.",
    other: "Google رجعت خطأ مش متوقع. جرب تاني."
  };
  const fail = (kind) => Object.assign(new Error(MSG[kind]), { kind });

  function classify(status, body) {
    const e = (Array.isArray(body) ? body[0] : body)?.error || {};
    const t = `${e.code} ${e.status} ${e.message}`.toLowerCase();
    if (status === 401 || /api key not valid|invalid api key|api_key_invalid|authentication|key.{0,20}(expired|leaked)/.test(t)) return "key";
    if (status === 403) return "denied";
    if (status === 429) return "quota";
    if (status === 404) return "model";
    return status >= 500 ? "busy" : "other";
  }

  async function post(path, body, key) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
    try {
      const r = await fetch(BASE + path, {
        method: "POST", signal: ctl.signal, cache: "no-store", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body)
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw fail(classify(r.status, j));
      return j;
    } catch (e) {
      if (e.kind) throw e;
      throw fail(e.name === "AbortError" ? "slow" : navigator.onLine === false ? "offline" : "net");
    } finally { clearTimeout(timer); }
  }

  /* الطريق الأساسي Interactions، ولو رفض شكل الطلب نجرب generateContent */
  async function call(model, input, schema, key) {
    try {
      return await post("interactions", { model, input, store: false, generation_config: { thinking_level: "low" }, response_format: { type: "text", mime_type: "application/json", schema } }, key);
    } catch (e) {
      if (e.kind !== "other") throw e;
      return post(`models/${encodeURIComponent(model)}:generateContent`, {
        contents: [{ role: "user", parts: input.map((x) => (x.type === "text" ? { text: x.text } : { inlineData: { mimeType: x.mime_type, data: x.data } })) }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema }
      }, key);
    }
  }

  function parse(j) {
    const arr = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
    j = j || {};
    const parts = arr(j.steps).length ? arr(j.steps).filter((x) => x.type === "model_output").flatMap((x) => arr(x.content))
      : arr(j.outputs).length ? arr(j.outputs) : arr(j.candidates).slice(0, 1).flatMap((x) => arr(x.content?.parts)).filter((x) => !x.thought);
    const out = parts.map((c) => (typeof c.text === "string" && (!c.type || c.type === "text") ? c.text : "")).join("");
    try { const o = JSON.parse(out.replace(/^\s*```(?:json)?|```\s*$/g, "")); if (o && typeof o === "object") return o; } catch { /* تحت */ }
    throw fail("bad");
  }

  async function ask({ prompt, schema, wav, key, model, fallback }) {
    if (!key) throw fail("nokey");
    if (navigator.onLine === false) throw fail("offline");
    const input = [{ type: "text", text: prompt }];
    if (wav) input.push({ type: "audio", data: await Sound.base64(wav), mime_type: "audio/wav" });
    try { return parse(await call(model, input, schema, key)); }
    catch (e) {
      if (!["quota", "busy"].includes(e.kind) || !fallback || fallback === model) throw e;
      return parse(await call(fallback, input, schema, key));
    }
  }
  return { ask };
})();
