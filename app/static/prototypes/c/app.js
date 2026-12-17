/* ==========================================================================
   app.js — Precision Engineering Lab controller (all 8 sections + live APIs)
   ========================================================================== */
(function () {
  "use strict";

  const { escapeHtml, formatBytes, formatMs, labFetch, initWireControls } = window.LabWire;
  const {
    CLASS_COLORS,
    SkillsConveyor,
    VectorSpaceSim,
    KbSplitterCanvas,
    EntityGraphCanvas,
    TopicDiversitySim,
    AclPipelineViz,
    ScalingCurveCanvas,
  } = window.LabCanvases;

  const VALID_STATES = ["overview", "skills", "vectors", "kb", "entity", "topic", "agent", "scaling"];

  const state = {
    activeSection: "overview",
    config: null,
    vectorStats: null,
    graphOverview: null,
    skillsData: null,
    users: { userA: null, userB: null },
    loaded: { skills: false, vectors: false, kb: false, entity: false, agent: false },
  };

  let skillsConveyor = null;
  let vectorSim = null;
  let kbSplitter = null;
  let entityGraph = null;
  let topicSim = null;
  let aclPipeline = null;
  let scalingCurve = null;

  function setDot(section, status) {
    const el = document.getElementById(`dot-${section}`);
    if (!el) return;
    el.classList.remove("is-ok", "is-busy", "is-err");
    if (status === "ok") el.classList.add("is-ok");
    else if (status === "busy") el.classList.add("is-busy");
    else if (status === "err") el.classList.add("is-err");
  }

  /* ------------------------------------------------------------------------
     Navigation, URL State (?state= & ?scale=present), and Register Toggle
     ------------------------------------------------------------------------ */
  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const st = params.get("state");
    const scale = params.get("scale");
    return {
      section: VALID_STATES.includes(st) ? st : "overview",
      present: scale === "present",
    };
  }

  function syncUrl() {
    const params = new URLSearchParams(window.location.search);
    params.set("state", state.activeSection);
    if (document.documentElement.getAttribute("data-scale") === "present") {
      params.set("scale", "present");
    } else {
      params.delete("scale");
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }

  function setRegister(reg) {
    document.documentElement.setAttribute("data-register", reg);
    const btnBrief = document.getElementById("btn-mode-brief");
    const btnLab = document.getElementById("btn-mode-lab");
    if (btnBrief) btnBrief.classList.toggle("is-active", reg === "streamlined");
    if (btnLab) btnLab.classList.toggle("is-active", reg === "dense");
    redrawActiveCanvases();
  }

  function setPresentScale(on) {
    document.documentElement.setAttribute("data-scale", on ? "present" : "standard");
    const btn = document.getElementById("btn-scale-toggle");
    if (btn) btn.setAttribute("aria-pressed", String(on));
    syncUrl();
    redrawActiveCanvases();
  }

  function activateSection(sec, opts) {
    if (!VALID_STATES.includes(sec)) sec = "overview";
    state.activeSection = sec;

    document.querySelectorAll(".lab-section").forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-section") === sec);
    });
    document.querySelectorAll(".rail-item").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-state") === sec);
    });

    if (!opts || !opts.skipUrl) syncUrl();

    // Auto-open dense instrumentation when navigating to deep technical sections
    if (sec !== "overview" && document.documentElement.getAttribute("data-register") === "streamlined") {
      setRegister("dense");
    }

    // Lazy-load live section data
    if (sec === "skills" && !state.loaded.skills) loadSkillsOverview();
    if (sec === "vectors" && !state.loaded.vectors) loadVectorStats();
    if (sec === "entity" && !state.loaded.entity) loadGraphOverview();
    if ((sec === "agent" || sec === "kb") && !state.loaded.agent) loadAuthUsers();

    requestAnimationFrame(() => redrawActiveCanvases());
  }

  function redrawActiveCanvases() {
    if (state.activeSection === "skills" && skillsConveyor) skillsConveyor.draw();
    if (state.activeSection === "vectors" && vectorSim) vectorSim.draw();
    if (state.activeSection === "kb" && kbSplitter) kbSplitter.draw();
    if (state.activeSection === "entity" && entityGraph) {
      if (entityGraph.nodes.length) entityGraph.fitView();
      else entityGraph.draw();
    }
    if (state.activeSection === "topic" && topicSim) topicSim.draw();
    if (state.activeSection === "agent" && aclPipeline) aclPipeline.draw();
    if (state.activeSection === "scaling" && scalingCurve) scalingCurve.draw();
  }

  /* ------------------------------------------------------------------------
     Section 1: Overview, Config & Telemetry Strip
     ------------------------------------------------------------------------ */
  async function loadConfig() {
    setDot("overview", "busy");
    try {
      const cfg = await labFetch("/api/config");
      state.config = cfg;
      const svcEl = document.getElementById("rail-service-name");
      if (svcEl) svcEl.textContent = cfg.searchServiceName || "Azure AI Search";

      const kbNameEl = document.getElementById("ov-kb-name");
      const agentEl = document.getElementById("ov-agent-model");
      if (kbNameEl) kbNameEl.textContent = cfg.knowledgeBaseName || "—";
      if (agentEl) agentEl.textContent = `Agent: ${cfg.promptAgentName || "—"} (${cfg.agentModel || "—"})`;

      const portalEl = document.getElementById("portal-links");
      if (portalEl && cfg.portalUrls) {
        const links = [
          { label: "AI Search ↗", href: cfg.portalUrls.search },
          { label: "Indexes ↗", href: cfg.portalUrls.searchIndexes },
          { label: "Foundry ↗", href: cfg.portalUrls.foundry },
          { label: "RG ↗", href: cfg.portalUrls.resourceGroup },
        ].filter((l) => l.href);
        portalEl.innerHTML = links
          .map(
            (l) =>
              `<a class="portal-link" href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`
          )
          .join("");
      }
      setDot("overview", "ok");
    } catch (_err) {
      setDot("overview", "err");
    }
  }

  /* ------------------------------------------------------------------------
     Section 2: Skills Pipeline
     ------------------------------------------------------------------------ */
  async function loadSkillsOverview() {
    setDot("skills", "busy");
    try {
      const data = await labFetch("/api/skills/overview");
      state.skillsData = data;
      state.loaded.skills = true;

      const sk = data.skillset || {};
      const stats = data.indexStats || {};
      const lastRes = (data.indexerStatus && data.indexerStatus.lastResult) || {};

      document.getElementById("sk-name").textContent = sk.name || "—";
      document.getElementById("sk-count").textContent = String((sk.skills || []).length);
      document.getElementById("sk-docs").textContent = String(stats.documentCount ?? "—");
      document.getElementById("sk-storage").textContent = formatBytes(stats.storageSize);

      const badge = document.getElementById("skills-indexer-badge");
      if (badge) badge.textContent = String(lastRes.status || "READY").toUpperCase();

      const listEl = document.getElementById("skills-list");
      if (listEl) {
        listEl.innerHTML = (sk.skills || [])
          .map((s) => {
            const odata = String(s["@odata.type"] || "").split(".").pop();
            return (
              `<div class="skill-row">` +
              `<div class="row-between"><span class="fw-600">${escapeHtml(s.name || odata)}</span>` +
              `<span class="tag tag-cobalt mono">${escapeHtml(odata)}</span></div>` +
              `<div class="muted-note mono">context: ${escapeHtml(s.context || "/document")}</div>` +
              `</div>`
            );
          })
          .join("");
      }

      renderChunks(data.sampleChunks || []);
      setDot("skills", "ok");
    } catch (err) {
      setDot("skills", "err");
      const listEl = document.getElementById("skills-chunks-list");
      if (listEl) listEl.innerHTML = `<div class="muted-note sig-crimson">Failed to load skills: ${escapeHtml(err.message)}</div>`;
    }
  }

  function renderChunks(chunks) {
    const el = document.getElementById("skills-chunks-list");
    if (!el) return;
    if (!chunks.length) {
      el.innerHTML = '<div class="empty-hint">No matching chunks.</div>';
      return;
    }
    el.innerHTML = chunks
      .map(
        (c) =>
          `<div class="chunk-row">` +
          `<div class="chunk-title">${escapeHtml(c.title || c.chunk_id)}</div>` +
          `<div class="chunk-body">${escapeHtml(String(c.chunk || "").slice(0, 220))}</div>` +
          `</div>`
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     Section 3: Vector Search & Quantization
     ------------------------------------------------------------------------ */
  async function loadVectorStats() {
    setDot("vectors", "busy");
    try {
      const data = await labFetch("/api/vectors/stats");
      state.vectorStats = data;
      state.loaded.vectors = true;

      const rows = data.indexes || [];
      const f32 = rows.find((r) => r.name === "vec-hnsw-float32") || rows[0];
      const bin = rows.find((r) => r.name === "vec-hnsw-binary");

      if (f32) {
        document.getElementById("ov-vec-docs").textContent = Number(f32.documentCount || 0).toLocaleString();
        document.getElementById("ov-vec-mem").textContent = `HNSW float32 RAM: ${formatBytes(f32.vectorIndexSize)}`;
      }
      if (bin) {
        document.getElementById("ov-bin-pct").textContent =
          bin.vectorPctOfFloat32 != null ? `${bin.vectorPctOfFloat32}%` : "—";
        document.getElementById("ov-bin-bytes").textContent = `${formatBytes(bin.vectorIndexSize)} vs float32`;
      }

      const barsEl = document.getElementById("vec-memory-bars");
      if (barsEl) {
        barsEl.innerHTML = rows
          .map((r) => {
            const pct = r.vectorPctOfFloat32 != null ? Math.min(100, Math.max(2, r.vectorPctOfFloat32)) : 0;
            const color =
              r.name === "vec-hnsw-binary"
                ? "var(--sig-emerald)"
                : r.name === "vec-hnsw-scalar"
                ? "var(--sig-amber)"
                : "var(--sig-cobalt)";
            return (
              `<div class="mem-bar-card">` +
              `<div class="row-between"><span class="fw-600">${escapeHtml(r.label)}</span>` +
              `<span class="mono fw-600">${escapeHtml(formatBytes(r.vectorIndexSize))}</span></div>` +
              `<div class="mem-track"><div class="mem-fill" style="width:${pct}%;background:${color};"></div></div>` +
              `<div class="row-between muted-note mono"><span>${escapeHtml(r.compression)}</span>` +
              `<span>${r.vectorPctOfFloat32 != null ? `${escapeHtml(r.vectorPctOfFloat32)}%` : "disk"}</span></div>` +
              `</div>`
            );
          })
          .join("");
      }
      setDot("vectors", "ok");
    } catch (_err) {
      setDot("vectors", "err");
    }
  }

  async function runVectorCompare(ev) {
    ev.preventDefault();
    const btn = document.getElementById("btn-vec-run");
    const grid = document.getElementById("vec-compare-grid");
    const query = document.getElementById("vec-query").value.trim();
    const k = Number(document.getElementById("vec-k").value);
    const oversampling = Number(document.getElementById("vec-os").value);
    const useHybrid = document.getElementById("vec-hybrid").checked;

    if (btn) btn.disabled = true;
    setDot("vectors", "busy");
    try {
      const data = await labFetch("/api/vectors/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, k, oversampling, useHybrid }),
      });

      grid.innerHTML = (data.results || [])
        .map((res) => {
          const recallCls = res.recallAtK >= 80 ? "sig-emerald" : res.recallAtK >= 60 ? "sig-amber" : "sig-crimson";
          const hitsHtml = (res.hits || [])
            .map(
              (h, idx) =>
                `<div class="hit-card">` +
                `<div class="hit-head"><span class="hit-title">#${idx + 1} ${escapeHtml(h.title || h.chunk_id)}</span>` +
                `<span class="mono muted">${escapeHtml(String(h.score))}</span></div>` +
                `<div class="hit-snip">${escapeHtml(h.snippet || "")}</div>` +
                `</div>`
            )
            .join("");
          return (
            `<div class="bench-col">` +
            `<div class="bench-col-head">` +
            `<div class="fw-600">${escapeHtml(res.label)}</div>` +
            `<div class="bench-metrics mono">` +
            `<span>${escapeHtml(formatMs(res.latencyMs))}</span>` +
            `<span class="${recallCls}">Recall@${k}: ${escapeHtml(String(res.recallAtK))}%</span>` +
            `</div>` +
            `</div>` +
            `${hitsHtml}` +
            `</div>`
          );
        })
        .join("");
      setDot("vectors", "ok");
    } catch (err) {
      setDot("vectors", "err");
      grid.innerHTML = `<div class="muted-note sig-crimson">Benchmark error: ${escapeHtml(err.message)}</div>`;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Section 4: Knowledge Bases & SharePoint
     ------------------------------------------------------------------------ */
  async function runKbRetrieve(ev) {
    ev.preventDefault();
    const btn = document.getElementById("btn-kb-run");
    const out = document.getElementById("kb-results");
    const query = document.getElementById("kb-query").value.trim();
    const reasoningEffort = document.getElementById("kb-effort").value;
    const userSlot = document.getElementById("kb-user-slot").value;
    const includeSearchIndex = document.getElementById("kb-src-search").checked;
    const includeSharePoint = document.getElementById("kb-src-sp").checked;

    if (btn) btn.disabled = true;
    setDot("kb", "busy");
    try {
      const data = await labFetch("/api/kb/retrieve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, reasoningEffort, includeSearchIndex, includeSharePoint, userSlot }),
      });

      const raw = data.raw || {};
      const activity = raw.activity || [];
      const refs = raw.references || [];
      const respParts = (raw.response || [])
        .flatMap((m) => m.content || [])
        .map((c) => c.text || "")
        .filter(Boolean);

      out.innerHTML =
        `<div class="row-between">` +
        `<span class="tag tag-emerald mono">${escapeHtml(formatMs(data.latencyMs))}</span>` +
        `<span class="mono muted">${activity.length} activity steps · ${refs.length} references</span>` +
        `</div>` +
        `<div class="explainer-box"><div class="explainer-title">Synthesized / Extractive Output</div>` +
        `<div>${escapeHtml(respParts.join("\n\n") || "Retrieved structured references (see Wire Trace for full payload).")}</div></div>` +
        `<div class="stack-list">` +
        refs
          .slice(0, 8)
          .map(
            (r) =>
              `<div class="chunk-row"><div class="row-between"><span class="fw-600">${escapeHtml(r.id || r.docKey || "Ref")}</span>` +
              `<span class="tag tag-neutral mono">${escapeHtml(r.type || "source")}</span></div>` +
              `<div class="chunk-body">${escapeHtml(JSON.stringify(r.sourceData || r).slice(0, 220))}</div></div>`
          )
          .join("") +
        `</div>`;
      setDot("kb", "ok");
    } catch (err) {
      setDot("kb", "err");
      out.innerHTML = `<div class="muted-note sig-crimson">KB Retrieve error: ${escapeHtml(err.message)}</div>`;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Section 5: Interactive Force-Directed Entity Graph & GQL
     ------------------------------------------------------------------------ */
  async function loadGraphOverview() {
    setDot("entity", "busy");
    try {
      const data = await labFetch("/api/graph/overview");
      state.graphOverview = data;
      state.loaded.entity = true;

      const nodes = data.nodes || [];
      const edges = data.edges || [];

      document.getElementById("ov-graph-nodes").textContent = String(nodes.length);
      document.getElementById("ov-graph-edges").textContent = `${edges.length} ontology-typed edges`;
      const badge = document.getElementById("graph-counts-badge");
      if (badge) badge.textContent = `${nodes.length} nodes · ${edges.length} edges`;

      // Render class legend filter chips
      const legendEl = document.getElementById("graph-legend");
      if (legendEl) {
        const counts = {};
        nodes.forEach((n) => {
          counts[n.type] = (counts[n.type] || 0) + 1;
        });
        legendEl.innerHTML = Object.keys(CLASS_COLORS)
          .filter((t) => counts[t])
          .map(
            (t) =>
              `<button class="legend-chip" type="button" data-graph-type="${escapeHtml(t)}">` +
              `<span class="dot" style="background:${CLASS_COLORS[t]};"></span>` +
              `<span>${escapeHtml(t)}</span>` +
              `<span class="mono muted">${counts[t]}</span>` +
              `</button>`
          )
          .join("");
      }

      if (entityGraph) {
        entityGraph.setData(nodes, edges);
      }
      setDot("entity", "ok");
    } catch (_err) {
      setDot("entity", "err");
    }
  }

  function renderSelectedGraphNode(node, connectedEdges) {
    const typeEl = document.getElementById("graph-sel-type");
    const detailEl = document.getElementById("graph-node-detail");
    if (typeEl) {
      typeEl.textContent = node.type;
      typeEl.className = "tag tag-violet";
    }
    if (!detailEl) return;
    const triples = connectedEdges
      .map((e) => {
        const dir = e.source === node.id ? "→" : "←";
        const other = e.source === node.id ? e.target : e.source;
        return (
          `<div class="chunk-row">` +
          `<div class="mono muted">${dir} ${escapeHtml(e.predicate)}</div>` +
          `<div class="fw-600">${escapeHtml(other)}</div>` +
          `</div>`
        );
      })
      .join("");
    detailEl.innerHTML =
      `<div class="fw-600">${escapeHtml(node.label)}</div>` +
      `<div class="muted-note mono">Class: ${escapeHtml(node.type)} · Degree: ${connectedEdges.length}</div>` +
      `<div class="stack-list">${triples}</div>`;
  }

  async function runGraphGql(ev) {
    ev.preventDefault();
    const btn = document.getElementById("btn-gql-run");
    const out = document.getElementById("gql-results");
    const gql = document.getElementById("gql-input").value.trim();
    const provMode = document.querySelector('input[name="gql-prov"]:checked')?.value || "hydrate";
    const hydrate = provMode === "hydrate";

    if (btn) btn.disabled = true;
    setDot("entity", "busy");
    try {
      const data = await labFetch("/api/graph/gql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gql, hydrate }),
      });

      const rows = (data.raw && data.raw.value) || [];
      // Collect string values from rows to auto-highlight live graph nodes
      const hitValues = [];
      rows.forEach((r) => {
        Object.values(r).forEach((v) => {
          if (typeof v === "string") hitValues.push(v);
        });
      });
      const hlCount = entityGraph ? entityGraph.highlightByStrings(hitValues) : 0;

      const cols = rows.length ? Object.keys(rows[0]).filter((k) => !k.startsWith("@")) : [];
      const tableHtml = rows.length
        ? `<div class="table-wrap"><table class="data-table compact"><thead><tr>${cols
            .map((c) => `<th>${escapeHtml(c)}</th>`)
            .join("")}</tr></thead><tbody>${rows
            .map(
              (r) =>
                `<tr>${cols
                  .map((c) => `<td>${escapeHtml(typeof r[c] === "object" ? JSON.stringify(r[c]).slice(0, 120) : r[c])}</td>`)
                  .join("")}</tr>`
            )
            .join("")}</tbody></table></div>`
        : '<div class="empty-hint">Query returned 0 rows.</div>';

      out.innerHTML =
        `<div class="row-between">` +
        `<span class="tag tag-emerald mono">${escapeHtml(formatMs(data.latencyMs))} · ${rows.length} rows</span>` +
        `<span class="tag tag-violet mono">Highlighted ${hlCount} nodes · prov=${escapeHtml(provMode)}</span>` +
        `</div>${tableHtml}`;
      setDot("entity", "ok");
    } catch (err) {
      setDot("entity", "err");
      out.innerHTML = `<div class="muted-note sig-crimson">GQL error: ${escapeHtml(err.message)}</div>`;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function runGraphRetrieve(ev) {
    ev.preventDefault();
    const btn = document.getElementById("btn-graph-kb-run");
    const out = document.getElementById("graph-kb-results");
    const query = document.getElementById("graph-kb-query").value.trim();

    if (btn) btn.disabled = true;
    setDot("entity", "busy");
    try {
      const data = await labFetch("/api/graph/retrieve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const raw = data.raw || {};
      const refs = raw.references || [];
      const activity = raw.activity || [];
      // Attempt to highlight any node names mentioned in response JSON
      const serialized = JSON.stringify(raw).toLowerCase();
      if (entityGraph && state.graphOverview) {
        const matched = (state.graphOverview.nodes || [])
          .filter((n) => n.label.length > 3 && serialized.includes(n.label.toLowerCase()))
          .map((n) => n.id);
        entityGraph.highlightByStrings(matched);
      }

      const generatedGql = activity.map((a) => a.gql || a.query || "").filter(Boolean)[0] || "";
      out.innerHTML =
        `<div class="row-between">` +
        `<span class="tag tag-emerald mono">${escapeHtml(formatMs(data.latencyMs))}</span>` +
        `<span class="mono muted">${refs.length} hydrated references</span>` +
        `</div>` +
        (generatedGql
          ? `<div class="explainer-box mono"><div class="explainer-title">Planner Generated GQL</div>${escapeHtml(generatedGql)}</div>`
          : "") +
        `<div class="stack-list">${refs
          .slice(0, 6)
          .map(
            (r) =>
              `<div class="chunk-row"><div class="fw-600 mono">${escapeHtml(r.id || "Evidence")}</div>` +
              `<div class="chunk-body">${escapeHtml(JSON.stringify(r.sourceData || r).slice(0, 220))}</div></div>`
          )
          .join("")}</div>`;
      setDot("entity", "ok");
    } catch (err) {
      setDot("entity", "err");
      out.innerHTML = `<div class="muted-note sig-crimson">Graph KB error: ${escapeHtml(err.message)}</div>`;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Section 6: Topic Graph
     ------------------------------------------------------------------------ */
  async function runTopicCompare(ev) {
    ev.preventDefault();
    const btn = document.getElementById("btn-topic-run");
    const grid = document.getElementById("topic-compare-grid");
    const query = document.getElementById("topic-query").value.trim();
    const k = Number(document.getElementById("topic-k").value);
    const diversityFactor = Number(document.getElementById("topic-df").value);

    if (btn) btn.disabled = true;
    setDot("topic", "busy");
    try {
      const data = await labFetch("/api/topic-graph/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, k, diversityFactor, minDiversityPoolSize: 250 }),
      });

      grid.innerHTML = (data.results || [])
        .map((col) => {
          const hitsHtml = (col.hits || [])
            .map(
              (h) =>
                `<div class="hit-card">` +
                `<div class="hit-head"><span class="hit-title">${escapeHtml(h.title || h.chunk_id)}</span>` +
                `<span class="topic-badge" style="background:${escapeHtml(h.topic.color)}">${escapeHtml(h.topic.label)}</span></div>` +
                `<div class="hit-snip">${escapeHtml(h.snippet || "")}</div>` +
                `</div>`
            )
            .join("");
          return (
            `<div class="bench-col">` +
            `<div class="bench-col-head">` +
            `<div class="row-between"><span class="fw-600 mono">kind: "${escapeHtml(col.kind)}"</span>` +
            `<span class="tag tag-violet mono">${col.uniqueTopics} topics</span></div>` +
            `<div class="muted-note mono">${escapeHtml(formatMs(col.latencyMs))}</div>` +
            `</div>` +
            `${hitsHtml}` +
            `</div>`
          );
        })
        .join("");
      setDot("topic", "ok");
    } catch (err) {
      setDot("topic", "err");
      grid.innerHTML = `<div class="muted-note sig-crimson">Topic compare error: ${escapeHtml(err.message)}</div>`;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Section 7: 2-User Security-Trimmed Agent
     ------------------------------------------------------------------------ */
  async function loadAuthUsers() {
    try {
      const data = await labFetch("/api/auth/users");
      state.users = data;
      state.loaded.agent = true;
      renderAuthSlots();
    } catch (_err) {
      setDot("agent", "err");
    }
  }

  function renderAuthSlots() {
    ["userA", "userB"].forEach((slot) => {
      const u = state.users[slot] || { status: "signed_out" };
      const idEl = document.getElementById(`${slot}-identity`);
      const badgeEl = document.getElementById(`${slot}-badge`);
      const flowEl = document.getElementById(`${slot}-flow`);

      if (u.status === "signed_in") {
        if (idEl) idEl.textContent = `${u.name || "Signed in"} (${u.upn || ""})`;
        if (badgeEl) {
          badgeEl.textContent = "SIGNED IN";
          badgeEl.className = "tag tag-emerald";
        }
        if (flowEl) flowEl.hidden = true;
      } else if (u.status === "pending") {
        if (idEl) idEl.textContent = "Awaiting Device Code completion…";
        if (badgeEl) {
          badgeEl.textContent = "PENDING";
          badgeEl.className = "tag tag-amber";
        }
        if (flowEl) {
          flowEl.hidden = false;
          flowEl.innerHTML =
            `<div>Code: <strong class="mono">${escapeHtml(u.userCode || "")}</strong> · ` +
            `<a href="${escapeHtml(u.verificationUri || "https://microsoft.com/devicelogin")}" target="_blank" rel="noopener noreferrer">Open Device Login ↗</a></div>` +
            `<button class="btn btn-secondary btn-xs" type="button" data-poll-auth="1">Check Sign-in Status</button>`;
        }
      } else {
        if (idEl) idEl.textContent = "Signed out";
        if (badgeEl) {
          badgeEl.textContent = "SIGNED OUT";
          badgeEl.className = "tag tag-neutral";
        }
        if (flowEl) flowEl.hidden = true;
      }
    });

    const aSigned = state.users.userA && state.users.userA.status === "signed_in";
    const bSigned = state.users.userB && state.users.userB.status === "signed_in";
    setDot("agent", aSigned || bSigned ? "ok" : "");

    if (aclPipeline) {
      aclPipeline.setState({ signedIn: !!aSigned }, { signedIn: !!bSigned });
    }

    // Update inline auth bar on Section 4 (KB)
    const inlineBar = document.getElementById("kb-inline-auth");
    if (inlineBar) {
      inlineBar.innerHTML =
        `<span class="tag ${aSigned ? "tag-emerald" : "tag-neutral"}">User A: ${aSigned ? "OK" : "Out"}</span>` +
        `<span class="tag ${bSigned ? "tag-emerald" : "tag-neutral"}">User B: ${bSigned ? "OK" : "Out"}</span>` +
        `<button class="btn btn-ghost btn-xs" type="button" data-jump="agent">Manage Tokens →</button>`;
    }
  }

  async function handleAuthAction(slot, action) {
    if (action === "az-cli") {
      await labFetch(`/api/auth/${slot}/use-az-cli`, { method: "POST" });
      await loadAuthUsers();
    } else if (action === "device-code") {
      await labFetch(`/api/auth/${slot}/device-code`, { method: "POST" });
      await loadAuthUsers();
    } else if (action === "sign-out") {
      await labFetch(`/api/auth/${slot}/sign-out`, { method: "POST" });
      await loadAuthUsers();
    } else if (action === "paste") {
      const flowEl = document.getElementById(`${slot}-flow`);
      if (!flowEl) return;
      flowEl.hidden = false;
      flowEl.innerHTML =
        `<div class="field-label">Paste Entra Bearer JWT for ${escapeHtml(slot)}:</div>` +
        `<textarea class="code-input mono" rows="2" id="paste-tok-${slot}" placeholder="eyJ0eXAiOiJKV1QiLC..."></textarea>` +
        `<button class="btn btn-primary btn-xs" type="button" data-submit-paste="${slot}">Save Token</button>`;
    }
  }

  async function runAgentCompare(ev) {
    ev.preventDefault();
    const btn = document.getElementById("btn-agent-run");
    const statusBadge = document.getElementById("acl-pipeline-status");
    const prompt = document.getElementById("agent-prompt").value.trim();

    if (btn) btn.disabled = true;
    if (statusBadge) statusBadge.textContent = "Racing User A & User B…";
    setDot("agent", "busy");

    try {
      const data = await labFetch("/api/agent/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, slots: ["userA", "userB"] }),
      });

      const resA = data.results && data.results.userA;
      const resB = data.results && data.results.userB;

      [
        { slot: "userA", res: resA },
        { slot: "userB", res: resB },
      ].forEach(({ slot, res }) => {
        const latEl = document.getElementById(`race-lat-${slot}`);
        const outEl = document.getElementById(`race-out-${slot}`);
        if (!res) return;
        if (latEl) latEl.textContent = res.latencyMs ? formatMs(res.latencyMs) : "—";
        if (outEl) {
          if (res.error) {
            outEl.innerHTML = `<span class="sig-crimson">${escapeHtml(res.error)}</span>`;
          } else {
            const tools = (res.toolCalls || [])
              .map((t) => `<span class="tag tag-violet mono">MCP: ${escapeHtml(t.name || t.type)}</span>`)
              .join(" ");
            outEl.innerHTML = `${tools ? `<div style="margin-bottom:8px;">${tools}</div>` : ""}${escapeHtml(res.answer || "(Empty response)")}`;
          }
        }
      });

      if (aclPipeline) {
        aclPipeline.setState(
          { status: resA && !resA.error ? "pass" : "trimmed" },
          { status: resB && !resB.error ? "pass" : "trimmed" }
        );
      }
      if (statusBadge) statusBadge.textContent = "Race Complete";
      setDot("agent", "ok");
    } catch (err) {
      if (statusBadge) statusBadge.textContent = "Error";
      setDot("agent", "err");
      document.getElementById("race-out-userA").textContent = err.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Section 8: Dedicated R x P & Serverless CU/h Calculator
     ------------------------------------------------------------------------ */
  function updateScalingModel() {
    const r = Number(document.getElementById("scale-r").value);
    const p = Number(document.getElementById("scale-p").value);
    const su = r * p;

    document.getElementById("scale-r-val").textContent = String(r);
    document.getElementById("scale-p-val").textContent = String(p);
    document.getElementById("scale-su-badge").textContent = `${su} SU`;

    const slaStrip = document.getElementById("scale-sla-strip");
    if (slaStrip) {
      const readSla = r >= 2 ? "99.9% Read SLA" : "No Read SLA (R=1)";
      const writeSla = r >= 3 ? "99.9% Read + Write SLA" : "Write SLA requires R≥3";
      slaStrip.innerHTML =
        `<span class="tag ${r >= 2 ? "tag-emerald" : "tag-amber"}">${escapeHtml(readSla)}</span>` +
        `<span class="tag ${r >= 3 ? "tag-emerald" : "tag-neutral"}">${escapeHtml(writeSla)}</span>`;
    }

    const gridViz = document.getElementById("scale-grid-viz");
    if (gridViz) {
      gridViz.style.gridTemplateColumns = `repeat(${p}, minmax(0, 1fr))`;
      const cells = [];
      for (let ri = 1; ri <= r; ri++) {
        for (let pi = 1; pi <= p; pi++) {
          cells.push(`<div class="rp-cell">R${ri} · Copy of P${pi}</div>`);
        }
      }
      gridViz.innerHTML = cells.join("");
    }

    // Serverless calculator
    const activeHrs = Number(document.getElementById("sv-hrs").value);
    const peakCu = Number(document.getElementById("sv-cu").value);
    const gb = Number(document.getElementById("sv-gb").value);

    document.getElementById("sv-hrs-val").textContent = `${activeHrs} h`;
    document.getElementById("sv-cu-val").textContent = `${peakCu} CU`;
    document.getElementById("sv-gb-val").textContent = `${gb} GB`;

    if (scalingCurve) scalingCurve.update(activeHrs, peakCu);

    const dedCuMonth = peakCu * 24 * 30;
    const svCuMonth = Math.round(peakCu * 0.72 * activeHrs * 30);
    const idleHrs = 24 - activeHrs;
    const summaryEl = document.getElementById("sv-summary");
    if (summaryEl) {
      summaryEl.innerHTML =
        `<div class="kv-item"><span class="kv-k">Dedicated Monthly Compute</span><span class="kv-v mono">${dedCuMonth.toLocaleString()} CU-h</span></div>` +
        `<div class="kv-item"><span class="kv-k">Serverless Active Compute</span><span class="kv-v mono sig-emerald">${svCuMonth.toLocaleString()} CU-h</span></div>` +
        `<div class="kv-item"><span class="kv-k">Idle Compute (0 CU/h after ~10m)</span><span class="kv-v mono">${idleHrs} h/day @ 0 CU/h</span></div>` +
        `<div class="kv-item"><span class="kv-k">Storage Billed Separately</span><span class="kv-v mono sig-amber">${gb} GB/month (always billed)</span></div>`;
    }
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function init() {
    initWireControls();

    // Instantiate canvases
    skillsConveyor = new SkillsConveyor(
      document.getElementById("canvas-skills-conveyor"),
      document.getElementById("conveyor-stage-desc")
    );
    vectorSim = new VectorSpaceSim(document.getElementById("canvas-vector-sim"), {
      params: document.getElementById("sim-params"),
      ops: document.getElementById("sim-ops"),
      ram: document.getElementById("sim-ram"),
      recall: document.getElementById("sim-recall"),
      stage: document.getElementById("sim-stage"),
      hint: document.getElementById("sim-sub-hint"),
    });
    kbSplitter = new KbSplitterCanvas(document.getElementById("canvas-kb-splitter"));
    entityGraph = new EntityGraphCanvas(
      document.getElementById("canvas-entity-graph"),
      document.getElementById("graph-hover-tip"),
      renderSelectedGraphNode
    );
    topicSim = new TopicDiversitySim(
      document.getElementById("canvas-topic-sim"),
      document.getElementById("topic-sim-unique")
    );
    aclPipeline = new AclPipelineViz(document.getElementById("canvas-acl-pipeline"));
    scalingCurve = new ScalingCurveCanvas(document.getElementById("canvas-scaling-curve"));

    // Navigation & Rail collapse
    document.getElementById("btn-rail-toggle").addEventListener("click", () => {
      const rail = document.getElementById("nav-rail");
      const collapsed = rail.classList.toggle("is-collapsed");
      document.getElementById("btn-rail-toggle").setAttribute("aria-expanded", String(!collapsed));
      setTimeout(redrawActiveCanvases, 180);
    });

    document.querySelectorAll(".rail-item").forEach((btn) => {
      btn.addEventListener("click", () => activateSection(btn.getAttribute("data-state")));
    });

    document.body.addEventListener("click", (ev) => {
      const jumpBtn = ev.target.closest("[data-jump]");
      if (jumpBtn) activateSection(jumpBtn.getAttribute("data-jump"));

      const authBtn = ev.target.closest("[data-auth-action]");
      if (authBtn) {
        handleAuthAction(authBtn.getAttribute("data-slot"), authBtn.getAttribute("data-auth-action"));
      }

      const pollBtn = ev.target.closest("[data-poll-auth]");
      if (pollBtn) loadAuthUsers();

      const pasteSubmit = ev.target.closest("[data-submit-paste]");
      if (pasteSubmit) {
        const slot = pasteSubmit.getAttribute("data-submit-paste");
        const val = document.getElementById(`paste-tok-${slot}`)?.value.trim();
        if (val) {
          labFetch(`/api/auth/${slot}/paste-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: val }),
          }).then(loadAuthUsers);
        }
      }

      const legendBtn = ev.target.closest("[data-graph-type]");
      if (legendBtn && entityGraph) {
        const t = legendBtn.getAttribute("data-graph-type");
        entityGraph.toggleType(t);
        legendBtn.classList.toggle("is-dim");
      }
    });

    // Mode switch & Present Scale
    document.getElementById("btn-mode-brief").addEventListener("click", () => setRegister("streamlined"));
    document.getElementById("btn-mode-lab").addEventListener("click", () => setRegister("dense"));
    document.getElementById("btn-scale-toggle").addEventListener("click", () => {
      const isPresent = document.documentElement.getAttribute("data-scale") === "present";
      setPresentScale(!isPresent);
    });

    // Section 1 refresh
    document.getElementById("btn-refresh-overview").addEventListener("click", () => {
      loadConfig();
      loadVectorStats();
      loadGraphOverview();
    });

    // Section 2 controls
    document.getElementById("btn-skills-load").addEventListener("click", loadSkillsOverview);
    document.getElementById("btn-conv-step").addEventListener("click", () => skillsConveyor.step());
    document.getElementById("btn-conv-play").addEventListener("click", (ev) => skillsConveyor.togglePlay(ev.currentTarget));
    document.getElementById("btn-conv-reset").addEventListener("click", () => skillsConveyor.reset());
    document.getElementById("skills-chunk-filter").addEventListener("input", (ev) => {
      const q = ev.target.value.trim().toLowerCase();
      const all = (state.skillsData && state.skillsData.sampleChunks) || [];
      renderChunks(
        q ? all.filter((c) => `${c.title || ""} ${c.chunk || ""}`.toLowerCase().includes(q)) : all
      );
    });

    // Section 3 controls
    document.querySelectorAll("[data-vec-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-vec-mode]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        vectorSim.setMode(btn.getAttribute("data-vec-mode"));
      });
    });
    document.getElementById("btn-vec-step").addEventListener("click", () => vectorSim.step());
    document.getElementById("btn-vec-play").addEventListener("click", (ev) => vectorSim.togglePlay(ev.currentTarget));
    document.getElementById("btn-vec-reset").addEventListener("click", () => vectorSim.reset());
    document.getElementById("vec-k").addEventListener("input", (ev) => {
      document.getElementById("vec-k-val").textContent = ev.target.value;
      vectorSim.k = Number(ev.target.value);
      vectorSim.recompute();
    });
    document.getElementById("vec-os").addEventListener("input", (ev) => {
      document.getElementById("vec-os-val").textContent = `${ev.target.value}×`;
      vectorSim.oversampling = Number(ev.target.value);
      vectorSim.recompute();
    });
    document.getElementById("form-vector-compare").addEventListener("submit", runVectorCompare);

    // Section 4 controls
    document.getElementById("btn-kb-step").addEventListener("click", () => kbSplitter.step());
    document.getElementById("btn-kb-reset").addEventListener("click", () => kbSplitter.reset());
    document.getElementById("form-kb-retrieve").addEventListener("submit", runKbRetrieve);

    // Section 5 controls
    document.getElementById("btn-graph-zoom-in").addEventListener("click", () => entityGraph.zoom(1.2));
    document.getElementById("btn-graph-zoom-out").addEventListener("click", () => entityGraph.zoom(0.83));
    document.getElementById("btn-graph-fit").addEventListener("click", () => entityGraph.fitView());
    document.getElementById("btn-graph-clear-hl").addEventListener("click", () => entityGraph.clearHighlight());
    document.getElementById("gql-preset").addEventListener("change", (ev) => {
      document.getElementById("gql-input").value = ev.target.value;
    });
    document.getElementById("form-graph-gql").addEventListener("submit", runGraphGql);
    document.getElementById("form-graph-retrieve").addEventListener("submit", runGraphRetrieve);

    // Section 6 controls
    const syncTopicSliders = () => {
      const k = Number(document.getElementById("topic-k").value);
      const df = Number(document.getElementById("topic-df").value);
      document.getElementById("topic-k-val").textContent = String(k);
      document.getElementById("topic-df-val").textContent = df.toFixed(2);
      topicSim.update(k, df);
    };
    document.getElementById("topic-k").addEventListener("input", syncTopicSliders);
    document.getElementById("topic-df").addEventListener("input", syncTopicSliders);
    document.getElementById("form-topic-compare").addEventListener("submit", runTopicCompare);

    // Section 7 controls
    document.getElementById("form-agent-compare").addEventListener("submit", runAgentCompare);

    // Section 8 controls
    ["scale-r", "scale-p", "sv-hrs", "sv-cu", "sv-gb"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateScalingModel);
    });
    updateScalingModel();

    window.addEventListener("resize", redrawActiveCanvases);

    // Apply initial URL params & kick off live telemetry once
    const initial = readUrlParams();
    if (initial.present) setPresentScale(true);
    state.loaded.vectors = true;
    state.loaded.entity = true;
    state.loaded.agent = true;
    activateSection(initial.section, { skipUrl: true });

    loadConfig();
    loadVectorStats();
    loadGraphOverview();
    loadAuthUsers();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
