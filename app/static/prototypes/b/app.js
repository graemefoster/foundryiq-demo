/* app.js — Foundry IQ Spatial Architecture Canvas Controller
 * Connects live /api/* endpoints to the Spatial Architecture Map and 7 Split-Stage Playgrounds.
 * Safe DOM rendering throughout (zero untrusted innerHTML).
 */

import { STAGE_META, drawOverviewConnections, renderStageDiagram } from "./diagrams.js";

const VALID_STAGES = new Set(["overview", "skills", "vectors", "kb", "entity", "topic", "agent", "scaling"]);

const state = {
  view: "overview",
  scalePresent: false,
  step: 0,
  submode: null,
  config: null,
  skillsOverview: null,
  vectorsStats: null,
  graphOverview: null,
  authUsers: null,
  entityHighlights: new Set(),
  lastRestCall: null,
  scalingReplicas: 2,
  scalingPartitions: 1,
};

const dom = {
  btnHome: document.getElementById("btn-home"),
  btnPresentToggle: document.getElementById("btn-present-toggle"),
  liveStatusTag: document.getElementById("live-status-tag"),
  navNodes: Array.from(document.querySelectorAll(".nav-node")),

  viewOverview: document.getElementById("view-overview"),
  spatialMapWrap: document.getElementById("spatial-map-wrap"),
  spatialFlowSvg: document.getElementById("spatial-flow-svg"),
  spatialNodesLayer: document.getElementById("spatial-nodes-layer"),
  metaSearch: document.getElementById("meta-search"),
  metaFoundry: document.getElementById("meta-foundry"),
  metaKb: document.getElementById("meta-kb"),
  metaModel: document.getElementById("meta-model"),

  viewStage: document.getElementById("view-stage"),
  btnBackOverview: document.getElementById("btn-back-overview"),
  stageTitle: document.getElementById("stage-title"),
  stageBadges: document.getElementById("stage-badges"),
  stageNeighbors: document.getElementById("stage-neighbors"),

  explainerHeading: document.getElementById("explainer-heading"),
  explainerThesis: document.getElementById("explainer-thesis"),
  stepCounter: document.getElementById("step-counter"),
  btnStepReset: document.getElementById("btn-step-reset"),
  btnStepNext: document.getElementById("btn-step-next"),
  explainerSubcontrols: document.getElementById("explainer-subcontrols"),
  diagramStage: document.getElementById("diagram-stage"),
  captionFrameTag: document.getElementById("caption-frame-tag"),
  captionText: document.getElementById("caption-text"),

  playgroundHeading: document.getElementById("playground-heading"),
  playgroundSub: document.getElementById("playground-sub"),
  playgroundBody: document.getElementById("playground-body"),

  restDetails: document.getElementById("rest-viewer-details"),
  restMethodTag: document.getElementById("rest-method-tag"),
  restLatency: document.getElementById("rest-latency"),
  restUrlBar: document.getElementById("rest-url-bar"),
  restJsonPre: document.getElementById("rest-json-pre"),
};

/* ── Safe DOM Helpers ────────────────────────────────────────────────────── */
function h(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === "className") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes === 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ── Colourised JSON Renderer (Safe DOM Tokens) ─────────────────────────── */
function renderColourisedJson(preEl, value) {
  clear(preEl);
  const text = JSON.stringify(value, null, 2) || "";
  const tokenRe = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
  let lastIdx = 0;
  let match;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIdx) {
      preEl.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
    }
    if (match[1] !== undefined) {
      const span = document.createElement("span");
      span.className = match[2] ? "j-key" : "j-str";
      span.textContent = match[1];
      preEl.appendChild(span);
      if (match[2]) preEl.appendChild(document.createTextNode(match[2]));
    } else if (match[3] !== undefined) {
      preEl.appendChild(h("span", { className: "j-bool", text: match[3] }));
    } else if (match[4] !== undefined) {
      preEl.appendChild(h("span", { className: "j-null", text: match[4] }));
    } else if (match[5] !== undefined) {
      preEl.appendChild(h("span", { className: "j-num", text: match[5] }));
    }
    lastIdx = tokenRe.lastIndex;
  }
  if (lastIdx < text.length) {
    preEl.appendChild(document.createTextNode(text.slice(lastIdx)));
  }
}

function updateRestViewer(callInfo, latencyMs = null) {
  state.lastRestCall = callInfo;
  if (!callInfo) {
    dom.restMethodTag.textContent = "—";
    dom.restLatency.textContent = "";
    dom.restUrlBar.textContent = "Run a live query to inspect the Azure REST call.";
    clear(dom.restJsonPre);
    return;
  }
  dom.restMethodTag.textContent = callInfo.method || "GET";
  dom.restMethodTag.className = `status-tag ${callInfo.method === "POST" ? "tag-cobalt" : "tag-emerald"}`;
  dom.restLatency.textContent = latencyMs !== null ? `${latencyMs} ms` : "";
  dom.restUrlBar.textContent = `${callInfo.method || "GET"} ${callInfo.url || ""}`;
  renderColourisedJson(dom.restJsonPre, callInfo.body ?? callInfo.response ?? {});
}

/* ── API Fetch Helper ────────────────────────────────────────────────────── */
async function apiFetch(path, options = {}) {
  const t0 = performance.now();
  const resp = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const elapsed = Math.round(performance.now() - t0);
  const text = await resp.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { rawText: text };
  }
  if (!resp.ok) {
    throw new Error(data.detail || `HTTP ${resp.status}`);
  }
  return { data, elapsed };
}

