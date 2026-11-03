/**
 * PlantVillage LLM API Client — TypeScript (Browser)
 * Base URL: https://llm.plantvillageplus.coop/api/v2
 *
 * The app routes requests through its own same-origin `/api/v2` proxy (Vite dev
 * server in development, Cloudflare Worker in production) to avoid browser CORS
 * restrictions and keep upstream credentials server-side.
 *
 * @example
 * import { PlantVillageClient } from "./plantvillage-llm.ts";
 *
 * const client = new PlantVillageClient();
 * const sessionId = await client.createSession();
 * const answer = await client.ask(sessionId, "How do I treat late blight?");
 */

import {
  DEFAULT_PLANTVILLAGE_API_ORIGIN,
  PLANTVILLAGE_API_PATH_PREFIX,
} from "@/lib/plantvillage-config";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ClientOptions {
  /** Override the API base URL. Default: https://llm.plantvillageplus.coop/api/v2 */
  baseUrl?: string;
  /** Fetch credentials mode. Default: "include" (required for cookie-based auth) */
  credentials?: RequestCredentials;
}

export interface AskOptions {
  /** Controls response verbosity. Default: "medium" */
  responseLength?: "short" | "medium" | "long";
  /** Optional image file to attach to the message */
  file?: File | Blob;
}

export interface ConversationMessage {
  message_id: string;
  conversation_id: string;
  /** ISO 8601 timestamp */
  ts: string;
  sequence_number: number;
  role: "user" | "assistant";
  text_content: string;
  /** Only set on user messages that included an uploaded image */
  image_id: string | null;
  rag_sources: unknown[];
  external_sources: unknown[];
  reaction: string | null;
  reaction_reason: string | null;
  reaction_tags: string[] | null;
  merch_recommendations: unknown | null;
  event_recommendations: unknown | null;
  newsletter_recommendations: unknown | null;
}

export type OnChunk = (chunk: string) => void;

// ---------------------------------------------------------------------------
// Error class
// ---------------------------------------------------------------------------

export class PlantVillageError extends Error {
  /** HTTP status code, or 0 for non-HTTP errors */
  public readonly statusCode: number;
  /** Raw response body for debugging */
  public readonly body: string;

