/* ==========================================================================
   wire.js — Safe escaping, formatting, and persistent Azure REST Wire-Trace
   ========================================================================== */
(function () {
  "use strict";

  const wireEntries = [];
  let selectedWireId = null;
  let seqId = 1;

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    if (bytes == null || Number.isNaN(Number(bytes))) return "—";
    const n = Number(bytes);
    if (n === 0) return "0 B";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function formatMs(ms) {
    if (ms == null || Number.isNaN(Number(ms))) return "—";
    return `${Math.round(Number(ms))} ms`;
  }

  function highlightJson(obj) {
    let raw;
    try {
      raw = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
    } catch (_err) {
      raw = String(obj);
    }
    if (raw.length > 14000) {
      raw = `${raw.slice(0, 14000)}\n... [truncated for ribbon display]`;
    }
    const safe = escapeHtml(raw);
    return safe.replace(
      /(&quot;(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\&])*?&quot;(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        if (match.startsWith("&quot;")) {
          if (match.endsWith(":")) {
            return `<span class="jk">${match}</span>`;
          }
          return `<span class="js">${match}</span>`;
        }
        if (/true|false|null/.test(match)) {
          return `<span class="jb">${match}</span>`;
        }
        return `<span class="jn">${match}</span>`;
      }
    );
  }

  function renderWireRibbon() {
    const countBadge = document.getElementById("wire-count-badge");
    const latestMethod = document.getElementById("wire-latest-method");
    const latestUrl = document.getElementById("wire-latest-url");
    const latestLat = document.getElementById("wire-latest-lat");
    const listEl = document.getElementById("wire-list");
    const detailEl = document.getElementById("wire-detail");

    if (countBadge) countBadge.textContent = String(wireEntries.length);

    const latest = wireEntries[0];
    if (latest) {
      if (latestMethod) {
        latestMethod.textContent = `${latest.displayMethod} ${latest.status}`;
        latestMethod.className = `tag mono ${latest.ok ? "tag-emerald" : "tag-crimson"}`;
      }
      if (latestUrl) latestUrl.textContent = latest.displayUrl;
      if (latestLat) latestLat.textContent = formatMs(latest.latencyMs);
    } else {
      if (latestMethod) {
        latestMethod.textContent = "IDLE";
        latestMethod.className = "tag tag-cobalt mono";
      }
      if (latestUrl) latestUrl.textContent = "No calls captured yet";
      if (latestLat) latestLat.textContent = "";
    }

    if (!listEl || !detailEl) return;

    listEl.innerHTML = wireEntries
      .map((entry) => {
        const activeCls = entry.id === selectedWireId ? " is-selected" : "";
        const statusCls = entry.ok ? "tag-emerald" : "tag-crimson";
        return (
          `<button class="wire-entry${activeCls}" type="button" data-wire-id="${entry.id}">` +
          `<span class="tag ${statusCls} mono">${escapeHtml(entry.displayMethod)}</span>` +
          `<span class="wire-entry-url mono">${escapeHtml(entry.displayUrl)}</span>` +
          `<span class="mono muted">${escapeHtml(formatMs(entry.latencyMs))}</span>` +
          `</button>`
        );
      })
      .join("");

    const selected = wireEntries.find((e) => e.id === selectedWireId) || latest;
    if (!selected) {
      detailEl.innerHTML =
        '<div class="empty-hint">Select a captured call on the left to inspect its Azure REST request and response JSON.</div>';
      return;
    }

    const reqPayload = selected.azureCall
      ? {
          azureRest: `${selected.azureCall.method} ${selected.azureCall.url}`,
          headers: selected.azureCall.headers || {},
          body: selected.azureCall.body || null,
        }
      : {
          localApi: `${selected.method} ${selected.url}`,
          body: selected.requestBody || null,
        };

    detailEl.innerHTML =
      `<div class="json-pane">` +
      `<div class="json-pane-head">Request (${escapeHtml(selected.displayMethod)} · ${escapeHtml(selected.timestamp)})</div>` +
      `<pre class="json-pre">${highlightJson(reqPayload)}</pre>` +
      `</div>` +
      `<div class="json-pane">` +
      `<div class="json-pane-head">Response (${escapeHtml(String(selected.status))} · ${escapeHtml(formatMs(selected.latencyMs))})</div>` +
      `<pre class="json-pre">${highlightJson(selected.responseBody)}</pre>` +
      `</div>`;
  }

  function recordWire(entry) {
    wireEntries.unshift(entry);
    if (wireEntries.length > 40) wireEntries.pop();
    selectedWireId = entry.id;
    renderWireRibbon();
  }

  async function labFetch(url, options) {
    const opts = options || {};
    const method = (opts.method || "GET").toUpperCase();
    let parsedReq = null;
    if (opts.body && typeof opts.body === "string") {
      try {
        parsedReq = JSON.parse(opts.body);
      } catch (_e) {
        parsedReq = opts.body;
      }
    }

    const t0 = performance.now();
    let resp;
    let data = null;
    let ok = false;
    let status = 0;

    try {
      resp = await fetch(url, opts);
      status = resp.status;
      ok = resp.ok;
      const text = await resp.text();
      try {
        data = text ? JSON.parse(text) : {};
      } catch (_e) {
        data = { rawText: text };
      }
    } catch (err) {
      const elapsed = performance.now() - t0;
      recordWire({
        id: seqId++,
        method,
        url,
        displayMethod: method,
        displayUrl: url,
        status: "ERR",
        ok: false,
        latencyMs: elapsed,
        timestamp: new Date().toLocaleTimeString(),
        requestBody: parsedReq,
        responseBody: { error: String(err) },
        azureCall: null,
      });
      throw err;
    }

    const elapsed = performance.now() - t0;
    const azureCall = data && typeof data === "object" ? data.azureCall || null : null;

    recordWire({
      id: seqId++,
      method,
      url,
      displayMethod: azureCall ? azureCall.method : method,
      displayUrl: azureCall ? azureCall.url : url,
      status,
      ok,
      latencyMs: elapsed,
      timestamp: new Date().toLocaleTimeString(),
      requestBody: parsedReq,
      responseBody: data,
      azureCall,
    });

    if (!ok) {
      const detail = (data && (data.detail || data.error)) || `HTTP ${status}`;
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return data;
  }

  function initWireControls() {
    const ribbon = document.getElementById("wire-ribbon");
    const barBtn = document.getElementById("btn-wire-bar-toggle");
    const topBtn = document.getElementById("btn-wire-toggle");
    const clearBtn = document.getElementById("btn-wire-clear");
    const listEl = document.getElementById("wire-list");

    function setOpen(open) {
      if (!ribbon) return;
      ribbon.classList.toggle("is-collapsed", !open);
      if (barBtn) barBtn.setAttribute("aria-expanded", String(open));
      if (topBtn) topBtn.setAttribute("aria-expanded", String(open));
    }

    function toggle() {
      if (!ribbon) return;
      setOpen(ribbon.classList.contains("is-collapsed"));
    }

    if (barBtn) barBtn.addEventListener("click", toggle);
    if (topBtn) topBtn.addEventListener("click", toggle);
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        wireEntries.length = 0;
        selectedWireId = null;
        renderWireRibbon();
      });
    }
    if (listEl) {
      listEl.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-wire-id]");
        if (!btn) return;
        selectedWireId = Number(btn.getAttribute("data-wire-id"));
        renderWireRibbon();
      });
    }
  }

  window.LabWire = {
    escapeHtml,
    formatBytes,
    formatMs,
    highlightJson,
    labFetch,
    initWireControls,
  };
})();