/* ── Live Telemetry Bootstrap ────────────────────────────────────────────── */
async function loadBootstrapTelemetry() {
  dom.liveStatusTag.textContent = "Syncing Azure…";
  dom.liveStatusTag.className = "status-tag tag-cobalt";

  const results = await Promise.allSettled([
    apiFetch("/api/config"),
    apiFetch("/api/vectors/stats"),
    apiFetch("/api/graph/overview"),
    apiFetch("/api/skills/overview"),
    apiFetch("/api/auth/users"),
  ]);

  let okCount = 0;
  if (results[0].status === "fulfilled") { state.config = results[0].value.data; okCount++; }
  if (results[1].status === "fulfilled") { state.vectorsStats = results[1].value.data; okCount++; }
  if (results[2].status === "fulfilled") { state.graphOverview = results[2].value.data; okCount++; }
  if (results[3].status === "fulfilled") { state.skillsOverview = results[3].value.data; okCount++; }
  if (results[4].status === "fulfilled") { state.authUsers = results[4].value.data; okCount++; }

  if (okCount >= 3) {
    dom.liveStatusTag.textContent = `Live Azure (${okCount}/5)`;
    dom.liveStatusTag.className = "status-tag tag-emerald";
  } else {
    dom.liveStatusTag.textContent = "Partial Telemetry";
    dom.liveStatusTag.className = "status-tag tag-amber";
  }

  if (state.config) {
    dom.metaSearch.textContent = state.config.searchServiceName || "—";
    dom.metaFoundry.textContent = state.config.foundryProjectName || "—";
    dom.metaKb.textContent = state.config.knowledgeBaseName || "—";
    dom.metaModel.textContent = state.config.agentModel || "—";
  }

  renderOverviewNodes();
  if (state.view !== "overview") {
    renderStage(state.view);
  }
}

/* ── Overview Spatial Architecture Nodes ─────────────────────────────────── */
function renderOverviewNodes() {
  clear(dom.spatialNodesLayer);

  const chunksCount = state.skillsOverview?.indexStats?.documentCount;
  const binaryRow = state.vectorsStats?.indexes?.find((i) => i.name === "vec-hnsw-binary");
  const vecDocs = binaryRow?.documentCount;
  const binarySize = binaryRow ? formatBytes(binaryRow.vectorIndexSize) : "536 KB";
  const graphNodes = state.graphOverview?.nodes?.length;
  const graphEdges = state.graphOverview?.edges?.length;
  const agentModel = state.config?.agentModel || "gpt-5.6-luna";
  const kbName = state.config?.knowledgeBaseName || "contoso-enterprise-kb";

  const cards = [
    {
      id: "sources",
      pos: "node-pos-sources",
      accent: "accent-cobalt",
      num: "INGEST SOURCES",
      title: "Blob · OneLake · SharePoint",
      desc: "Enterprise policy corpus plus live Remote SharePoint federated access.",
      tag: { text: "SOURCES", cls: "tag-neutral" },
      telemetry: "Blob + Remote SP",
      static: true,
    },
    {
      id: "skills",
      pos: "node-pos-skills",
      accent: "accent-cobalt",
      num: "STAGE 01",
      title: "Skills Pipeline",
      desc: "SplitSkill chunking + text-embedding-3-large (3072-d) index projection.",
      tag: { text: "GA", cls: "tag-cobalt" },
      telemetry: chunksCount ? `${chunksCount} chunks` : "Loading chunks…",
    },
    {
      id: "vectors",
      pos: "node-pos-vectors",
      accent: "accent-cobalt",
      num: "STAGE 02",
      title: "4-Way Vector Indexes",
      desc: "Exhaustive kNN, HNSW float32, Scalar int8 & Binary 1-bit + Oversampling.",
      tag: { text: "4 INDEXES", cls: "tag-cobalt" },
      telemetry: `${binarySize} Binary${vecDocs ? ` · ${vecDocs} docs` : ""}`,
    },
    {
      id: "kb",
      pos: "node-pos-kb",
      accent: "accent-emerald",
      num: "STAGE 03",
      title: "Knowledge Base & Retriever 1",
      desc: "Agentic query fan-out across Search & Remote SharePoint (low effort).",
      tag: { text: "PREVIEW", cls: "tag-amber" },
      telemetry: `${kbName}`,
    },
    {
      id: "entity",
      pos: "node-pos-entity",
      accent: "accent-violet",
      num: "STAGE 04",
      title: "Entity Graph (GQL)",
      desc: "Anchor-first ontology traversal with hydrated blob provenance snippets.",
      tag: { text: "PREVIEW", cls: "tag-violet" },
      telemetry: graphNodes ? `${graphNodes} nodes / ${graphEdges} edges` : "117 nodes / 109 edges",
    },
    {
      id: "topic",
      pos: "node-pos-topic",
      accent: "accent-violet",
      num: "STAGE 05",
      title: "Topic Graph Diversity",
      desc: "19 semantic centroids balancing relevance vs multi-angle breadth.",
      tag: { text: "PREVIEW", cls: "tag-violet" },
      telemetry: "19 centroids · MMR",
    },
    {
      id: "agent",
      pos: "node-pos-agent",
      accent: "accent-emerald",
      num: "STAGE 06",
      title: "2-User Prompt Agent",
      desc: "Simultaneous User A vs User B security-trimmed responses via Entra JWT.",
      tag: { text: "LIVE AUTH", cls: "tag-emerald" },
      telemetry: `${agentModel}`,
    },
    {
      id: "scaling",
      pos: "node-pos-scaling",
      accent: "accent-amber",
      num: "STAGE 07 — FOUNDATION",
      title: "Scaling & Serverless (Preview)",
      desc: "Provisioned Replicas × Partitions (Search Units) vs elastic Serverless (0 CU/h after ~10m idle; storage GB/mo still billed).",
      tag: { text: "COST MODEL", cls: "tag-amber" },
      telemetry: "R × P vs Serverless CU/h",
    },
  ];

  for (const c of cards) {
    const tagEl = h("span", { className: `status-tag ${c.tag.cls}`, text: c.tag.text });
    const headEl = h("div", { className: "node-head" }, [
      h("div", {}, [
        h("div", { className: "node-num", text: c.num }),
        h("h2", { className: "node-title", text: c.title }),
      ]),
      tagEl,
    ]);

    const footerEl = h("div", { className: "node-telemetry" }, [
      h("span", { text: c.telemetry }),
      c.static ? h("span", { text: "Feed →" }) : h("span", { className: "node-cta", text: "Inspect →" }),
    ]);

    const nodeTag = c.static ? "div" : "button";
    const attrs = {
      className: `map-node ${c.pos} ${c.accent} ${c.static ? "node-static" : ""}`,
      "data-map-id": c.id,
    };
    if (!c.static) {
      attrs.type = "button";
      attrs.onClick = () => navigateTo(c.id);
    }

    const card = h(nodeTag, attrs, [
      headEl,
      h("p", { className: "node-desc", text: c.desc }),
      footerEl,
    ]);
    dom.spatialNodesLayer.appendChild(card);
  }

  requestAnimationFrame(() => {
    drawOverviewConnections(dom.spatialFlowSvg, dom.spatialMapWrap);
  });
}

