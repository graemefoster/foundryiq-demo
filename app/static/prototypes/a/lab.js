/* ==========================================================================
   Foundry IQ — Direction A: Live Lab & Colourised JSON API Inspector
   Directly wired to the running FastAPI backend (/api/*).
   All dynamic strings escaped via escapeHtml() — zero unescaped innerHTML.
   ========================================================================== */

(function () {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function highlightJson(obj) {
    const raw = escapeHtml(JSON.stringify(obj, null, 2));
    return raw.replace(
      /(&quot;(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\&])*?&quot;(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = "j-num";
        if (/^&quot;/.test(match)) {
          cls = /:$/.test(match) ? "j-key" : "j-str";
        } else if (/true|false/.test(match)) {
          cls = "j-bool";
        } else if (/null/.test(match)) {
          cls = "j-null";
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  }

  function fmtBytes(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  class LiveLabManager {
    constructor(opts) {
      this.labPane = opts.labPane;
      this.apiHistoryStrip = opts.apiHistoryStrip;
      this.apiDetailView = opts.apiDetailView;
      this.apiCallCount = opts.apiCallCount;
      this.onDataLoaded = opts.onDataLoaded || function () {};
      this.history = [];
      this.selectedCallIdx = -1;
      this.activeChapter = "overview";
      this.config = null;
    }

    async apiFetch(method, url, body) {
      const t0 = performance.now();
      const fetchOpts = {
        method,
        headers: { "Content-Type": "application/json" },
      };
      if (body !== undefined) {
        fetchOpts.body = JSON.stringify(body);
      }
      const res = await fetch(url, fetchOpts);
      const ms = Math.round(performance.now() - t0);
      let data = null;
      try {
        data = await res.json();
      } catch (_e) {
        data = { rawText: await res.text() };
      }
      this.recordCall({
        method,
        url,
        status: res.status,
        ms,
        requestBody: body || null,
        response: data,
        azureCall: data && data.azureCall ? data.azureCall : null,
      });
      if (!res.ok) {
        const msg = (data && data.detail) || `HTTP ${res.status}`;
        throw new Error(msg);
      }
      return data;
    }

    recordCall(entry) {
      this.history.unshift(entry);
      if (this.history.length > 20) this.history.pop();
      this.selectedCallIdx = 0;
      if (this.apiCallCount) {
        this.apiCallCount.textContent = String(this.history.length);
        this.apiCallCount.hidden = false;
      }
      this.renderApiInspector();
    }

    clearHistory() {
      this.history = [];
      this.selectedCallIdx = -1;
      if (this.apiCallCount) {
        this.apiCallCount.textContent = "0";
        this.apiCallCount.hidden = true;
      }
      this.renderApiInspector();
    }

    renderApiInspector() {
      if (!this.apiHistoryStrip || !this.apiDetailView) return;
      if (this.history.length === 0) {
        this.apiHistoryStrip.innerHTML = "";
        this.apiDetailView.innerHTML =
          '<div class="empty-state">Trigger any Live Lab action to inspect the request and colourised JSON response.</div>';
        return;
      }

      this.apiHistoryStrip.innerHTML = this.history
        .map((item, idx) => {
          const active = idx === this.selectedCallIdx ? " is-active" : "";
          return `<button type="button" class="api-hist-btn${active}" data-idx="${idx}">${escapeHtml(item.method)} ${escapeHtml(item.url)} (${item.status})</button>`;
        })
        .join("");

      this.apiHistoryStrip.querySelectorAll(".api-hist-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.selectedCallIdx = Number(btn.dataset.idx);
          this.renderApiInspector();
        });
      });

      const cur = this.history[this.selectedCallIdx] || this.history[0];
      const statusTag = cur.status >= 200 && cur.status < 300 ? "sq-tag-emerald" : "sq-tag-crimson";
      let html = `
        <div class="lab-card">
          <div class="lab-card-head">
            <span class="mono">${escapeHtml(cur.method)} ${escapeHtml(cur.url)}</span>
            <span class="sq-tag ${statusTag}">${cur.status} · ${cur.ms}ms</span>
          </div>
      `;
      if (cur.azureCall) {
        html += `<div class="meta-k">Underlying Azure REST Call</div><pre class="json-block">${highlightJson(cur.azureCall)}</pre>`;
      } else if (cur.requestBody) {
        html += `<div class="meta-k">Request Body</div><pre class="json-block">${highlightJson(cur.requestBody)}</pre>`;
      }
      html += `<div class="meta-k">Response Payload</div><pre class="json-block">${highlightJson(cur.response)}</pre></div>`;
      this.apiDetailView.innerHTML = html;
    }

    renderLabForChapter(chapter) {
      this.activeChapter = chapter;
      switch (chapter) {
        case "overview":
          this._renderOverviewLab();
          break;
        case "skills":
          this._renderSkillsLab();
          break;
        case "vectors":
          this._renderVectorsLab();
          break;
        case "kb":
          this._renderKbLab();
          break;
        case "entity":
          this._renderEntityLab();
          break;
        case "topic":
          this._renderTopicLab();
          break;
        case "agent":
          this._renderAgentLab();
          break;
        case "scaling":
          this._renderScalingLab();
          break;
        default:
          this._renderOverviewLab();
      }
    }

    /* ---- 0. OVERVIEW LAB ---- */
    _renderOverviewLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Live Azure Environment Probe</h2>
          <p>Verify live FastAPI connectivity to Azure AI Search, Vector Benchmark Indexes, and Entity Graph.</p>
        </div>
        <div class="lab-form">
          <div class="lab-row">
            <button type="button" class="primary-btn btn-sm" id="labRunHealthBtn">Run Live Probes</button>
          </div>
        </div>
        <div class="lab-results" id="overviewLabOut">
          <div class="empty-state">Click "Run Live Probes" to fetch /api/config, /api/vectors/stats, and /api/graph/overview.</div>
        </div>
      `;
      const btn = this.labPane.querySelector("#labRunHealthBtn");
      const out = this.labPane.querySelector("#overviewLabOut");
      btn.addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Probing live Azure endpoints…</div>';
        try {
          const [cfg, vec, graph] = await Promise.all([
            this.apiFetch("GET", "/api/config"),
            this.apiFetch("GET", "/api/vectors/stats"),
            this.apiFetch("GET", "/api/graph/overview"),
          ]);
          this.onDataLoaded("vectors", vec);
          this.onDataLoaded("graph", graph);
          const mkCard = (headTitle, badgeText, badgeCls, lines) => {
            const card = document.createElement("div");
            card.className = "lab-card";
            const head = document.createElement("div");
            head.className = "lab-card-head";
            const s1 = document.createElement("span");
            s1.textContent = headTitle;
            const s2 = document.createElement("span");
            s2.className = `sq-tag ${badgeCls}`;
            s2.textContent = badgeText;
            head.appendChild(s1);
            head.appendChild(s2);
            const body = document.createElement("div");
            body.className = "mono";
            body.style.fontSize = "0.78rem";
            lines.forEach((line, idx) => {
              if (idx > 0) body.appendChild(document.createElement("br"));
              body.appendChild(document.createTextNode(line));
            });
            card.appendChild(head);
            card.appendChild(body);
            return card;
          };
          out.replaceChildren(
            mkCard("/api/config", "LIVE", "sq-tag-emerald", [
              `Search: ${cfg.searchServiceName}`,
              `KB: ${cfg.knowledgeBaseName}`,
              `Agent: ${cfg.promptAgentName} (${cfg.agentModel})`,
            ]),
            mkCard(
              "/api/vectors/stats",
              `${vec.indexes.length} INDEXES`,
              "sq-tag-cobalt",
              vec.indexes.map((i) => `${i.name}: ${i.documentCount} docs`)
            ),
            mkCard("/api/graph/overview", `${graph.nodes.length} NODES · ${graph.edges.length} EDGES`, "sq-tag-violet", [
              `Graph Index: ${graph.graphIndexName}`,
            ])
          );
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 1. SKILLS LAB ---- */
    _renderSkillsLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Skills Pipeline &amp; Projected Chunks</h2>
          <p>Calls <code>GET /api/skills/overview</code> for live skillset definition, indexer status, and indexed chunks.</p>
        </div>
        <div class="lab-form">
          <div class="lab-row">
            <button type="button" class="primary-btn btn-sm" id="labLoadSkillsBtn">Fetch Live Skills Overview</button>
          </div>
        </div>
        <div class="lab-results" id="skillsLabOut">
          <div class="empty-state">Click above to inspect the live skillset and projected chunks.</div>
        </div>
      `;
      const out = this.labPane.querySelector("#skillsLabOut");
      this.labPane.querySelector("#labLoadSkillsBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Loading GET /api/skills/overview…</div>';
        try {
          const data = await this.apiFetch("GET", "/api/skills/overview");
          const skills = (data.skillset && data.skillset.skills) || [];
          const stats = data.indexStats || {};
          const chunks = (data.sampleChunks || []).slice(0, 6);
          const summaryCard = document.createElement("div");
          summaryCard.className = "lab-card";
          const sHead = document.createElement("div");
          sHead.className = "lab-card-head";
          const sTitle = document.createElement("span");
          sTitle.textContent = "Index: contoso-policies-skills";
          const sTag = document.createElement("span");
          sTag.className = "sq-tag sq-tag-emerald";
          sTag.textContent = `${stats.documentCount || 0} chunks · ${fmtBytes(stats.storageSize)}`;
          sHead.appendChild(sTitle);
          sHead.appendChild(sTag);
          const sBody = document.createElement("div");
          sBody.className = "mono";
          sBody.style.fontSize = "0.76rem";
          sBody.textContent = `Skills (${skills.length}): ${skills.map((s) => s.name || s["@odata.type"]).join(" → ")}`;
          summaryCard.appendChild(sHead);
          summaryCard.appendChild(sBody);

          const chunksCard = document.createElement("div");
          chunksCard.className = "lab-card";
          const cHead = document.createElement("div");
          cHead.className = "lab-card-head";
          const cTitle = document.createElement("span");
          cTitle.textContent = "Sample Projected Chunks";
          const cTag = document.createElement("span");
          cTag.className = "sq-tag sq-tag-neutral";
          cTag.textContent = `TOP ${chunks.length}`;
          cHead.appendChild(cTitle);
          cHead.appendChild(cTag);
          chunksCard.appendChild(cHead);

          chunks.forEach((c) => {
            const item = document.createElement("div");
            item.className = "hit-item";
            const ih = document.createElement("div");
            ih.className = "hit-head";
            const it = document.createElement("span");
            it.textContent = c.title || c.chunk_id;
            const idSpan = document.createElement("span");
            idSpan.className = "mono";
            idSpan.style.fontSize = "0.72rem";
            idSpan.style.color = "#64748b";
            idSpan.textContent = c.chunk_id;
            ih.appendChild(it);
            ih.appendChild(idSpan);
            const snip = document.createElement("p");
            snip.className = "hit-snippet";
            snip.textContent = `${(c.chunk || "").slice(0, 170)}…`;
            item.appendChild(ih);
            item.appendChild(snip);
            chunksCard.appendChild(item);
          });
          out.replaceChildren(summaryCard, chunksCard);
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 2. VECTORS LAB ---- */
    _renderVectorsLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Vector Compression &amp; Recall@K Benchmark</h2>
          <p>Live <code>GET /api/vectors/stats</code> and <code>POST /api/vectors/compare</code> across all 4 benchmark indexes.</p>
        </div>
        <div class="lab-form">
          <div class="lab-field">
            <label for="vecQueryInput">Search Query</label>
            <input id="vecQueryInput" class="lab-input" value="How many days can I work remotely from abroad?" />
          </div>
          <div class="lab-row">
            <label class="lab-field" style="flex:1"><span>Top-K</span><input id="vecKInput" type="number" min="1" max="15" value="5" class="lab-input" /></label>
            <label class="lab-field" style="flex:1"><span>Oversampling</span><input id="vecOsInput" type="number" min="1" max="20" step="1" value="4" class="lab-input" /></label>
          </div>
          <div class="lab-row" style="justify-content:space-between">
            <label class="lab-check"><input type="checkbox" id="vecHybridCheck" /> Enable Hybrid (BM25 + RRF)</label>
            <div class="lab-row">
              <button type="button" class="secondary-btn btn-sm" id="labVecStatsBtn">Index Stats</button>
              <button type="button" class="primary-btn btn-sm" id="labVecCompareBtn">Run 4-Way Compare</button>
            </div>
          </div>
        </div>
        <div class="lab-results" id="vecLabOut">
          <div class="empty-state">Run Index Stats or 4-Way Compare to measure live bytes, latency, and Recall@K.</div>
        </div>
      `;
      const out = this.labPane.querySelector("#vecLabOut");

      this.labPane.querySelector("#labVecStatsBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Fetching GET /api/vectors/stats…</div>';
        try {
          const data = await this.apiFetch("GET", "/api/vectors/stats");
          this.onDataLoaded("vectors", data);
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>Vector Index Footprint</span><span class="sq-tag sq-tag-cobalt">LIVE STATS</span></div>
              <table class="lab-table">
                <thead><tr><th>Index</th><th>Compression</th><th>Vec Bytes</th><th>% Float32</th></tr></thead>
                <tbody>
                  ${data.indexes
                    .map(
                      (r) => `<tr>
                        <td class="mono">${escapeHtml(r.name)}</td>
                        <td>${escapeHtml(r.compression)}</td>
                        <td class="mono">${fmtBytes(r.vectorIndexSize)}</td>
                        <td class="mono">${r.vectorPctOfFloat32 != null ? escapeHtml(r.vectorPctOfFloat32) + "%" : "—"}</td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });

      this.labPane.querySelector("#labVecCompareBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Running POST /api/vectors/compare across 4 indexes…</div>';
        try {
          const body = {
            query: this.labPane.querySelector("#vecQueryInput").value.trim(),
            k: Number(this.labPane.querySelector("#vecKInput").value) || 5,
            oversampling: Number(this.labPane.querySelector("#vecOsInput").value) || 4,
            useHybrid: this.labPane.querySelector("#vecHybridCheck").checked,
          };
          const data = await this.apiFetch("POST", "/api/vectors/compare", body);
          const rowsHtml = data.results
            .map(
              (r) => `<tr>
                <td class="mono">${escapeHtml(r.name)}</td>
                <td class="mono">${escapeHtml(r.latencyMs)} ms</td>
                <td class="mono"><strong>${escapeHtml(r.recallAtK)}%</strong></td>
                <td>${escapeHtml((r.hits[0] && r.hits[0].title) || "—")}</td>
              </tr>`
            )
            .join("");
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>4-Index Latency &amp; Recall@${escapeHtml(data.k)}</span><span class="sq-tag sq-tag-emerald">LIVE</span></div>
              <table class="lab-table">
                <thead><tr><th>Index</th><th>Latency</th><th>Recall@K</th><th>Top Hit</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 3. KNOWLEDGE BASE & SHAREPOINT LAB ---- */
    _renderKbLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Knowledge Base Agentic Retrieval [PREVIEW]</h2>
          <p>Calls <code>GET /api/kb/overview</code> and <code>POST /api/kb/retrieve</code> (kept at <code>low</code> reasoning effort in australiaeast).</p>
        </div>
        <div class="lab-note">SharePoint remote knowledge source freshness follows M365 propagation (not immediate).</div>
        <div class="lab-form" style="margin-top:10px">
          <div class="lab-field">
            <label for="kbQueryInput">Question</label>
            <input id="kbQueryInput" class="lab-input" value="What are Contoso's remote work and parental leave policies?" />
          </div>
          <div class="lab-row">
            <label class="lab-check"><input type="checkbox" id="kbSrcSearch" checked /> Search Index KS</label>
            <label class="lab-check"><input type="checkbox" id="kbSrcSp" checked /> Remote SharePoint KS</label>
            <select id="kbEffortSel" class="lab-select" style="width:auto">
              <option value="low" selected>Effort: low (default)</option>
              <option value="minimal">Effort: minimal</option>
            </select>
          </div>
          <div class="lab-row">
            <button type="button" class="secondary-btn btn-sm" id="labKbOverviewBtn">KB Overview</button>
            <button type="button" class="primary-btn btn-sm" id="labKbRetrieveBtn">Run /api/kb/retrieve</button>
          </div>
        </div>
        <div class="lab-results" id="kbLabOut">
          <div class="empty-state">Inspect KB metadata or execute a live multi-source retrieval.</div>
        </div>
      `;
      const out = this.labPane.querySelector("#kbLabOut");

      this.labPane.querySelector("#labKbOverviewBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Fetching GET /api/kb/overview…</div>';
        try {
          const data = await this.apiFetch("GET", "/api/kb/overview");
          const kb = data.knowledgeBase || {};
          const sources = data.knowledgeSources || [];
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>${escapeHtml(kb.name || "Knowledge Base")}</span><span class="sq-tag sq-tag-amber">PREVIEW</span></div>
              <div class="mono" style="font-size:0.76rem">Sources: ${sources.map((s) => `${escapeHtml(s.name)} (${escapeHtml(s.kind || "source")})`).join(", ")}</div>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });

      this.labPane.querySelector("#labKbRetrieveBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Calling POST /api/kb/retrieve…</div>';
        try {
          const body = {
            query: this.labPane.querySelector("#kbQueryInput").value.trim(),
            reasoningEffort: this.labPane.querySelector("#kbEffortSel").value,
            includeSearchIndex: this.labPane.querySelector("#kbSrcSearch").checked,
            includeSharePoint: this.labPane.querySelector("#kbSrcSp").checked,
            userSlot: "default",
          };
          const data = await this.apiFetch("POST", "/api/kb/retrieve", body);
          const refs = (data.raw && data.raw.references) || [];
          const acts = (data.raw && data.raw.activity) || [];
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>Retrieval Complete</span><span class="sq-tag sq-tag-emerald">${escapeHtml(data.latencyMs)} ms · ${refs.length} refs</span></div>
              <div class="mono" style="font-size:0.76rem">Activity steps: ${acts.length} · Open "{ } API Inspector" for full grounded payload.</div>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 4. ENTITY GRAPH & GQL LAB ---- */
    _renderEntityLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Entity Graph &amp; GQL Explorer [PREVIEW]</h2>
          <p>Live <code>GET /api/graph/overview</code>, <code>POST /api/graph/gql</code>, and <code>POST /api/graph/retrieve</code>.</p>
        </div>
        <div class="lab-form">
          <div class="lab-field">
            <label for="gqlTextarea">GQL Query</label>
            <textarea id="gqlTextarea" class="lab-textarea">MATCH (d:Department)-[r1]->(p:Policy)-[r2]->(rule:ProgramOrRule) RETURN d.name AS dept, p.name AS policy, rule.name AS rule LIMIT 12</textarea>
          </div>
          <div class="lab-row" style="justify-content:space-between">
            <label class="lab-check"><input type="checkbox" id="gqlHydrateCheck" checked /> Hydrate Provenance</label>
            <div class="lab-row">
              <button type="button" class="secondary-btn btn-sm" id="labGraphOverviewBtn">Load Graph</button>
              <button type="button" class="primary-btn btn-sm" id="labRunGqlBtn">Execute GQL</button>
            </div>
          </div>
        </div>
        <div class="lab-form">
          <div class="lab-field">
            <label for="graphNlInput">Natural Language Multi-Hop Retrieve</label>
            <input id="graphNlInput" class="lab-input" value="Which policies and rules apply to full-time employees in Australia?" />
          </div>
          <button type="button" class="secondary-btn btn-sm" id="labGraphRetrieveBtn">Run /api/graph/retrieve</button>
        </div>
        <div class="lab-results" id="entityLabOut">
          <div class="empty-state">Load the live graph or execute a GQL query against the Azure AI Search graph index.</div>
        </div>
      `;
      const out = this.labPane.querySelector("#entityLabOut");

      this.labPane.querySelector("#labGraphOverviewBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Fetching GET /api/graph/overview…</div>';
        try {
          const data = await this.apiFetch("GET", "/api/graph/overview");
          this.onDataLoaded("graph", data);
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>Graph Index: ${escapeHtml(data.graphIndexName)}</span><span class="sq-tag sq-tag-violet">${data.nodes.length} nodes · ${data.edges.length} edges</span></div>
              <div class="mono" style="font-size:0.76rem">Synced live graph nodes into the stage diagram.</div>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });

      this.labPane.querySelector("#labRunGqlBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Executing POST /api/graph/gql…</div>';
        try {
          const body = {
            gql: this.labPane.querySelector("#gqlTextarea").value.trim(),
            hydrate: this.labPane.querySelector("#gqlHydrateCheck").checked,
          };
          const data = await this.apiFetch("POST", "/api/graph/gql", body);
          const rows = (data.raw && data.raw.value) || [];
          const card = document.createElement("div");
          card.className = "lab-card";
          const head = document.createElement("div");
          head.className = "lab-card-head";
          const titleSpan = document.createElement("span");
          titleSpan.textContent = "GQL Result Rows";
          const tagSpan = document.createElement("span");
          tagSpan.className = "sq-tag sq-tag-emerald";
          tagSpan.textContent = `${rows.length} rows · ${data.latencyMs} ms`;
          head.appendChild(titleSpan);
          head.appendChild(tagSpan);
          const pre = document.createElement("pre");
          pre.className = "json-block";
          pre.textContent = JSON.stringify(rows.slice(0, 6), null, 2);
          card.appendChild(head);
          card.appendChild(pre);
          out.replaceChildren(card);
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });

      this.labPane.querySelector("#labGraphRetrieveBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Executing POST /api/graph/retrieve…</div>';
        try {
          const body = { query: this.labPane.querySelector("#graphNlInput").value.trim() };
          const data = await this.apiFetch("POST", "/api/graph/retrieve", body);
          const refs = (data.raw && data.raw.references) || [];
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>Multi-Hop Graph Retrieve</span><span class="sq-tag sq-tag-violet">${escapeHtml(data.latencyMs)} ms · ${refs.length} refs</span></div>
              <div class="mono" style="font-size:0.76rem">See "{ } API Inspector" for generated GQL &amp; hydrated provenance.</div>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 5. TOPIC GRAPH LAB ---- */
    _renderTopicLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Topic Graph Diversity Comparison [PREVIEW]</h2>
          <p>Runs <code>POST /api/topic-graph/compare</code> across <code>none</code>, <code>balanced</code>, and <code>diverse</code>.</p>
        </div>
        <div class="lab-form">
          <div class="lab-field">
            <label for="topicQueryInput">Broad Query</label>
            <input id="topicQueryInput" class="lab-input" value="employee benefits leave travel remote work policies" />
          </div>
          <div class="lab-row">
            <label class="lab-field" style="flex:1"><span>Top-K</span><input id="topicKInput" type="number" min="3" max="12" value="6" class="lab-input" /></label>
            <label class="lab-field" style="flex:1"><span>Diversity Factor</span><input id="topicDivInput" type="number" min="0.1" max="1.0" step="0.1" value="0.6" class="lab-input" /></label>
          </div>
          <button type="button" class="primary-btn btn-sm" id="labTopicRunBtn">Compare Topic Modes</button>
        </div>
        <div class="lab-results" id="topicLabOut">
          <div class="empty-state">Run the comparison to observe unique topic coverage across modes.</div>
        </div>
      `;
      const out = this.labPane.querySelector("#topicLabOut");
      this.labPane.querySelector("#labTopicRunBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Calling POST /api/topic-graph/compare…</div>';
        try {
          const body = {
            query: this.labPane.querySelector("#topicQueryInput").value.trim(),
            k: Number(this.labPane.querySelector("#topicKInput").value) || 6,
            diversityFactor: Number(this.labPane.querySelector("#topicDivInput").value) || 0.6,
            minDiversityPoolSize: 250,
          };
          const data = await this.apiFetch("POST", "/api/topic-graph/compare", body);
          out.innerHTML = data.results
            .map(
              (m) => `
              <div class="lab-card">
                <div class="lab-card-head">
                  <span class="mono">kind: "${escapeHtml(m.kind)}"</span>
                  <span class="sq-tag sq-tag-violet">${m.uniqueTopics} unique topics · ${escapeHtml(m.latencyMs)} ms</span>
                </div>
                ${m.hits
                  .slice(0, 4)
                  .map(
                    (h) => `
                  <div class="hit-item">
                    <div class="hit-head">
                      <span>${escapeHtml(h.title || h.chunk_id)}</span>
                      <span class="sq-tag sq-tag-neutral" style="border-color:${escapeHtml(h.topic.color)};color:${escapeHtml(h.topic.color)}">${escapeHtml(h.topic.label)}</span>
                    </div>
                  </div>`
                  )
                  .join("")}
              </div>`
            )
            .join("");
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 6. 2-USER AGENT LAB ---- */
    _renderAgentLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>2-User Security-Trimmed Prompt Agent [PREVIEW]</h2>
          <p>Manage User A / User B Entra tokens via <code>/api/auth/*</code> and compare <code>POST /api/agent/compare</code>.</p>
        </div>
        <div class="lab-card" style="margin-bottom:12px">
          <div class="lab-card-head"><span>Entra User Sessions</span><button type="button" class="secondary-btn btn-sm" id="labRefreshUsersBtn">Refresh</button></div>
          <div id="agentUsersBox" class="mono" style="font-size:0.78rem">Loading /api/auth/users…</div>
          <div class="lab-row" style="margin-top:10px">
            <button type="button" class="secondary-btn btn-sm" id="labUserACliBtn">User A: Use az CLI</button>
            <button type="button" class="secondary-btn btn-sm" id="labUserBCodeBtn">User B: Device Code</button>
            <button type="button" class="secondary-btn btn-sm" id="labUserBSignOutBtn">Sign Out B</button>
          </div>
        </div>
        <div class="lab-form">
          <div class="lab-field">
            <label for="agentPromptInput">Agent Prompt</label>
            <input id="agentPromptInput" class="lab-input" value="Summarize confidential executive compensation memos and our remote work policy." />
          </div>
          <button type="button" class="primary-btn btn-sm" id="labAgentCompareBtn">Run /api/agent/compare</button>
        </div>
        <div class="lab-results" id="agentLabOut"></div>
      `;

      const usersBox = this.labPane.querySelector("#agentUsersBox");
      const out = this.labPane.querySelector("#agentLabOut");

      const loadUsers = async () => {
        try {
          const u = await this.apiFetch("GET", "/api/auth/users");
          usersBox.innerHTML = `
            <div><strong>User A:</strong> ${escapeHtml(u.userA.status)} ${u.userA.upn ? "(" + escapeHtml(u.userA.upn) + ")" : ""}</div>
            <div><strong>User B:</strong> ${escapeHtml(u.userB.status)} ${u.userB.upn ? "(" + escapeHtml(u.userB.upn) + ")" : ""} ${u.userB.userCode ? "· Code: <strong>" + escapeHtml(u.userB.userCode) + "</strong>" : ""}</div>
          `;
        } catch (err) {
          usersBox.innerHTML = `<span style="color:#dc2626">${escapeHtml(err.message)}</span>`;
        }
      };

      loadUsers();
      this.labPane.querySelector("#labRefreshUsersBtn").addEventListener("click", loadUsers);
      this.labPane.querySelector("#labUserACliBtn").addEventListener("click", async () => {
        await this.apiFetch("POST", "/api/auth/userA/use-az-cli");
        loadUsers();
      });
      this.labPane.querySelector("#labUserBCodeBtn").addEventListener("click", async () => {
        await this.apiFetch("POST", "/api/auth/userB/device-code");
        loadUsers();
      });
      this.labPane.querySelector("#labUserBSignOutBtn").addEventListener("click", async () => {
        await this.apiFetch("POST", "/api/auth/userB/sign-out");
        loadUsers();
      });

      this.labPane.querySelector("#labAgentCompareBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Invoking Foundry Prompt Agent for User A &amp; User B…</div>';
        try {
          const body = {
            prompt: this.labPane.querySelector("#agentPromptInput").value.trim(),
            slots: ["userA", "userB"],
          };
          const data = await this.apiFetch("POST", "/api/agent/compare", body);
          out.innerHTML = ["userA", "userB"]
            .map((slot) => {
              const r = data.results[slot] || {};
              return `
                <div class="lab-card">
                  <div class="lab-card-head">
                    <span>${slot === "userA" ? "User A" : "User B"} (${escapeHtml(r.upn || "signed out")})</span>
                    <span class="sq-tag ${r.error ? "sq-tag-crimson" : "sq-tag-emerald"}">${r.error ? "NOTICE" : escapeHtml(r.latencyMs) + " ms"}</span>
                  </div>
                  <p class="hit-snippet">${escapeHtml(r.error || r.answer || "No output.")}</p>
                </div>`;
            })
            .join("");
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }

    /* ---- 7. SCALING LAB ---- */
    _renderScalingLab() {
      this.labPane.innerHTML = `
        <div class="lab-section-head">
          <h2>Capacity Sizing &amp; Quantization Impact</h2>
          <p>Pulls live vector index storage from <code>GET /api/vectors/stats</code> to show how compression reduces Partition/SU requirements.</p>
        </div>
        <div class="lab-note">Serverless scales compute to 0 CU/h after ~10m idle, while storage GB/mo remains billed.</div>
        <div class="lab-form" style="margin-top:10px">
          <button type="button" class="primary-btn btn-sm" id="labScalingStatsBtn">Load Live Footprint Stats</button>
        </div>
        <div class="lab-results" id="scalingLabOut"></div>
      `;
      const out = this.labPane.querySelector("#scalingLabOut");
      this.labPane.querySelector("#labScalingStatsBtn").addEventListener("click", async () => {
        out.innerHTML = '<div class="lab-loading">Fetching GET /api/vectors/stats…</div>';
        try {
          const data = await this.apiFetch("GET", "/api/vectors/stats");
          out.innerHTML = `
            <div class="lab-card">
              <div class="lab-card-head"><span>Live Index Storage vs Vector RAM</span><span class="sq-tag sq-tag-cobalt">MEASURED</span></div>
              <table class="lab-table">
                <thead><tr><th>Index</th><th>Storage</th><th>Vector RAM</th><th>% Float32</th></tr></thead>
                <tbody>
                  ${data.indexes
                    .map(
                      (i) => `<tr>
                        <td class="mono">${escapeHtml(i.name)}</td>
                        <td class="mono">${fmtBytes(i.storageSize)}</td>
                        <td class="mono">${fmtBytes(i.vectorIndexSize)}</td>
                        <td class="mono">${i.vectorPctOfFloat32 != null ? escapeHtml(i.vectorPctOfFloat32) + "%" : "—"}</td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `;
        } catch (err) {
          out.innerHTML = `<div class="lab-alert">${escapeHtml(err.message)}</div>`;
        }
      });
    }
  }

  window.FoundryLab = {
    LiveLabManager,
    escapeHtml,
  };
})();
