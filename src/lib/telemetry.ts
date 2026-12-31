export type TelemetryEventKind =
  | "webgl_capability"
  | "world_entered"
  | "portal_traveled"
  | "generation_completed"
  | "generation_failed"
  | "fps_sample"
  | "client_error";

export interface TelemetryEvent {
  readonly kind: TelemetryEventKind;
  readonly timestamp: string;
  readonly attributes: Readonly<Record<string, string | number | boolean>>;
}

export type TelemetrySink = (event: TelemetryEvent) => void;

const MAX_BUFFER_SIZE = 100;
const eventBuffer: TelemetryEvent[] = [];
let customSink: TelemetrySink | null = null;

/**
 * Registers an optional privacy-safe telemetry sink (e.g., future analytics or logging).
 * By default, events remain strictly in a bounded local ring buffer and never leave the device.
 */
export function setTelemetrySink(sink: TelemetrySink | null): void {
  customSink = sink;
}

export function recordTelemetry(
  kind: TelemetryEventKind,
  attributes: Readonly<Record<string, string | number | boolean>> = {},
): TelemetryEvent {
  const safeAttributes: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(attributes)) {
    if (/key|token|secret|password|email|prompt/i.test(key)) {
      continue;
    }
    safeAttributes[key.slice(0, 48)] = typeof value === "string" ? value.slice(0, 120) : value;
  }

  const event: TelemetryEvent = {
    kind,
    timestamp: new Date().toISOString(),
    attributes: safeAttributes,
  };

  if (eventBuffer.length >= MAX_BUFFER_SIZE) {
    eventBuffer.shift();
  }
  eventBuffer.push(event);
  customSink?.(event);
  return event;
}

export function getTelemetrySnapshot(): readonly TelemetryEvent[] {
  return [...eventBuffer];
}

export function clearTelemetryBuffer(): void {
  eventBuffer.length = 0;
}