/* ── Navigation & URL Sync ───────────────────────────────────────────────── */
function syncUrl(stageId, present) {
  const url = new URL(window.location.href);
  url.searchParams.set("state", stageId);
  if (present) url.searchParams.set("scale", "present");
  else url.searchParams.delete("scale");
  window.history.pushState({ view: stageId, present }, "", url.toString());
}

function applyPresentScale(enabled) {
  state.scalePresent = enabled;
  document.documentElement.classList.toggle("scale-present", enabled);
  dom.btnPresentToggle.setAttribute("aria-pressed", String(enabled));
  dom.btnPresentToggle.textContent = enabled ? "Standard Scale" : "Present Scale";
  if (state.view === "overview") {
    requestAnimationFrame(() => drawOverviewConnections(dom.spatialFlowSvg, dom.spatialMapWrap));
  }
}

function navigateTo(stageId, { push = true } = {}) {
  const target = VALID_STAGES.has(stageId) ? stageId : "overview";
  state.view = target;
  state.step = 0; // Always start paused on Frame 0!
  state.submode = STAGE_META[target]?.subtabs?.[0]?.id || null;

  if (push) syncUrl(target, state.scalePresent);

  for (const btn of dom.navNodes) {
    btn.classList.toggle("is-active", btn.dataset.stage === target);
  }

  if (target === "overview") {
    dom.viewOverview.hidden = false;
    dom.viewStage.hidden = true;
    requestAnimationFrame(() => drawOverviewConnections(dom.spatialFlowSvg, dom.spatialMapWrap));
  } else {
    dom.viewOverview.hidden = true;
    dom.viewStage.hidden = false;
    renderStage(target);
  }
}

/* ── Focused 55/45 Split Stage Renderer ──────────────────────────────────── */
function renderStage(stageId) {
  const meta = STAGE_META[stageId];
  if (!meta) return;

  dom.stageTitle.textContent = meta.title;
  clear(dom.stageBadges);
  for (const b of meta.badges) {
    dom.stageBadges.appendChild(h("span", { className: `status-tag ${b.cls}`, text: b.text }));
  }

  clear(dom.stageNeighbors);
  dom.stageNeighbors.appendChild(h("span", { className: "neighbor-label", text: "Connected:" }));
  for (const nb of meta.neighbors) {
    const cleanWord = STAGE_META[nb].title.split(". ")[1].split(" ")[0].replace(/:$/, "");
    dom.stageNeighbors.appendChild(h("button", {
      type: "button",
      className: "neighbor-btn",
      text: `${STAGE_META[nb].title.split(".")[0]}. ${cleanWord}`,
      onClick: () => navigateTo(nb),
    }));
  }

  dom.explainerHeading.textContent = meta.explainerTitle;
  dom.explainerThesis.textContent = meta.thesis;
  dom.playgroundHeading.textContent = meta.playgroundTitle;
  dom.playgroundSub.textContent = meta.playgroundSub;

  // Subtabs (e.g. vector modes, topic modes, user A/B toggle)
  clear(dom.explainerSubcontrols);
  if (meta.subtabs) {
    dom.explainerSubcontrols.hidden = false;
    for (const tab of meta.subtabs) {
      dom.explainerSubcontrols.appendChild(h("button", {
        type: "button",
        className: `subtab-btn ${state.submode === tab.id ? "is-active" : ""}`,
        text: tab.label,
        onClick: () => {
          state.submode = tab.id;
          renderStageExplainer(stageId);
          for (const b of dom.explainerSubcontrols.querySelectorAll(".subtab-btn")) {
            b.classList.toggle("is-active", b.textContent === tab.label);
          }
        },
      }));
    }
  } else {
    dom.explainerSubcontrols.hidden = true;
  }

  renderStageExplainer(stageId);
  renderStagePlayground(stageId);
}

