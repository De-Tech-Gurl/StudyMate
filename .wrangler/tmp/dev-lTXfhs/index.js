var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/utils/openLibraryPreview.js
function normalizeBookIsbns(values = []) {
  const candidates = Array.isArray(values) ? values : [values];
  return [...new Set(candidates.map((value) => String(value || "").replace(/[^0-9Xx]/g, "").toUpperCase()).filter((value) => value.length === 10 || value.length === 13))].slice(0, 5);
}
__name(normalizeBookIsbns, "normalizeBookIsbns");
function getArchiveIdentifier(previewUrl) {
  if (!previewUrl) return "";
  try {
    const url = new URL(previewUrl);
    if (url.protocol !== "https:" || !["archive.org", "www.archive.org"].includes(url.hostname)) {
      return "";
    }
    const match = url.pathname.match(/^\/details\/([A-Za-z0-9._-]+)\/?$/);
    return match?.[1] || "";
  } catch {
    return "";
  }
}
__name(getArchiveIdentifier, "getArchiveIdentifier");
function parseBookPreviewResponse(data, isbns) {
  for (const isbn of normalizeBookIsbns(isbns)) {
    const book = data?.[`ISBN:${isbn}`];
    const archiveIdentifier = getArchiveIdentifier(book?.preview_url);
    if (archiveIdentifier && ["full", "restricted", "borrowable"].includes(book.preview)) {
      return {
        access: book.preview,
        archiveIdentifier,
        previewPageUrl: book.preview_url
      };
    }
  }
  return null;
}
__name(parseBookPreviewResponse, "parseBookPreviewResponse");
function getEditionArchiveIdentifier(editions = []) {
  for (const edition of editions) {
    const candidates = [
      edition.ocaid,
      ...Array.isArray(edition.ia) ? edition.ia : [],
      ...Array.isArray(edition.identifiers?.internet_archive) ? edition.identifiers.internet_archive : []
    ];
    const identifier = candidates.find(
      (candidate) => /^[A-Za-z0-9._-]+$/.test(String(candidate || ""))
    );
    if (identifier) return String(identifier);
  }
  return "";
}
__name(getEditionArchiveIdentifier, "getEditionArchiveIdentifier");

