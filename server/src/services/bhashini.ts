import { config } from "../config";

/**
 * Bhashini (MeitY / ULCA) machine translation — Dhruva inference pipeline.
 *
 * Flow (per the ULCA API docs):
 *   1. POST https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline
 *      headers { userID, ulcaApiKey }  body { pipelineTasks:[translation en→hi], pipelineRequestConfig:{ pipelineId } }
 *      → serviceId for the language pair + callbackUrl + inferenceApiKey
 *   2. POST <callbackUrl> (https://dhruva-api.bhashini.gov.in/services/inference/pipeline)
 *      headers { Authorization: <inferenceApiKey> }  body { pipelineTasks:[{ translation, serviceId }], inputData:{ input:[{source}] } }
 *      → pipelineResponse[0].output[i].target
 *
 * Env: BHASHINI_API_KEY (ulcaApiKey), BHASHINI_USER_ID, BHASHINI_PIPELINE_ID (defaults to the MeitY pipeline).
 * Without credentials every call resolves to the source text, so the portal keeps working (dictionary only).
 */

const AUTH_URL = process.env.BHASHINI_AUTH_URL || "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline";
const DEFAULT_PIPELINE = "64392f96daac500b55c543cd"; // MeitY (AI4Bharat) pipeline
const TIMEOUT_MS = Number(process.env.BHASHINI_TIMEOUT_MS || 12000);
const BATCH = 25;

type Lang = "en" | "hi";
interface PipelineInfo { serviceId: string; callbackUrl: string; authName: string; authValue: string; fetchedAt: number }

const pipelines = new Map<string, PipelineInfo>();
let lastError = "";

export const bhashiniEnabled = () => !!(config.bhashini.apiKey && config.bhashini.userId);
export const bhashiniStatus = () => ({
  configured: bhashiniEnabled(),
  pipelineId: config.bhashini.pipelineId || DEFAULT_PIPELINE,
  lastError: lastError || null,
});

async function postJson(url: string, headers: Record<string, string>, body: unknown) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: ctl.signal,
    });
    const text = await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : {};
  } finally {
    clearTimeout(timer);
  }
}

/** Resolve (and cache for 12 h) the translation service for a language pair. */
async function getPipeline(src: Lang, tgt: Lang): Promise<PipelineInfo> {
  const key = `${src}-${tgt}`;
  const hit = pipelines.get(key);
  if (hit && Date.now() - hit.fetchedAt < 12 * 3600 * 1000) return hit;

  const data = await postJson(AUTH_URL,
    { userID: config.bhashini.userId, ulcaApiKey: config.bhashini.apiKey },
    {
      pipelineTasks: [{ taskType: "translation", config: { language: { sourceLanguage: src, targetLanguage: tgt } } }],
      pipelineRequestConfig: { pipelineId: config.bhashini.pipelineId || DEFAULT_PIPELINE },
    });

  const serviceId = data?.pipelineResponseConfig?.[0]?.config?.[0]?.serviceId;
  const callbackUrl = data?.pipelineInferenceAPIEndPoint?.callbackUrl;
  const authName = data?.pipelineInferenceAPIEndPoint?.inferenceApiKey?.name || "Authorization";
  const authValue = data?.pipelineInferenceAPIEndPoint?.inferenceApiKey?.value;
  if (!serviceId || !callbackUrl || !authValue) throw new Error("Bhashini pipeline config incomplete");

  const info = { serviceId, callbackUrl, authName, authValue, fetchedAt: Date.now() };
  pipelines.set(key, info);
  return info;
}

/**
 * Translate a batch of strings. Returns an array aligned with the input; any item that
 * could not be translated comes back as its source text. Never throws.
 */
export async function translateMany(texts: string[], target: Lang, source: Lang = target === "hi" ? "en" : "hi"): Promise<string[]> {
  if (!texts.length) return [];
  if (!bhashiniEnabled() || source === target) return texts.slice();
  const out = texts.slice();
  try {
    const p = await getPipeline(source, target);
    for (let i = 0; i < texts.length; i += BATCH) {
      const chunk = texts.slice(i, i + BATCH);
      const idx = chunk.map((t, j) => (t && t.trim() ? i + j : -1)).filter((j) => j >= 0);
      if (!idx.length) continue;
      const data = await postJson(p.callbackUrl, { [p.authName]: p.authValue }, {
        pipelineTasks: [{ taskType: "translation", config: { language: { sourceLanguage: source, targetLanguage: target }, serviceId: p.serviceId } }],
        inputData: { input: idx.map((j) => ({ source: texts[j] })) },
      });
      const outputs: Array<{ source: string; target: string }> = data?.pipelineResponse?.[0]?.output || [];
      outputs.forEach((o, k) => { if (o?.target) out[idx[k]] = o.target; });
    }
    lastError = "";
  } catch (e) {
    lastError = (e as Error).message;
    console.warn("Bhashini translate failed:", lastError);
    pipelines.clear(); // force a fresh pipeline lookup next time (keys rotate)
  }
  return out;
}

export async function translate(text: string, target: Lang): Promise<string> {
  const [r] = await translateMany([text], target);
  return r ?? text;
}