function renderStageExplainer(stageId) {
  const meta = STAGE_META[stageId];
  const maxFrame = meta.frames.length - 1;
  dom.stepCounter.textContent = `Frame ${state.step} / ${maxFrame}`;
  dom.captionFrameTag.textContent = `FRAME ${state.step}`;
  dom.captionText.textContent = meta.frames[state.step] || meta.frames[0];
  dom.btnStepNext.textContent = state.step >= maxFrame ? "Loop Frame 0" : "Step →";

  renderStageDiagram(dom.diagramStage, stageId, state.step, state.submode, {
    skillsOverview: state.skillsOverview,
    graphOverview: state.graphOverview,
    entityHighlights: state.entityHighlights,
  });
}

/* ── 7 Live Azure Playgrounds (Right 45%) ────────────────────────────────── */
function renderStagePlayground(stageId) {
  clear(dom.playgroundBody);
  dom.restDetails.open = false;

  if (stageId === "skills") buildSkillsPlayground();
  else if (stageId === "vectors") buildVectorsPlayground();
  else if (stageId === "kb") buildKbPlayground();
  else if (stageId === "entity") buildEntityPlayground();
  else if (stageId === "topic") buildTopicPlayground();
  else if (stageId === "agent") buildAgentPlayground();
  else if (stageId === "scaling") buildScalingPlayground();
}

/* 1. Skills Playground */
function buildSkillsPlayground() {
  const data = state.skillsOverview;
  const stats = data?.indexStats || {};
  const chunks = data?.sampleChunks || [];

  const summary = h("div", { className: "info-callout callout-cobalt" }, [
    h("strong", { text: `Index: contoso-policies-skills — ` }),
    `${stats.documentCount ?? "—"} live chunks · Storage ${formatBytes(stats.storageSize)} · Vector RAM ${formatBytes(stats.vectorIndexSize)}.`,
  ]);

  const filterInput = h("input", {
    type: "search",
    className: "text-input",
    placeholder: "Filter live chunks by title or text…",
    "aria-label": "Filter indexed chunks",
  });
  const listWrap = h("div", { className: "chunk-list" });

  const renderList = (q) => {
    clear(listWrap);
    const term = q.trim().toLowerCase();
    const filtered = chunks.filter((c) =>
      !term || (c.title || "").toLowerCase().includes(term) || (c.chunk || "").toLowerCase().includes(term)
    );
    if (!filtered.length) {
      listWrap.appendChild(h("div", { className: "hit-item", text: "No chunks match that filter." }));
      return;
    }
    for (const c of filtered.slice(0, 12)) {
      listWrap.appendChild(h("div", { className: "hit-item" }, [
        h("div", { className: "hit-title", text: c.title || c.chunk_id }),
        h("div", { className: "hit-meta" }, [h("span", { text: c.chunk_id })]),
        h("p", { className: "hit-snippet", text: (c.chunk || "").slice(0, 160) + "…" }),
      ]));
    }
  };

  filterInput.addEventListener("input", () => renderList(filterInput.value));
  renderList("");

  const refreshBtn = h("button", {
    type: "button",
    className: "ctrl-btn ctrl-secondary",
    text: "Refresh Live /api/skills/overview",
    onClick: async () => {
      refreshBtn.disabled = true;
      try {
        const { data: fresh, elapsed } = await apiFetch("/api/skills/overview");
        state.skillsOverview = fresh;
        updateRestViewer({ method: "GET", url: "/api/skills/overview", response: { indexStats: fresh.indexStats, skills: (fresh.skillset?.skills || []).map((s) => s["@odata.type"]) } }, elapsed);
        buildSkillsPlayground();
      } catch (err) {
        listWrap.prepend(h("div", { className: "info-callout", text: `Error: ${err.message}` }));
      } finally {
        refreshBtn.disabled = false;
      }
    },
  });

  dom.playgroundBody.append(summary, h("div", { className: "form-row" }, [filterInput, refreshBtn]), listWrap);
  updateRestViewer({
    method: "GET",
    url: "/api/skills/overview",
    response: { indexStats: stats, sampleCount: chunks.length },
  });
}

