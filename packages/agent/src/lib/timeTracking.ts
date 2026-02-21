export type Command = "start" | "stop" | "status" | "unknown";

export function parseCommand(text: string): Command {
  const cleaned = text
    .replace(/<[^>]*>/g, "") // strip HTML tags
    .replace(/@[\w-]+/g, "") // strip @mentions
    .trim()
    .toLowerCase();

  if (/\b(start|begin|track)\b/.test(cleaned)) return "start";
  if (/\b(stop|end|pause|finish)\b/.test(cleaned)) return "stop";
  if (/\b(status|check|time|running)\b/.test(cleaned)) return "status";

  return "unknown";
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (hours === 0 && minutes === 0) parts.push(`${secs}s`);

  return parts.join(" ");
}