// worker/index.js
var UPSTREAM_TIMEOUT_MS = 7e3;
var UPSTREAM_CACHE_SECONDS = 900;
var SEARCH_FIELDS = [
  "key",
  "title",
  "author_name",
  "first_publish_year",
  "number_of_pages_median",
  "cover_i",
  "subject",
  "isbn",
  "edition_count"
].join(",");
var UpstreamError = class extends Error {
  static {
    __name(this, "UpstreamError");
  }
  constructor(message, status) {
    super(message);
    this.status = status;
  }
};
function jsonResponse(body, status = 200, cacheControl = "no-store") {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": cacheControl,
      "Content-Type": "application/json; charset=utf-8"
    }
  });
}
__name(jsonResponse, "jsonResponse");
async function fetchOpenLibraryJson(url, { allowNotFound = false } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, UPSTREAM_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: {
          "200-299": UPSTREAM_CACHE_SECONDS,
          404: 30
        }
      }
    });
    if (!response.ok) {
      if (allowNotFound && response.status === 404) return null;
      throw new UpstreamError(
        response.status === 429 ? "Open Library is rate-limiting requests. Try again shortly." : `Open Library returned HTTP ${response.status}.`,
        response.status === 429 ? 429 : 502
      );
    }
    return await response.json();
  } catch (error) {
    if (error instanceof UpstreamError) throw error;
    if (timedOut) {
      throw new UpstreamError("Open Library did not respond in time.", 504);
    }
    throw new UpstreamError("Could not reach Open Library from the API service.", 502);
  } finally {
    clearTimeout(timeout);
  }
}
__name(fetchOpenLibraryJson, "fetchOpenLibraryJson");
function publicBookResponse(body) {
  return jsonResponse(body, 200, "public, max-age=60, s-maxage=600, stale-while-revalidate=300");
}
__name(publicBookResponse, "publicBookResponse");
async function searchBooks(url) {
  const query = (url.searchParams.get("q") || "").trim();
  if (!query || query.length > 200) {
    return jsonResponse({ error: "Search text must be between 1 and 200 characters." }, 400);
  }
  const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "12", 10);
  const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(requestedLimit, 20)) : 12;
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    fields: SEARCH_FIELDS
  });
  const data = await fetchOpenLibraryJson(
    `https://openlibrary.org/search.json?${params.toString()}`
  );
  return publicBookResponse(data);
}
__name(searchBooks, "searchBooks");
async function findPreview(url) {
  const isbns = normalizeBookIsbns(
    (url.searchParams.get("isbns") || "").split(",")
  );
  const workMatch = (url.searchParams.get("workId") || "").match(/^(?:OL)?(\d+)W$/);
  const workId = workMatch ? `OL${workMatch[1]}W` : "";
  if (isbns.length === 0 && !workId) {
    return jsonResponse({ error: "A valid ISBN or Open Library work ID is required." }, 400);
  }
  if (isbns.length > 0) {
    const params2 = new URLSearchParams({
      bibkeys: isbns.map((isbn) => `ISBN:${isbn}`).join(","),
      jscmd: "viewapi",
      format: "json"
    });
    const data2 = await fetchOpenLibraryJson(
      `https://openlibrary.org/api/books?${params2.toString()}`,
      { allowNotFound: true }
    );
    const preview = parseBookPreviewResponse(data2 || {}, isbns);
    if (preview) return publicBookResponse(preview);
  }
  if (!workId) return publicBookResponse(null);
  const editions = await fetchOpenLibraryJson(
    `https://openlibrary.org/works/${workId}/editions.json?limit=20`,
    { allowNotFound: true }
  );
  if (!editions) return publicBookResponse(null);
  const entries = Array.isArray(editions?.entries) ? editions.entries : Array.isArray(editions?.docs) ? editions.docs : [];
  const archiveIdentifier = getEditionArchiveIdentifier(entries);
  if (archiveIdentifier) {
    return publicBookResponse({
      access: "unknown",
      archiveIdentifier,
      previewPageUrl: `https://archive.org/details/${encodeURIComponent(archiveIdentifier)}`
    });
  }
  const editionIsbns = normalizeBookIsbns(
    entries.flatMap((edition) => [
      ...edition.isbn_13 || [],
      ...edition.isbn_10 || [],
      ...edition.isbn || []
    ])
  );
  if (editionIsbns.length === 0) return publicBookResponse(null);
  const params = new URLSearchParams({
    bibkeys: editionIsbns.map((isbn) => `ISBN:${isbn}`).join(","),
    jscmd: "viewapi",
    format: "json"
  });
  const data = await fetchOpenLibraryJson(
    `https://openlibrary.org/api/books?${params.toString()}`,
    { allowNotFound: true }
  );
  return publicBookResponse(parseBookPreviewResponse(data || {}, editionIsbns));
}
__name(findPreview, "findPreview");
var worker_default = {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return jsonResponse(null, 204);
    }
    if (request.method !== "GET") {
      return jsonResponse({ error: "Only GET requests are supported." }, 405);
    }
    if (url.pathname === "/api/health") {
      return jsonResponse({ ok: true, service: "studymate-books-api" });
    }
    try {
      if (url.pathname === "/api/books/search") {
        return await searchBooks(url);
      }
      if (url.pathname === "/api/books/preview") {
        return await findPreview(url);
      }
      return jsonResponse({ error: "Not found." }, 404);
    } catch (error) {
      const status = error instanceof UpstreamError ? error.status : 502;
      return jsonResponse(
        { error: error.message || "Book service is temporarily unavailable." },
        status
      );
    }
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-4jqFXB/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-4jqFXB/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