/* 2. Vectors Playground */
function buildVectorsPlayground() {
  const rows = state.vectorsStats?.indexes || [];
  const tableWrap = h("div", { className: "data-table-wrap" });
  const tbody = h("tbody");
  for (const r of rows) {
    tbody.appendChild(h("tr", {}, [
      h("td", { text: r.label }),
      h("td", { className: "mono", text: String(r.documentCount) }),
      h("td", { className: "mono", text: formatBytes(r.vectorIndexSize) }),
      h("td", { className: "mono", text: r.vectorPctOfFloat32 !== null ? `${r.vectorPctOfFloat32}%` : "—" }),
    ]));
  }
  tableWrap.appendChild(h("table", { className: "data-table" }, [
    h("thead", {}, [h("tr", {}, [
      h("th", { text: "Index" }),
      h("th", { text: "Docs" }),
      h("th", { text: "Vector RAM" }),
      h("th", { text: "% of Float32" }),
    ])]),
    tbody,
  ]));

  const queryInput = h("input", {
    type: "text",
    className: "text-input",
    value: "international travel approval threshold and per diem",
    "aria-label": "Vector benchmark query",
  });
  const kInput = h("input", { type: "number", className: "text-input", value: "5", min: "1", max: "15", style: "width:70px" });
  const overInput = h("input", { type: "number", className: "text-input", value: "4", min: "1", max: "20", style: "width:76px" });
  const hybridChk = h("input", { type: "checkbox" });
  const outArea = h("div", { className: "result-grid" });

  const runBtn = h("button", {
    type: "button",
    className: "ctrl-btn ctrl-primary",
    text: "Run 4-Way Benchmark",
    onClick: async () => {
      runBtn.disabled = true;
      runBtn.textContent = "Benchmarking…";
      clear(outArea);
      try {
        const payload = {
          query: queryInput.value.trim(),
          k: Number(kInput.value) || 5,
          oversampling: Number(overInput.value) || 4,
          useHybrid: hybridChk.checked,
        };
        const { data, elapsed } = await apiFetch("/api/vectors/compare", { method: "POST", body: JSON.stringify(payload) });
        updateRestViewer(data.azureCall, elapsed);
        for (const res of data.results || []) {
          const card = h("div", { className: "result-card" }, [
            h("div", { className: "result-card-head" }, [
              h("span", { text: res.label }),
              h("span", { className: "status-tag tag-cobalt", text: `${res.recallAtK}% Recall` }),
            ]),
            h("div", { className: "hit-meta" }, [
              h("span", { text: `${res.latencyMs} ms` }),
              h("span", { text: res.compression }),
            ]),
          ]);
          for (const hit of (res.hits || []).slice(0, 2)) {
            card.appendChild(h("div", { className: "hit-item" }, [
              h("div", { className: "hit-title", text: hit.title || hit.chunk_id }),
              h("div", { className: "hit-meta" }, [h("span", { text: `score ${hit.score}` })]),
            ]));
          }
          outArea.appendChild(card);
        }
      } catch (err) {
        outArea.appendChild(h("div", { className: "info-callout", text: `Benchmark error: ${err.message}` }));
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = "Run 4-Way Benchmark";
      }
    },
  });

  dom.playgroundBody.append(
    tableWrap,
    h("div", { className: "field-group" }, [h("label", { className: "field-label", text: "Query" }), queryInput]),
    h("div", { className: "form-row" }, [
      h("label", { className: "checkbox-label" }, [h("span", { text: "k:" }), kInput]),
      h("label", { className: "checkbox-label" }, [h("span", { text: "Oversample:" }), overInput]),
      h("label", { className: "checkbox-label" }, [hybridChk, "Hybrid BM25+RRF"]),
      runBtn,
    ]),
    outArea
  );
  updateRestViewer({ method: "GET", url: "/api/vectors/stats", response: state.vectorsStats || {} });
}

/* 3. Knowledge Base Playground */
function buildKbPlayground() {
  const queryInput = h("input", {
    type: "text",
    className: "text-input",
    value: "What are Contoso's travel approval rules and remote work stipend?",
    "aria-label": "Knowledge Base question",
  });
  const effortSel = h("select", { className: "select-input", style: "width:140px", "aria-label": "Reasoning effort" }, [
    h("option", { value: "low", text: "low (recommended)" }),
    h("option", { value: "minimal", text: "minimal" }),
  ]);
  const chkSearch = h("input", { type: "checkbox", checked: "checked" });
  const chkSp = h("input", { type: "checkbox", checked: "checked" });
  const outArea = h("div", { className: "chunk-list" });

  const runBtn = h("button", {
    type: "button",
    className: "ctrl-btn ctrl-emerald",
    text: "Retrieve via KB",
    onClick: async () => {
      runBtn.disabled = true;
      runBtn.textContent = "Retrieving…";
      clear(outArea);
      try {
        const body = {
          query: queryInput.value.trim(),
          reasoningEffort: effortSel.value,
          includeSearchIndex: chkSearch.checked,
          includeSharePoint: chkSp.checked,
          userSlot: "default",
        };
        const { data, elapsed } = await apiFetch("/api/kb/retrieve", { method: "POST", body: JSON.stringify(body) });
        updateRestViewer(data.azureCall, data.latencyMs ?? elapsed);
        const refs = data.raw?.references || [];
        const acts = data.raw?.activity || [];
        const respText = (data.raw?.response || [])
          .flatMap((m) => (m.content || []).map((c) => c.text || ""))
          .join("\n")
          .trim();

        outArea.appendChild(h("div", { className: "info-callout callout-emerald", text: `Completed in ${data.latencyMs} ms · ${acts.length} activity steps · ${refs.length} grounded references.` }));
        if (respText) {
          outArea.appendChild(h("div", { className: "answer-box", text: respText }));
        }
        for (const ref of refs.slice(0, 5)) {
          outArea.appendChild(h("div", { className: "hit-item" }, [
            h("div", { className: "hit-title", text: ref.docKey || ref.webUrl || ref.id || "Reference" }),
            h("div", { className: "hit-meta" }, [h("span", { text: ref.type || "source" }), h("span", { text: ref.rerankerScore ? `rerank ${ref.rerankerScore.toFixed(2)}` : "" })]),
          ]));
        }
      } catch (err) {
        outArea.appendChild(h("div", { className: "info-callout", text: `KB error: ${err.message}` }));
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = "Retrieve via KB";
      }
    },
  });

  dom.playgroundBody.append(
    h("div", { className: "info-callout", text: "Preview API (2026-11-01-preview): Keep reasoning effort = low in australiaeast. Remote SharePoint ACL freshness follows M365 propagation (not immediate)." }),
    h("div", { className: "field-group" }, [h("label", { className: "field-label", text: "Question" }), queryInput]),
    h("div", { className: "form-row" }, [
      effortSel,
      h("label", { className: "checkbox-label" }, [chkSearch, "Search Index"]),
      h("label", { className: "checkbox-label" }, [chkSp, "Remote SharePoint"]),
      runBtn,
    ]),
    outArea
  );
  updateRestViewer({ method: "POST", url: "/api/kb/retrieve", body: { reasoningEffort: "low", includeSearchIndex: true, includeSharePoint: true } });
}

