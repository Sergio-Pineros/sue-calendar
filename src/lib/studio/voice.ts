import type { Book, Intention } from "./model";
import type { Wllama } from "@wllama/wllama";

// In-memory only. Never include names, notes, photos, calendar text, or identifiers.
const options: Record<Intention, string[]> = {
  Crear: ["Esboza una idea", "Prueba dos versiones", "Empieza con un detalle"],
  Revisar: [
    "Revisa el inicio",
    "Elige una parte para pulir",
    "Compara dos versiones",
  ],
  Organizar: [
    "Escribe el siguiente paso",
    "Separa lo esencial",
    "Ordena tus materiales",
  ],
  Pausar: [
    "Mira por la ventana",
    "Busca un rato de silencio",
    "Escucha los sonidos a tu alrededor",
  ],
};
export function voicePrompt(
  goal: Intention,
  voice: Book["voice"],
  minutes: number,
) {
  return (
    "Elige una sola idea para un bloque de " +
    minutes +
    " minutos. Intención " +
    goal +
    ". Tono " +
    voice +
    ". Elige el índice de la opción que mejor encaje. " +
    options[goal].map((s, i) => i + " " + s).join(". ")
  );
}
export function phrase(goal: Intention, voice: Book["voice"], index: number) {
  const action = options[goal][index];
  if (!action || voice === "En silencio") return "";
  if (voice === "Directa") return action + ".";
  const first = action.charAt(0).toLowerCase() + action.slice(1);
  if (voice === "Curiosa")
    return "¿Y si " + first.replace(/^([^ ]+)/, "$1s") + "?";
  return action + ", a tu ritmo.";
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