  constructor(message: string, statusCode: number, body = "") {
    super(message);
    this.name = "PlantVillageError";
    this.statusCode = statusCode;
    this.body = body;
    // Restore prototype chain (required when extending Error in TS)
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// ---------------------------------------------------------------------------
// SSE stream reader
// ---------------------------------------------------------------------------

/**
 * Reads a ReadableStream as Server-Sent Events, calling onChunk for each data payload.
 * Handles multi-line events, partial chunks, and the [DONE] sentinel.
 */
async function readSSEStream(body: ReadableStream<Uint8Array>, onChunk: OnChunk): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // SSE events are separated by double newlines
      const parts = buffer.split(/\n\n/);
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        for (const line of part.split("\n")) {
          if (line.startsWith("data: ")) {
            const payload = line.slice(6).trim();
            if (payload && payload !== "[DONE]") {
              onChunk(payload);
            }
          }
        }
      }
    }

    // Flush any remaining buffer
    if (buffer.trim()) {
      for (const line of buffer.split("\n")) {
        if (line.startsWith("data: ")) {
          const payload = line.slice(6).trim();
          if (payload && payload !== "[DONE]") {
            onChunk(payload);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

const DEFAULT_BASE_URL = `${DEFAULT_PLANTVILLAGE_API_ORIGIN}${PLANTVILLAGE_API_PATH_PREFIX}`;

export class PlantVillageClient {
  private readonly baseUrl: string;
  private readonly credentials: RequestCredentials;

  constructor({ baseUrl = DEFAULT_BASE_URL, credentials = "include" }: ClientOptions = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.credentials = credentials;
  }

  // -------------------------------------------------------------------------
  // Internal helpers
  // -------------------------------------------------------------------------

  private async _get(
    path: string,
    params: Record<string, string> = {},
    extraHeaders: Record<string, string> = {},
  ): Promise<Response> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { accept: "application/json", ...extraHeaders },
      credentials: this.credentials,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new PlantVillageError(`GET ${path} failed (${res.status})`, res.status, body);
    }

    return res;
  }

  private async _post(
    path: string,
    params: Record<string, string> = {},
    jsonBody: unknown = null,
    extraHeaders: Record<string, string> = {},
  ): Promise<Response> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

    const headers: Record<string, string> = { accept: "application/json", ...extraHeaders };
    const body = jsonBody !== null ? JSON.stringify(jsonBody) : null;
    if (body) headers["content-type"] = "application/json";

    const res = await fetch(url.toString(), {
      method: "POST",
      headers,
      body,
      credentials: this.credentials,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new PlantVillageError(`POST ${path} failed (${res.status})`, res.status, text);
    }

    return res;
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Create a new chat session.
   *
   * @returns The session UUID to pass to all subsequent calls.
   *
   * @example
   * const sessionId = await client.createSession();
   */
  async createSession(): Promise<string> {
    const res = await this._post("/create_session");
    const data = await res.json();
    const id: unknown = data?.session_id ?? data?.id ?? data;

    if (!id || typeof id !== "string") {
      throw new PlantVillageError(
        "createSession: could not parse session_id from response",
        0,
        JSON.stringify(data),
      );
    }

    return id;
  }

  /**
   * Send a question and stream the assistant's response chunk-by-chunk.
   *
   * @param sessionId - From {@link createSession}
   * @param question  - The question text
   * @param options   - {@link AskOptions}
   * @param onChunk   - Called with each SSE data payload as it arrives
   *
   * @example
   * // Text only
   * await client.askStream(sessionId, "What causes cassava mosaic disease?", {}, (chunk) => {
   *   outputEl.textContent += chunk;
   * });
   *
   * @example
   * // With image
   * const file = (inputEl as HTMLInputElement).files![0];
   * await client.askStream(sessionId, "What disease is this?", { file }, (chunk) => {
   *   outputEl.textContent += chunk;
   * });
   */
  async askStream(
    sessionId: string,
    question: string,
    options: AskOptions = {},
    onChunk: OnChunk,
  ): Promise<void> {
    const { responseLength = "medium", file } = options;

    const url = new URL(`${this.baseUrl}/ask_stream`);
    url.searchParams.set("session_id", sessionId);

    const formData = new FormData();
    formData.append("question", question);
    formData.append("response_length", responseLength);
    if (file) formData.append("file", file);

    const res = await fetch(url.toString(), {
      method: "POST",
      headers: { accept: "text/event-stream" },
      body: formData,
      credentials: this.credentials,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new PlantVillageError(`askStream failed (${res.status})`, res.status, text);
    }

    if (!res.body) {
      throw new PlantVillageError("askStream: response body is null", 0);
    }

    await readSSEStream(res.body, onChunk);
  }

  /**
   * Send a question and return the full response as a string.
   * Convenience wrapper around {@link askStream}.
   *
   * @param sessionId - From {@link createSession}
   * @param question  - The question text
   * @param options   - {@link AskOptions}
   * @returns The complete assistant response
   *
   * @example
   * const answer = await client.ask(sessionId, "How do I treat late blight?");
   * console.log(answer);
   */
  async ask(sessionId: string, question: string, options: AskOptions = {}): Promise<string> {
    const chunks: string[] = [];
    await this.askStream(sessionId, question, options, (chunk) => chunks.push(chunk));
    return chunks.join("");
  }

  /**
   * Fetch the full conversation history for a session.
   *
   * @param sessionId - From {@link createSession}
   * @returns Array of {@link ConversationMessage} objects in chronological order
   *
   * @example
   * const history = await client.getConversationHistory(sessionId);
   * for (const msg of history) {
   *   console.log(`[${msg.role}] ${msg.text_content}`);
   * }
   */
  async getConversationHistory(sessionId: string): Promise<ConversationMessage[]> {
    const res = await this._get("/conversation_history", { session_id: sessionId });
    return res.json() as Promise<ConversationMessage[]>;
  }

  /**
   * Resolve the URL for an image attached to a user message.
   * Only user messages with a non-null `image_id` need this.
   *
   * @param sessionId - From {@link createSession}
   * @param imageId   - From {@link ConversationMessage.image_id}
   * @returns A URL string pointing to the image
   *
   * @example
   * const history = await client.getConversationHistory(sessionId);
   * for (const msg of history) {
   *   if (msg.image_id) {
   *     const url = await client.getImageUrl(sessionId, msg.image_id);
   *     imgEl.src = url;
   *   }
   * }
   */
  async getImageUrl(sessionId: string, imageId: string): Promise<string> {
    const res = await this._get("/image_url", {
      session_id: sessionId,
      image_id: imageId,
    });

    const data = await res.json();
    const url: unknown = data?.url ?? data?.image_url ?? data;

    if (!url || typeof url !== "string") {
      throw new PlantVillageError(
        "getImageUrl: could not parse URL from response",
        0,
        JSON.stringify(data),
      );
    }

    return url;
  }
}
