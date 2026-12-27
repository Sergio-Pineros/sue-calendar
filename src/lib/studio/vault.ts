import { openDB, type IDBPDatabase } from "idb";
import {
  archiveSchema,
  bookSchema,
  fresh,
  photoSchema,
  type Archive,
  type Book,
} from "./model";

type Packet = { iv: Uint8Array<ArrayBuffer>; body: ArrayBuffer };
const store = "vault";
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const random = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));
async function seal(
  key: CryptoKey,
  label: string,
  object: unknown,
): Promise<Packet> {
  const iv = random(12);
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(label) },
    key,
    encoder.encode(JSON.stringify(object)),
  );
  return { iv, body };
}
async function open(key: CryptoKey, label: string, { iv, body }: Packet) {
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(label) },
    key,
    body,
  );
  return JSON.parse(decoder.decode(clear)) as unknown;
}

// The device key stays in this origin. Backups use an independent passphrase.
export class Vault {
  private constructor(
    private db: IDBPDatabase,
    private key: CryptoKey,
    private revision: number,
  ) {}
  static async connect() {
    const db = await openDB("sue-journal", 1, {
      upgrade(db) {
        db.createObjectStore(store);
      },
    });
    const generated = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
    const tx = db.transaction(store, "readwrite");
    const existing: CryptoKey | undefined = await tx.store.get("key");
    const revision = (await tx.store.get("revision")) ?? 0;
    if (!existing && revision) throw Error("Falta la llave del cuaderno.");
    if (!existing) await tx.store.put(generated, "key");
    const raw = await tx.store.get("book");
    await tx.done;
    const key = existing ?? generated;
    const book = raw ? bookSchema.parse(await open(key, "book", raw)) : fresh();
    return { vault: new Vault(db, key, revision), book };
  }
  close() {
    this.db.close();
  }
  async photo(iso: string) {
    const packet = await this.db.get(store, "photo/" + iso);
    if (!packet) throw Error("No se encontró la foto.");
    return photoSchema.parse(await open(this.key, iso, packet));
  }
  async snapshot(book: Book): Promise<Archive> {
    const photos: Record<string, string> = {};
    for (const iso of Object.keys(book.days))
      if (book.days[iso].photo) photos[iso] = await this.photo(iso);
    if (((await this.db.get(store, "revision")) ?? 0) !== this.revision)
      throw Error("Recarga Sué para actualizar el cuaderno.");
    return { version: 1, book, photos };
  }
  async save(
    book: Book,
    photos: Record<string, string | null> = {},
    replace = false,
  ) {
    const packet = await seal(this.key, "book", bookSchema.parse(book));
    const images = new Map<string, Packet | null>();
    for (const [iso, data] of Object.entries(photos))
      images.set(
        "photo/" + iso,
        data ? await seal(this.key, iso, photoSchema.parse(data)) : null,
      );
    const tx = this.db.transaction(store, "readwrite");
    if (((await tx.store.get("revision")) ?? 0) !== this.revision)
      throw Error("El cuaderno cambió en otra ventana. Recarga Sué.");
    if (replace) await tx.store.clear();
    await tx.store.put(this.key, "key");
    for (const [name, data] of images) {
      if (data) await tx.store.put(data, name);
      else await tx.store.delete(name);
    }
    await tx.store.put(packet, "book");
    await tx.store.put(this.revision + 1, "revision");
    await tx.done;
    this.revision++;
  }
}
const header = encoder.encode("SUE-JOURNAL-1");
async function backupKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (password.length < 10) throw Error("Usa al menos 10 caracteres.");
  const secret = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, hash: "SHA-256", iterations: 600000 },
    secret,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function pack(archive: Archive, password: string) {
  const salt = random(16);
  const packet = await seal(
    await backupKey(password, salt),
    "backup",
    archiveSchema.parse(archive),
  );
  return new Blob([header, salt, packet.iv, packet.body], {
    type: "application/octet-stream",
  });
}
export async function unpack(file: Blob, password: string) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (header.some((byte, i) => bytes[i] !== byte))
    throw Error("Archivo de otro formato.");
  const i = header.length;
  const key = await backupKey(password, bytes.slice(i, i + 16));
  return archiveSchema.parse(
    await open(key, "backup", {
      iv: bytes.slice(i + 16, i + 28),
      body: bytes.buffer.slice(i + 28),
    }),
  );
}
