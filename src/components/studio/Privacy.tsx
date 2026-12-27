"use client";
import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { pack, unpack } from "@/lib/studio/vault";
import { saveFile } from "@/lib/studio/files";
import { fresh, voices, type Archive } from "@/lib/studio/model";
import { useStudio } from "./Studio";

export function Privacy() {
  const { book, vault, busy, save, close } = useStudio();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<Archive | "erase" | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [info, setInfo] = useState("");
  const disabled = waiting || busy || !vault;
  async function copy(file?: File) {
    if (!vault) return;
    setWaiting(true);
    setInfo("");
    setPending(null);
    try {
      if (file) setPending(await unpack(file, password));
      else {
        await saveFile(await pack(await vault.snapshot(book), password));
        setInfo("Guarda el archivo .sue y tu contraseña por separado.");
      }
      setPassword("");
    } catch {
      setInfo(
        file
          ? "Revisa la contraseña o el archivo. Tu cuaderno sigue intacto."
          : "No se completó la copia. Revisa el espacio libre e inténtalo otra vez.",
      );
    } finally {
      setWaiting(false);
    }
  }
  async function replace() {
    if (!pending) return;
    const reset = pending === "erase";
    if (
      await save(
        reset ? fresh() : pending.book,
        reset ? {} : pending.photos,
        true,
      )
    )
      close();
  }
  return (
    <div className="studio-stack">
      <h2>Tu cuaderno es tuyo.</h2>
      <p>
        Las fotos, las llamas, los trazos y las pistas se guardan cifrados en
        esta app. La llave también está en el dispositivo. Quien abra Sué puede
        ver el cuaderno.
      </p>
      <p>
        El calendario se guarda aparte, sin cifrado adicional. Esta copia solo
        incluye el cuaderno y el taller.
      </p>
      <section>
        <h3>Voz de las sugerencias</h3>
        <div className="studio-chips">
          {voices.map((v) => (
            <button
              key={v}
              aria-pressed={v === book.voice}
              disabled={disabled}
              onClick={() => save({ ...book, voice: v })}
            >
              {v}
            </button>
          ))}
        </div>
        <p className="small">
          Reglas locales usan tu última llama, las tareas y los bloques que te
          sirvieron. La foto y el texto del diario quedan fuera.
        </p>
      </section>
      <section className="journal-box">
        <h3>Copia con contraseña</h3>
        <p className="small">
          Si pierdes la contraseña, no podremos recuperar el archivo. Haz una
          copia antes de eliminar la app o limpiar sus datos.
        </p>
        <input
          type="password"
          autoComplete="new-password"
          className="studio-input"
          aria-label="Contraseña de la copia"
          placeholder="Mínimo 10 caracteres"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="studio-row split">
          <button
            disabled={disabled || password.length < 10}
            className="back-link"
            onClick={() => copy()}
          >
            <Download size={17} />
            Exportar
          </button>
          <label
            className="attach"
            aria-disabled={disabled || password.length < 10}
          >
            <Upload size={17} />
            Restaurar
            <input
              type="file"
              disabled={disabled || password.length < 10}
              aria-label="Restaurar"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void copy(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p role="status">{waiting ? "Procesando…" : info}</p>
      </section>
      {pending ? (
        <section className="journal-box">
          <h3>
            {pending === "erase"
              ? "¿Borrar todo el cuaderno y el taller?"
              : "¿Reemplazar el cuaderno por " +
                Object.keys(pending.book.days).length +
                " páginas?"}
          </h3>
          <p>
            Perderás los datos actuales del cuaderno y el taller. Esta acción es
            irreversible.
          </p>
          <div className="studio-row split">
            <button onClick={() => setPending(null)}>Cancelar</button>
            <button className="danger" disabled={disabled} onClick={replace}>
              {pending === "erase" ? "Confirmar borrado" : "Reemplazar"}
            </button>
          </div>
        </section>
      ) : (
        <button
          className="danger"
          disabled={disabled}
          onClick={() => setPending("erase")}
        >
          Borrar cuaderno y taller
        </button>
      )}
    </div>
  );
}
