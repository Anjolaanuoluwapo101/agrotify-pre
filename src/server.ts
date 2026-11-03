import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import {
  DEEPSEEK_API_ORIGIN,
  DEEPSEEK_PROXY_PATH,
  DEFAULT_PLANTVILLAGE_API_ORIGIN,
  PLANTVILLAGE_API_PATH_PREFIX,
} from "./lib/plantvillage-config";

type Env = Record<string, unknown> | undefined;
type StreamRequestInit = RequestInit & { duplex?: "half" };

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m as { default?: ServerEntry }).default ?? (m as unknown as ServerEntry),
    );
  }
  return serverEntryPromise;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function readEnv(env: Env, key: string): string | undefined {
  const fromBindings = env?.[key];
  if (typeof fromBindings === "string" && fromBindings.length > 0) return fromBindings;

  if (typeof process !== "undefined") {
    const fromProcess = process.env?.[key];
    if (fromProcess) return fromProcess;
  }

  return undefined;
}

function normalizeOrigin(value: string): string {
  return value.replace(/\/+$/, "");
}

function jsonError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function copyHeader(source: Headers, target: Headers, name: string): void {
  const value = source.get(name);
  if (value) target.set(name, value);
}

async function proxyPlantVillage(request: Request, env: Env): Promise<Response> {
  try {
    const origin = normalizeOrigin(
      readEnv(env, "PLANTVILLAGE_API_ORIGIN") ?? DEFAULT_PLANTVILLAGE_API_ORIGIN,
    );
    const incoming = new URL(request.url);
    const target = new URL(`${origin}${incoming.pathname}${incoming.search}`);

    const headers = new Headers();
    copyHeader(request.headers, headers, "accept");
    copyHeader(request.headers, headers, "accept-language");
    copyHeader(request.headers, headers, "content-type");
    headers.set("origin", origin);
    headers.set("referer", `${origin}/`);

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const init: StreamRequestInit = {
      method: request.method,
      headers,
      redirect: "manual",
    };
    if (hasBody && request.body) {
      init.body = request.body;
      init.duplex = "half";
    }

    const upstream = await fetch(target.toString(), init as RequestInit);

    const responseHeaders = new Headers();
    copyHeader(upstream.headers, responseHeaders, "content-type");
    copyHeader(upstream.headers, responseHeaders, "cache-control");
    if (!responseHeaders.has("cache-control")) {
      responseHeaders.set("cache-control", "no-cache");
    }
    if (upstream.headers.get("content-type")?.includes("text/event-stream")) {
      responseHeaders.set("x-accel-buffering", "no");
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("PlantVillage proxy error:", error);
    return jsonError(502, "PlantVillage API is unreachable");
  }
}

async function proxyDeepSeek(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return jsonError(405, "Method not allowed");
  }

  const apiKey = readEnv(env, "DEEPSEEK_API_KEY");
  if (!apiKey) {
    console.error("DeepSeek proxy: DEEPSEEK_API_KEY is not configured");
    return jsonError(500, "DEEPSEEK_API_KEY is not configured");
  }

  try {
    const headers = new Headers();
    copyHeader(request.headers, headers, "accept");
    headers.set("content-type", "application/json");
    headers.set("authorization", `Bearer ${apiKey}`);

    const init: StreamRequestInit = {
      method: "POST",
      headers,
      redirect: "manual",
    };
    if (request.body) {
      init.body = request.body;
      init.duplex = "half";
    }

    const upstream = await fetch(`${DEEPSEEK_API_ORIGIN}/v1/chat/completions`, init as RequestInit);

    const responseHeaders = new Headers();
    copyHeader(upstream.headers, responseHeaders, "content-type");

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("DeepSeek proxy error:", error);
    return jsonError(502, "DeepSeek API is unreachable");
  }
}

function isPath(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isCatastrophicSsrErrorBody(body: string, responseStatus: number): boolean {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }

  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return false;
  }

  const fields = payload as Record<string, unknown>;
  const expectedKeys = new Set(["message", "status", "unhandled"]);
  if (!Object.keys(fields).every((key) => expectedKeys.has(key))) {
    return false;
  }

  return (
    fields.unhandled === true &&
    fields.message === "HTTPError" &&
    (fields.status === undefined || fields.status === responseStatus)
  );
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isCatastrophicSsrErrorBody(body, response.status)) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return brandedErrorResponse();
}

export default {
  async fetch(request: Request, env: Env, ctx: unknown) {
    const pathname = new URL(request.url).pathname;

    if (isPath(pathname, DEEPSEEK_PROXY_PATH)) {
      return proxyDeepSeek(request, env);
    }

    if (isPath(pathname, PLANTVILLAGE_API_PATH_PREFIX)) {
      return proxyPlantVillage(request, env);
    }

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return brandedErrorResponse();
    }
  },
};