/* 4. Entity Graph Playground */
function buildEntityPlayground() {
  const presets = [
    {
      label: "Dept → Policy",
      gql: "MATCH (a:Department)-[r]->(b:Policy) WHERE r.predicate = 'ownsPolicy' RETURN a.name AS department, b.name AS policy LIMIT 12",
    },
    {
      label: "Policy → Rule → Role",
      gql: "MATCH (p:Policy)-[r1]->(rule:ProgramOrRule)-[r2]->(role:Role) WHERE r1.predicate = 'definesRule' AND r2.predicate = 'appliesToRole' RETURN p.name AS policy, rule.name AS rule, role.name AS role LIMIT 12",
    },
    {
      label: "Rule → Location",
      gql: "MATCH (rule:ProgramOrRule)-[r]->(loc:Location) WHERE r.predicate = 'appliesInLocation' RETURN rule.name AS rule, loc.name AS location LIMIT 12",
    },
  ];

  const gqlArea = h("textarea", { className: "text-area", "aria-label": "GQL query" });
  gqlArea.value = presets[0].gql;
  const hydrateChk = h("input", { type: "checkbox", checked: "checked" });
  const outArea = h("div", { className: "chunk-list" });

  const presetStrip = h("div", { className: "preset-strip" });
  for (const p of presets) {
    presetStrip.appendChild(h("button", {
      type: "button",
      className: "preset-btn",
      text: p.label,
      onClick: () => { gqlArea.value = p.gql; },
    }));
  }

  const runGqlBtn = h("button", {
    type: "button",
    className: "ctrl-btn ctrl-violet",
    text: "Run Live GQL",
    onClick: async () => {
      runGqlBtn.disabled = true;
      runGqlBtn.textContent = "Querying…";
      clear(outArea);
      try {
        const { data, elapsed } = await apiFetch("/api/graph/gql", {
          method: "POST",
          body: JSON.stringify({ gql: gqlArea.value.trim(), hydrate: hydrateChk.checked }),
        });
        updateRestViewer(data.azureCall, data.latencyMs ?? elapsed);
        const rows = data.raw?.value || [];
        const matched = new Set();
        for (const row of rows) {
          for (const val of Object.values(row)) {
            if (typeof val === "string") matched.add(val);
          }
        }
        state.entityHighlights = matched;
        renderStageExplainer("entity");

        outArea.appendChild(h("div", { className: "info-callout callout-cobalt", text: `${rows.length} rows returned in ${data.latencyMs} ms — matched nodes highlighted on the left graph.` }));
        for (const row of rows.slice(0, 8)) {
          const line = Object.entries(row)
            .filter(([k]) => !k.startsWith("@") && k !== "provenance")
            .map(([k, v]) => `${k}: ${typeof v === "string" ? v : JSON.stringify(v)}`)
            .join("  |  ");
          outArea.appendChild(h("div", { className: "hit-item", text: line }));
        }
      } catch (err) {
        outArea.appendChild(h("div", { className: "info-callout", text: `GQL error: ${err.message}` }));
      } finally {
        runGqlBtn.disabled = false;
        runGqlBtn.textContent = "Run Live GQL";
      }
    },
  });

  dom.playgroundBody.append(
    presetStrip,
    gqlArea,
    h("div", { className: "form-row" }, [
      h("label", { className: "checkbox-label" }, [hydrateChk, "Hydrate blob provenance"]),
      runGqlBtn,
    ]),
    outArea
  );
  updateRestViewer({
    method: "GET",
    url: "/api/graph/overview",
    response: {
      graphIndexName: state.graphOverview?.graphIndexName,
      nodes: state.graphOverview?.nodes?.length || 0,
      edges: state.graphOverview?.edges?.length || 0,
    },
  });
}

