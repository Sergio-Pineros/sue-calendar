import { registerPlugin } from "@capacitor/core";
export const nativeStudio = registerPlugin<{
  playback(): Promise<void>;
  compose(input: {
    title: string;
    start: number;
    end: number;
    allDay: boolean;
  }): Promise<{ status: "saved" | "opened" | "cancelled" }>;
}>("SueStudio");
