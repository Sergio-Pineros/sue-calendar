import { Capacitor } from "@capacitor/core";
import { todayISO } from "../iso-date";

export async function readPhoto(file: File) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error();
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.79);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function saveFile(blob: Blob) {
  const name = "Sue-" + todayISO() + ".sue";
  if (!Capacitor.isNativePlatform()) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    return;
  }
  const { Filesystem, Directory } = await import("@capacitor/filesystem");
  const { Share } = await import("@capacitor/share");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  const info = { path: name, directory: Directory.Cache };
  const { uri } = await Filesystem.writeFile({ ...info, data });
  try {
    await Share.share({ files: [uri], title: "Cuaderno de Sué" });
  } finally {
    await Filesystem.deleteFile(info).catch(() => {});
  }
}