/* 5. Topic Graph Playground */
function buildTopicPlayground() {
  const queryInput = h("input", {
    type: "text",
    className: "text-input",
    value: "employee benefits, parental leave, travel expenses, and security",
    "aria-label": "Topic graph query",
  });
  const factorInput = h("input", { type: "number", className: "text-input", value: "0.6", min: "0.1", max: "1.0", step: "0.1", style: "width:76px" });
  const kInput = h("input", { type: "number", className: "text-input", value: "6", min: "3", max: "12", style: "width:68px" });
  const outArea = h("div", { className: "result-grid-3" });

  const runBtn = h("button", {
    type: "button",
    className: "ctrl-btn ctrl-violet",
    text: "Run 3-Way Compare",
    onClick: async () => {
      runBtn.disabled = true;
      runBtn.textContent = "Comparing…";
      clear(outArea);
      try {
        const body = {
          query: queryInput.value.trim(),
          k: Number(kInput.value) || 6,
          diversityFactor: Number(factorInput.value) || 0.6,
          minDiversityPoolSize: 250,
        };
        const { data, elapsed } = await apiFetch("/api/topic-graph/compare", { method: "POST", body: JSON.stringify(body) });
        updateRestViewer(data.azureCall, elapsed);
        for (const col of data.results || []) {
          const card = h("div", { className: "result-card" }, [
            h("div", { className: "result-card-head" }, [
              h("span", { text: `kind: ${col.kind}` }),
              h("span", { className: "status-tag tag-violet", text: `${col.uniqueTopics} topics` }),
            ]),
            h("div", { className: "hit-meta" }, [h("span", { text: `${col.latencyMs} ms` })]),
          ]);
          for (const hit of (col.hits || []).slice(0, 4)) {
            card.appendChild(h("div", { className: "hit-item" }, [
              h("span", {
                className: "status-tag",
                style: `background:${hit.topic.color}18;color:${hit.topic.color};border-color:${hit.topic.color}55;margin-bottom:4px`,
                text: hit.topic.label,
              }),
              h("div", { className: "hit-title", text: hit.title || hit.chunk_id }),
            ]));
          }
          outArea.appendChild(card);
        }
      } catch (err) {
        outArea.appendChild(h("div", { className: "info-callout", text: `Topic error: ${err.message}` }));
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = "Run 3-Way Compare";
      }
    },
  });

  dom.playgroundBody.append(
    h("div", { className: "field-group" }, [h("label", { className: "field-label", text: "Multi-Topic Query" }), queryInput]),
    h("div", { className: "form-row" }, [
      h("label", { className: "checkbox-label" }, [h("span", { text: "k:" }), kInput]),
      h("label", { className: "checkbox-label" }, [h("span", { text: "diversityFactor:" }), factorInput]),
      runBtn,
    ]),
    outArea
  );
  updateRestViewer({ method: "POST", url: "/api/topic-graph/compare", body: { k: 6, diversityFactor: 0.6, minDiversityPoolSize: 250 } });
}

/* 6. 2-User Prompt Agent Playground */
function buildAgentPlayground() {
  const usersWrap = h("div", { className: "result-grid" });

  const renderUserSlots = () => {
    clear(usersWrap);
    for (const slot of ["userA", "userB"]) {
      const u = state.authUsers?.[slot] || { status: "signed_out" };
      const label = slot === "userA" ? "User A" : "User B";
      const statusCls = u.status === "signed_in" ? "tag-emerald" : u.status === "pending" ? "tag-amber" : "tag-neutral";

      const actions = h("div", { className: "user-slot-actions" });
      if (u.status !== "signed_in") {
        actions.appendChild(h("button", {
          type: "button",
          className: "preset-btn",
          text: "Use az CLI",
          onClick: async () => {
            const { data } = await apiFetch(`/api/auth/${slot}/use-az-cli`, { method: "POST" });
            state.authUsers = { ...(state.authUsers || {}), [slot]: data };
            renderUserSlots();
          },
        }));
        actions.appendChild(h("button", {
          type: "button",
          className: "preset-btn",
          text: "Device Code",
          onClick: async () => {
            const { data } = await apiFetch(`/api/auth/${slot}/device-code`, { method: "POST" });
            state.authUsers = { ...(state.authUsers || {}), [slot]: data };
            renderUserSlots();
          },
        }));
      } else {
        actions.appendChild(h("button", {
          type: "button",
          className: "preset-btn",
          text: "Sign Out",
          onClick: async () => {
            const { data } = await apiFetch(`/api/auth/${slot}/sign-out`, { method: "POST" });
            state.authUsers = { ...(state.authUsers || {}), [slot]: data };
            renderUserSlots();
          },
        }));
      }

      const detailText = u.status === "signed_in"
        ? `${u.name || label} (${u.upn || "Entra JWT"})`
        : u.status === "pending"
          ? `Code: ${u.userCode} at ${u.verificationUri}`
          : "Not signed in";

      usersWrap.appendChild(h("div", { className: "user-slot-card" }, [
        h("div", { className: "user-slot-head" }, [
          h("strong", { text: label }),
          h("span", { className: `status-tag ${statusCls}`, text: u.status.replace("_", " ") }),
        ]),
        h("div", { className: "hit-meta", text: detailText }),
        actions,
      ]));
    }
  };
  renderUserSlots();

  const promptInput = h("input", {
    type: "text",
    className: "text-input",
    value: "Summarize executive compensation and travel policy approvals.",
    "aria-label": "Prompt Agent question",
  });
  const outArea = h("div", { className: "result-grid" });

  const compareBtn = h("button", {
    type: "button",
    className: "ctrl-btn ctrl-emerald",
    text: "Compare User A & User B",
    onClick: async () => {
      compareBtn.disabled = true;
      compareBtn.textContent = "Invoking Agent…";
      clear(outArea);
      try {
        const { data, elapsed } = await apiFetch("/api/agent/compare", {
          method: "POST",
          body: JSON.stringify({ prompt: promptInput.value.trim(), slots: ["userA", "userB"] }),
        });
        updateRestViewer(data.azureCall, elapsed);
        for (const slot of ["userA", "userB"]) {
          const r = data.results?.[slot] || {};
          outArea.appendChild(h("div", { className: "result-card" }, [
            h("div", { className: "result-card-head" }, [
              h("span", { text: `${slot === "userA" ? "User A" : "User B"} (${r.upn || "signed out"})` }),
              h("span", { className: "status-tag tag-neutral", text: r.latencyMs ? `${r.latencyMs} ms` : "—" }),
            ]),
            h("div", { className: "answer-box", text: r.error ? r.error : (r.answer || "No output") }),
          ]));
        }
      } catch (err) {
        outArea.appendChild(h("div", { className: "info-callout", text: `Agent error: ${err.message}` }));
      } finally {
        compareBtn.disabled = false;
        compareBtn.textContent = "Compare User A & User B";
      }
    },
  });

  dom.playgroundBody.append(
    usersWrap,
    h("div", { className: "field-group" }, [h("label", { className: "field-label", text: "Prompt for contoso-enterprise-assistant" }), promptInput]),
    h("div", { className: "form-row" }, [compareBtn]),
    outArea
  );
  updateRestViewer({ method: "GET", url: "/api/auth/users", response: state.authUsers || {} });
}

