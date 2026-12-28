import { intentionLabels, voiceLabels, type Book, type Intention } from "./model";
import type { Wllama } from "@wllama/wllama";

// In-memory only. Never include names, notes, photos, calendar text, or identifiers.
const options: Record<Intention, string[]> = {
  Crear: ["Sketch an idea", "Try two versions", "Start with one detail"],
  Revisar: [
    "Review the beginning",
    "Choose one part to polish",
    "Compare two versions",
  ],
  Organizar: [
    "Write down the next step",
    "Identify what's essential",
    "Organize your materials",
  ],
  Pausar: [
    "Look out the window",
    "Find a quiet moment",
    "Listen to the sounds around you",
  ],
};
export function voicePrompt(
  goal: Intention,
  voice: Book["voice"],
  minutes: number,
) {
  return (
    "Choose one idea for a " +
    minutes +
    "-minute session. Intention: " +
    intentionLabels[goal] +
    ". Voice: " +
    voiceLabels[voice] +
    ". Choose the index of the option that fits best. " +
    options[goal].map((s, i) => i + " " + s).join(". ")
  );
}
export function phrase(goal: Intention, voice: Book["voice"], index: number) {
  const action = options[goal][index];
  if (!action || voice === "En silencio") return "";
  if (voice === "Directa") return action + ".";
  const first = action.charAt(0).toLowerCase() + action.slice(1);
  if (voice === "Curiosa")
    return "What if you " + first + "?";
  return action + ", at your own pace.";
}
export async function localChoice(
  file: File,
  goal: Intention,
  voice: Book["voice"],
  minutes: number,
  signal: AbortSignal,
) {
  if (
    file.size > 384 * 1024 * 1024 ||
    new TextDecoder().decode(await file.slice(0, 4).arrayBuffer()) !== "GGUF"
  )
    throw Error("GGUF");
  const { Wllama } = await import("@wllama/wllama");
  const noop = () => {};
  const model: Wllama = new Wllama(
    { default: new URL("/runtime/wllama.wasm", window.location.href).href },
    {
      allowOffline: true,
      suppressNativeLog: true,
      logger: { debug: noop, log: noop, warn: noop, error: noop },
    },
  );
  try {
    await model.loadModel([file], {
      n_threads: 1,
      n_gpu_layers: 0,
      n_ctx: 512,
      n_batch: 64,
      n_ubatch: 64,
      warmup: false,
    });
    if (signal.aborted) return "";
    const reply = await model.createChatCompletion({
      messages: [{ role: "user", content: voicePrompt(goal, voice, minutes) }],
      max_tokens: 18,
      temperature: 0.15,
      abortSignal: signal,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "choice",
          strict: true,
          schema: {
            type: "object",
            properties: { choice: { type: "integer", enum: [0, 1, 2] } },
            required: ["choice"],
            additionalProperties: false,
          },
        },
      },
    });
    const result = JSON.parse(reply.choices[0].message.content ?? "{}");
    if (!Number.isInteger(result.choice)) return "";
    return phrase(goal, voice, result.choice);
  } finally {
    await model.exit().catch(() => {});
  }
}