/* 7. Scaling & Serverless Playground */
function buildScalingPlayground() {
  const repRange = h("input", { type: "range", min: "1", max: "12", value: String(state.scalingReplicas), "aria-label": "Replicas" });
  const partRange = h("input", { type: "range", min: "1", max: "12", value: String(state.scalingPartitions), "aria-label": "Partitions" });
  const summaryBox = h("div", { className: "result-grid" });

  const updateCalc = () => {
    const r = Number(repRange.value);
    const p = Number(partRange.value);
    state.scalingReplicas = r;
    state.scalingPartitions = p;
    const su = r * p;
    clear(summaryBox);
    summaryBox.append(
      h("div", { className: "result-card" }, [
        h("div", { className: "result-card-head" }, [
          h("span", { text: "Provisioned Tier" }),
          h("span", { className: "status-tag tag-cobalt", text: `${su} SU` }),
        ]),
        h("p", { className: "hit-snippet", text: `${r} Replicas (QPS/HA) × ${p} Partitions (Storage/Shards). Billed continuously 24/7 regardless of idle gaps.` }),
      ]),
      h("div", { className: "result-card" }, [
        h("div", { className: "result-card-head" }, [
          h("span", { text: "Serverless (Preview)" }),
          h("span", { className: "status-tag tag-amber", text: "ELASTIC CU/h" }),
        ]),
        h("p", { className: "hit-snippet", text: "Scales compute to 0 CU/h after ~10m idle. Storage (GB/mo) is still billed — never zero total idle cost." }),
      ])
    );
    updateRestViewer({
      method: "GET",
      url: "/api/config",
      response: {
        searchService: state.config?.searchServiceName,
        provisionedSearchUnits: su,
        replicas: r,
        partitions: p,
        serverlessIdleNote: "0 CU/h after ~10m idle; storage GB/mo still billed",
      },
    });
  };

  repRange.addEventListener("input", updateCalc);
  partRange.addEventListener("input", updateCalc);
  updateCalc();

  dom.playgroundBody.append(
    h("div", { className: "info-callout", text: "Serverless (Preview): 0 CU/h compute after ~10 minutes idle, while indexed storage (GB/mo) continues to be billed." }),
    h("div", { className: "form-row" }, [
      h("div", { className: "field-group" }, [h("label", { className: "field-label", text: "Replicas (QPS & HA: 1–12)" }), repRange]),
      h("div", { className: "field-group" }, [h("label", { className: "field-label", text: "Partitions (Storage: 1–12)" }), partRange]),
    ]),
    summaryBox
  );
}

/* ── Event Wiring & Initialization ───────────────────────────────────────── */
dom.btnHome.addEventListener("click", () => navigateTo("overview"));
dom.btnBackOverview.addEventListener("click", () => navigateTo("overview"));

for (const btn of dom.navNodes) {
  btn.addEventListener("click", () => navigateTo(btn.dataset.stage));
}

dom.btnPresentToggle.addEventListener("click", () => {
  applyPresentScale(!state.scalePresent);
  syncUrl(state.view, state.scalePresent);
});

dom.btnStepNext.addEventListener("click", () => {
  const meta = STAGE_META[state.view];
  if (!meta) return;
  const maxFrame = meta.frames.length - 1;
  state.step = state.step >= maxFrame ? 0 : state.step + 1;
  renderStageExplainer(state.view);
});

dom.btnStepReset.addEventListener("click", () => {
  state.step = 0;
  renderStageExplainer(state.view);
});

window.addEventListener("popstate", () => {
  const params = new URLSearchParams(window.location.search);
  applyPresentScale(params.get("scale") === "present");
  navigateTo(params.get("state") || "overview", { push: false });
});

window.addEventListener("resize", () => {
  if (state.view === "overview") {
    drawOverviewConnections(dom.spatialFlowSvg, dom.spatialMapWrap);
  }
});

window.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  const map = { "0": "overview", "1": "skills", "2": "vectors", "3": "kb", "4": "entity", "5": "topic", "6": "agent", "7": "scaling" };
  if (map[e.key]) {
    navigateTo(map[e.key]);
  } else if (e.key === "p" || e.key === "P") {
    applyPresentScale(!state.scalePresent);
    syncUrl(state.view, state.scalePresent);
  }
});

// Boot from URL parameters
const initParams = new URLSearchParams(window.location.search);
applyPresentScale(initParams.get("scale") === "present");
navigateTo(initParams.get("state") || "overview", { push: false });
loadBootstrapTelemetry();
