/* Choreographed 60fps requestAnimationFrame Visual Stories for Acts 1–5.
 * Includes Play/Pause and Step 1–4 controls so the presenter can pause on any phase on stage.
 */
(function () {
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (t, t0, t1) => ease(clamp((t - t0) / (t1 - t0)));
  const lerp = (a, b, p) => a + (b - a) * p;

  const animState = {};

  function stopAnim(actId) {
    if (animState[actId] && animState[actId].raf) {
      cancelAnimationFrame(animState[actId].raf);
      animState[actId].raf = null;
    }
  }

  const PHASE_STOPS = {
    act1: [0.20, 0.42, 0.70, 0.92],
    act2: [0.34, 0.50, 0.90],
    act3: [0.46, 0.88],
  };

  function updateTransportUI(actId) {
    const st = animState[actId];
    if (!st) return;
    const bStep = document.getElementById(`${actId}-btn-step`);
    const bPause = document.getElementById(`${actId}-btn-pause`);
    const bRepeat = document.getElementById(`${actId}-btn-repeat`);
    if (bStep) bStep.classList.toggle('active', st.playing && st.stopAt != null);
    if (bPause) bPause.classList.toggle('active', !st.playing && st.progress > 0);
    if (bRepeat) {
      bRepeat.classList.toggle('active', st.repeat);
      bRepeat.textContent = st.repeat ? '↻ Repeat: On' : '↻ Repeat: Off';
    }
  }

  function transportHtml(actId) {
    return `
      <div class="segmented" style="margin-left:4px;">
        <button id="${actId}-btn-step" onclick="storyStep('${actId}')">Step →</button>
        <button id="${actId}-btn-stop" onclick="storyStop('${actId}')">Reset</button>
      </div>
    `;
  }

  function startLoop(actId, durationMs, renderFn, autoPlay = false) {
    stopAnim(actId);
    const st = (animState[actId] = {
      playing: autoPlay,
      repeat: autoPlay,
      stopAt: null,
      progress: 0,
      lastTs: null,
      durationMs,
      renderFn,
      raf: null,
    });
    updateTransportUI(actId);

    function tick(ts) {
      if (st.lastTs == null) st.lastTs = ts;
      const dt = ts - st.lastTs;
      st.lastTs = ts;
      if (st.playing) {
        const next = st.progress + dt / st.durationMs;
        if (st.stopAt != null && next >= st.stopAt) {
          st.progress = st.stopAt;
          st.playing = false;
          st.stopAt = null;
          updateTransportUI(actId);
        } else if (next >= 1) {
          if (st.repeat) {
            st.progress = next % 1;
          } else {
            st.progress = 0.99;
            st.playing = false;
            updateTransportUI(actId);
          }
        } else {
          st.progress = next;
        }
      }
      st.renderFn(st.progress);
      st.raf = requestAnimationFrame(tick);
    }
    st.raf = requestAnimationFrame(tick);
  }

  window.storyStep = function (actId) {
    const st = animState[actId];
    if (!st) return;
    if (st.repeat) {
      st.stopAt = null;
      st.playing = true;
      st.lastTs = null;
      updateTransportUI(actId);
      return;
    }
    const stops = PHASE_STOPS[actId] || [0.99];
    if (st.progress >= stops[stops.length - 1] - 0.01) {
      st.progress = 0;
    }
    const nextStop = stops.find((p) => p > st.progress + 0.02) ?? 0.99;
    st.stopAt = nextStop;
    st.playing = true;
    st.lastTs = null;
    updateTransportUI(actId);
  };

  window.storyPause = function (actId) {
    const st = animState[actId];
    if (!st) return;
    st.playing = false;
    updateTransportUI(actId);
  };

  window.storyStop = function (actId) {
    const st = animState[actId];
    if (!st) return;
    st.playing = false;
    st.progress = 0;
    st.renderFn(0);
    updateTransportUI(actId);
  };

  window.storyToggleRepeat = function (actId) {
    const st = animState[actId];
    if (!st) return;
    st.repeat = !st.repeat;
    if (st.repeat) { st.stopAt = null; st.playing = true; st.lastTs = null; }
    updateTransportUI(actId);
  };

  window.storyJumpPhase = function (actId, p) {
    const st = animState[actId];
    if (!st) return;
    st.playing = false;
    st.progress = p;
    st.renderFn(p);
    updateTransportUI(actId);
  };

  // =========================================================================
  // ACT 1: Choreographed 4-Phase Skills Pipeline Animation
  // =========================================================================
  function mountAct1() {
    const host = document.getElementById('act1-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell">
        <div style="display:grid; grid-template-columns:minmax(260px, 1fr) auto; gap:20px; align-items:start;">
          <div>
            <div class="slide-kicker">1 · Skills Pipeline</div>
            <h2 class="slide-title">How a Document Is Indexed</h2>
            <p class="slide-sub">How a file moves from Blob Storage through chunking (<code>SplitSkill</code>), embeddings (<code>text-embedding-3-large</code>), and into individual index rows (<code>indexProjections</code>).</p>
          </div>
          <div class="row" style="margin-left:auto; justify-content:flex-end;">
            ${transportHtml('act1')}
          </div>
        </div>

        <div class="diagram-stage">
          <svg id="a1-svg" viewBox="0 0 1280 452" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="20" width="220" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="130" y="46" text-anchor="middle" fill="#475569" font-size="11.5" font-weight="800">1. BLOB STORAGE</text>
            <text x="130" y="64" text-anchor="middle" fill="#15803d" font-size="11">Keyless Managed Identity</text>

            <rect x="278" y="20" width="286" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="421" y="46" text-anchor="middle" fill="#6d28d9" font-size="11.5" font-weight="800">2. SPLIT SKILL (CHUNKING)</text>
            <text x="421" y="64" text-anchor="middle" fill="#475569" font-size="11">900 chars · 150-char overlap</text>

            <rect x="602" y="20" width="290" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="747" y="46" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="800">3. EMBEDDING SKILL</text>
            <text x="747" y="64" text-anchor="middle" fill="#475569" font-size="11">text-embedding-3-large (3,072d)</text>

            <rect x="930" y="20" width="330" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="1095" y="46" text-anchor="middle" fill="#b45309" font-size="11.5" font-weight="800">4. INDEX PROJECTIONS</text>
            <text x="1095" y="64" text-anchor="middle" fill="#475569" font-size="11">contoso-policies-skills</text>

            <path d="M 244 210 L 272 210" stroke="#94a3b8" stroke-width="2"/><polygon points="274,210 266,205 266,215" fill="#64748b"/>
            <path d="M 568 210 L 596 210" stroke="#94a3b8" stroke-width="2"/><polygon points="598,210 590,205 590,215" fill="#64748b"/>
            <path d="M 896 210 L 924 210" stroke="#94a3b8" stroke-width="2"/><polygon points="926,210 918,205 918,215" fill="#64748b"/>

            <g transform="translate(52,118)">
              <rect x="10" y="10" width="146" height="172" rx="8" fill="#f1f5f9" stroke="#cbd5e1"/>
              <rect x="5" y="5" width="146" height="172" rx="8" fill="#f1f5f9" stroke="#94a3b8"/>
              <rect x="0" y="0" width="146" height="172" rx="8" fill="#e2e8f0" stroke="#94a3b8"/>
              <text x="73" y="88" text-anchor="middle" fill="#64748b" font-size="11">11 more policies</text>
              <text x="73" y="106" text-anchor="middle" fill="#64748b" font-size="10.5">in contoso-policies</text>
            </g>

            <rect x="948" y="88" width="294" height="24" rx="5" fill="#cbd5e1"/>
            <text x="960" y="104" fill="#1e293b" font-family="monospace" font-size="10.5" font-weight="700">chunk_id  | parent | vector[3072]</text>

            <g id="a1-doc">
              <rect x="0" y="0" width="200" height="196" rx="10" fill="#f1f5f9" stroke="#2563eb" stroke-width="2"/>
              <text x="14" y="24" fill="#2563eb" font-size="11.5" font-weight="800">01_travel_policy.txt</text>
              <rect x="14" y="38" width="172" height="42" rx="5" fill="#e2e8f0"/>
              <text x="22" y="56" fill="#1e293b" font-size="10.5">Flights &gt;9h eligible for</text>
              <text x="22" y="71" fill="#1e293b" font-size="10.5">Business Class (Sr. Dir+)</text>
              <rect x="14" y="88" width="172" height="42" rx="5" fill="#e2e8f0"/>
              <text x="22" y="106" fill="#1e293b" font-size="10.5">Tier 1 Cities (Sydney,</text>
              <text x="22" y="121" fill="#1e293b" font-size="10.5">London): USD $340/night</text>
              <rect x="14" y="138" width="172" height="42" rx="5" fill="#e2e8f0"/>
              <text x="22" y="156" fill="#1e293b" font-size="10.5">Itemized receipts required</text>
              <text x="22" y="171" fill="#1e293b" font-size="10.5">for expenses over USD $25</text>
            </g>

            <g id="a1-blades" opacity="0">
              <line id="a1-blade1" x1="310" y1="196" x2="310" y2="196" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>
              <line id="a1-blade2" x1="310" y1="246" x2="310" y2="246" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>
              <text x="540" y="190" text-anchor="end" fill="#b45309" font-size="12" font-weight="800">✂ snip</text>
            </g>

            <g id="a1-c0" opacity="0">
              <rect width="236" height="62" rx="8" fill="#f1f5f9" stroke="#2563eb" stroke-width="1.6"/>
              <text x="12" y="20" fill="#2563eb" font-size="11" font-weight="800">Chunk 0 · 0–900</text>
              <text id="a1-c0-txt" x="12" y="40" fill="#1e293b" font-size="11">"Flights &gt;9h Business Class..."</text>
              <text id="a1-c0-vec" x="12" y="40" fill="#15803d" font-family="monospace" font-size="11.5" opacity="0">[ 0.041, -0.128,  0.089, … ]</text>
              <rect id="a1-c0-ov" x="0" y="53" width="236" height="9" rx="3" fill="rgba(180,83,9,0.32)" opacity="0"/>
            </g>

            <g id="a1-c1" opacity="0">
              <rect width="236" height="62" rx="8" fill="#f1f5f9" stroke="#6d28d9" stroke-width="1.6"/>
              <rect id="a1-c1-ov" x="0" y="0" width="236" height="9" rx="3" fill="rgba(180,83,9,0.32)" opacity="0"/>
              <text x="12" y="25" fill="#6d28d9" font-size="11" font-weight="800">Chunk 1 · 750–1650 (150 overlap)</text>
              <text id="a1-c1-txt" x="12" y="45" fill="#1e293b" font-size="11">"Sydney hotel cap USD $340..."</text>
              <text id="a1-c1-vec" x="12" y="45" fill="#15803d" font-family="monospace" font-size="11.5" opacity="0">[-0.019,  0.204,  0.033, … ]</text>
            </g>

            <g id="a1-c2" opacity="0">
              <rect width="236" height="62" rx="8" fill="#f1f5f9" stroke="#15803d" stroke-width="1.6"/>
              <text x="12" y="20" fill="#15803d" font-size="11" font-weight="800">Chunk 2 · 1500–2400</text>
              <text id="a1-c2-txt" x="12" y="40" fill="#1e293b" font-size="11">"Itemized receipts over $25..."</text>
              <text id="a1-c2-vec" x="12" y="40" fill="#15803d" font-family="monospace" font-size="11.5" opacity="0">[ 0.072,  0.011, -0.155, … ]</text>
            </g>

            <rect id="a1-scan" x="620" y="96" width="6" height="248" rx="3" fill="#15803d" opacity="0"/>

            <g id="a1-rows" opacity="0.15">
              <rect x="948" y="122" width="294" height="54" rx="7" fill="#f1f5f9" stroke="#2563eb"/>
              <text x="960" y="142" fill="#2563eb" font-family="monospace" font-size="10.5">c0 | doc_01 | [0.041, -0.128, …]</text>
              <text x="960" y="162" fill="#475569" font-size="10.5">01_travel_policy.txt · 3,072 dims</text>

              <rect x="948" y="186" width="294" height="54" rx="7" fill="#f1f5f9" stroke="#6d28d9"/>
              <text x="960" y="206" fill="#6d28d9" font-family="monospace" font-size="10.5">c1 | doc_01 | [-0.019, 0.204, …]</text>
              <text x="960" y="226" fill="#475569" font-size="10.5">01_travel_policy.txt · 3,072 dims</text>

              <rect x="948" y="250" width="294" height="54" rx="7" fill="#f1f5f9" stroke="#15803d"/>
              <text x="960" y="270" fill="#15803d" font-family="monospace" font-size="10.5">c2 | doc_01 | [0.072, 0.011, …]</text>
              <text x="960" y="290" fill="#475569" font-size="10.5">01_travel_policy.txt · 3,072 dims</text>

              <rect x="948" y="320" width="294" height="44" rx="7" fill="rgba(220,38,38,0.10)" stroke="#dc2626" stroke-dasharray="4 3"/>
              <text x="1095" y="346" text-anchor="middle" fill="#dc2626" font-size="11" font-weight="700">Parent Doc Skipped (skipIndexingParentDocuments)</text>
            </g>

            <rect x="20" y="406" width="1240" height="32" rx="8" fill="#f1f5f9" stroke="#cbd5e1"/>
            <text id="a1-caption" x="640" y="426" text-anchor="middle" fill="#1e293b" font-size="11.5" font-weight="600"></text>
          </svg>
        </div>

        <div class="slide-points">
          <div class="point-box"><strong>1. Many Ingestion Sources (Not Just Blob)</strong><span>Indexers pull from Blob, ADLS Gen2, SQL, Cosmos DB, SharePoint, or <strong>OneLake</strong> (including S3/GCS shortcuts; no delete tracking on S3/GCS &amp; shortcuts excluded from OneLake ACLs), plus the <strong>Push API</strong> for custom apps.</span></div>
          <div class="point-box"><strong>2. Snipped + Vectorized</strong><span><code>SplitSkill</code> creates overlapping windows; <code>AzureOpenAIEmbeddingSkill</code> turns every window into 3,072 floats via keyless Managed Identity.</span></div>
          <div class="point-box"><strong>3. Projected 1-to-Many</strong><span>Each chunk becomes its own Search row with <code>parent_id</code> lineage; parent doc is skipped.</span></div>
        </div>
      </div>
    `;

    const doc = document.getElementById('a1-doc');
    const blades = document.getElementById('a1-blades');
    const b1 = document.getElementById('a1-blade1');
    const b2 = document.getElementById('a1-blade2');
    const c0 = document.getElementById('a1-c0');
    const c1 = document.getElementById('a1-c1');
    const c2 = document.getElementById('a1-c2');
    const c0Ov = document.getElementById('a1-c0-ov');
    const c1Ov = document.getElementById('a1-c1-ov');
    const txts = [0, 1, 2].map((i) => document.getElementById(`a1-c${i}-txt`));
    const vecs = [0, 1, 2].map((i) => document.getElementById(`a1-c${i}-vec`));
    const scan = document.getElementById('a1-scan');
    const rows = document.getElementById('a1-rows');
    const cap = document.getElementById('a1-caption');

    startLoop('act1', 10500, (t) => {
      const pMove1 = seg(t, 0.02, 0.20);
      const pCut = seg(t, 0.20, 0.30);
      const pSplit = seg(t, 0.30, 0.42);
      const pMove2 = seg(t, 0.44, 0.56);
      const pEmbed = seg(t, 0.56, 0.70);
      const pMove3 = seg(t, 0.72, 0.85);
      const pRows = seg(t, 0.80, 0.88);

      if (t < 0.31) {
        doc.setAttribute('opacity', '1');
        doc.setAttribute('transform', `translate(${lerp(30, 316, pMove1).toFixed(1)}, 112)`);
      } else {
        doc.setAttribute('opacity', '0');
      }

      if (t >= 0.20 && t <= 0.33) {
        blades.setAttribute('opacity', t > 0.30 ? ((0.33 - t) / 0.03).toFixed(2) : '1');
        const bx = lerp(310, 534, pCut).toFixed(1);
        b1.setAttribute('x2', bx);
        b2.setAttribute('x2', bx);
      } else {
        blades.setAttribute('opacity', '0');
      }

      if (t >= 0.30 && t < 0.86) {
        const cardOpacity = t > 0.81 ? ((0.86 - t) / 0.05).toFixed(2) : '1';
        const baseX = t < 0.72 ? lerp(303, 628, pMove2) : lerp(628, 955, pMove3);
        c0.setAttribute('opacity', cardOpacity);
        c1.setAttribute('opacity', cardOpacity);
        c2.setAttribute('opacity', cardOpacity);
        c0.setAttribute('transform', `translate(${baseX.toFixed(1)}, ${lerp(142, 102, pSplit).toFixed(1)})`);
        c1.setAttribute('transform', `translate(${baseX.toFixed(1)}, 186)`);
        c2.setAttribute('transform', `translate(${baseX.toFixed(1)}, ${lerp(230, 270, pSplit).toFixed(1)})`);

        const ovOp = t < 0.56 ? pSplit.toFixed(2) : '0';
        c0Ov.setAttribute('opacity', ovOp);
        c1Ov.setAttribute('opacity', ovOp);

        const vOp = pEmbed >= 0.5 ? ((pEmbed - 0.5) * 2).toFixed(2) : '0';
        const tOp = pEmbed < 0.5 ? ((0.5 - pEmbed) * 2).toFixed(2) : '0';
        for (let i = 0; i < 3; i++) {
          txts[i].setAttribute('opacity', tOp);
          vecs[i].setAttribute('opacity', vOp);
        }
      } else {
        c0.setAttribute('opacity', '0');
        c1.setAttribute('opacity', '0');
        c2.setAttribute('opacity', '0');
      }

      if (t >= 0.56 && t <= 0.70) {
        scan.setAttribute('opacity', '0.9');
        scan.setAttribute('x', lerp(624, 864, pEmbed).toFixed(1));
      } else {
        scan.setAttribute('opacity', '0');
      }

      rows.setAttribute('opacity', t >= 0.80 ? pRows.toFixed(2) : '0.35');

      if (t < 0.20) cap.textContent = 'Phase 1 / 4 · Pulling 01_travel_policy.txt from Blob Storage via keyless Managed Identity';
      else if (t < 0.44) cap.textContent = 'Phase 2 / 4 · SplitSkill snips document into 900-char chunks with a shared 150-char overlap band';
      else if (t < 0.72) cap.textContent = 'Phase 3 / 4 · text-embedding-3-large converts every English chunk into 3,072 float32 numbers';
      else cap.textContent = 'Phase 4 / 4 · Index Projections write 3 searchable vector rows and skip the parent document';
    });
  }

  // =========================================================================
  // ACT 2: 4-Tab Search Types Visual Story (kNN | HNSW | Quantization | Hybrid)
  // =========================================================================
  let act2SubTab = 'quant';

  window.setAct2QuantChoice = function (choice) {
    const isBin = choice === 'binary';
    const bScal = document.getElementById('a2-q-scalar');
    const bBin = document.getElementById('a2-q-binary');
    if (bScal) bScal.setAttribute('fill', isBin ? '#f1f5f9' : 'rgba(37,99,235,0.28)');
    if (bBin) bBin.setAttribute('fill', isBin ? 'rgba(21,128,61,0.28)' : '#f1f5f9');
    const qOver = document.getElementById('a2-q-over');
    const s2Title = document.getElementById('a2-s2-title');
    const s2Sub = document.getElementById('a2-s2-sub');
    const s3Sub = document.getElementById('a2-s3-sub');
    const s4Sub = document.getElementById('a2-s4-sub');
    if (qOver) qOver.textContent = isBin ? 'oversampling = 10×' : 'oversampling = 4×';
    if (s2Title) s2Title.textContent = isBin ? '1. BINARY 1-BIT IN RAM (549 KB)' : '1. SCALAR INT8 IN RAM (5.41 MB)';
    if (s2Sub) s2Sub.textContent = isBin ? 'Grabs wide shortlist: 5 × 10 = 50 docs' : 'Grabs shortlist: 5 × 4 = 20 docs';
    if (s3Sub) s3Sub.textContent = isBin ? 'Reads disk float32 for ONLY those 50' : 'Reads disk float32 for ONLY those 20';
    if (s4Sub) s4Sub.textContent = isBin ? '100% Recall@5 · 96.4% Less RAM' : '100% Recall@5 · 64.4% Less RAM';
  };

  window.setAct2SearchTab = function (tab) {
    act2SubTab = tab;
    for (const k of ['knn', 'hnsw', 'quant', 'hybrid']) {
      const btn = document.getElementById(`a2-tab-${k}`);
      const pane = document.getElementById(`a2-pane-${k}`);
      if (btn) btn.classList.toggle('active', k === tab);
      if (pane) pane.classList.toggle('view-hidden', k !== tab);
    }
  };

  function mountAct2() {
    const host = document.getElementById('act2-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell">
        <div style="display:grid; grid-template-columns:minmax(260px, 1fr) auto; gap:20px; align-items:start;">
          <div>
            <div class="slide-kicker">2 · Vector Search &amp; Quantization</div>
            <h2 class="slide-title">How Vector Search, Quantization &amp; Hybrid Retrieval Work</h2>
            <p class="slide-sub">Switch tabs below to walk through <strong>Exhaustive kNN</strong>, <strong>HNSW Graph</strong>, <strong>Quantization + Disk Rescoring</strong>, and <strong>Hybrid (BM25 + Vector + RRF + Semantic)</strong>.</p>
          </div>
          <div class="row" style="margin-left:auto; justify-content:flex-end;">
            <div class="segmented">
              <button id="a2-tab-knn" class="active" onclick="setAct2SearchTab('knn')">1. Exhaustive kNN</button>
              <button id="a2-tab-hnsw" onclick="setAct2SearchTab('hnsw')">2. HNSW Graph</button>
              <button id="a2-tab-quant" onclick="setAct2SearchTab('quant')">3. Quantization + Rescoring</button>
              <button id="a2-tab-hybrid" onclick="setAct2SearchTab('hybrid')">4. Hybrid + RRF</button>
            </div>
            ${transportHtml('act2')}
          </div>
        </div>

        <div class="diagram-stage">
          <!-- SUB-TAB 1: EXHAUSTIVE kNN -->
          <svg id="a2-pane-knn" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="18" width="1240" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="44" y="48" fill="#2563eb" font-size="13" font-weight="800">EXHAUSTIVE kNN — BRUTE-FORCE EXACT COSINE SCAN (100% RECALL · 0 B HNSW RAM)</text>
            <text x="44" y="70" fill="#475569" font-size="12">Compares your query vector against EVERY single document vector on disk (O(N)). Ideal for &lt;10K docs or ground-truth recall benchmarks.</text>

            <!-- Query vector on left -->
            <rect x="44" y="156" width="210" height="104" rx="10" fill="#f1f5f9" stroke="#2563eb" stroke-width="2"/>
            <text x="149" y="188" text-anchor="middle" fill="#2563eb" font-size="12.5" font-weight="800">QUERY VECTOR</text>
            <text x="149" y="212" text-anchor="middle" fill="#1e293b" font-size="11.5">"Sydney hotel cap?"</text>
            <text x="149" y="236" text-anchor="middle" fill="#475569" font-family="monospace" font-size="11">[0.03, -0.14, …]</text>

            <!-- Vector field grid of 24 vectors scanned by sweeping radar -->
            <g id="a2-knn-grid">
              <rect x="320" y="96" width="620" height="248" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
              <rect id="a2-knn-sweep" x="326" y="102" width="18" height="236" rx="4" fill="rgba(37,99,235,0.28)"/>
              <circle cx="380" cy="145" r="8" fill="#94a3b8"/><circle cx="460" cy="145" r="8" fill="#94a3b8"/><circle cx="540" cy="145" r="10" fill="#15803d"/><circle cx="620" cy="145" r="8" fill="#94a3b8"/><circle cx="700" cy="145" r="8" fill="#94a3b8"/><circle cx="780" cy="145" r="8" fill="#94a3b8"/><circle cx="860" cy="145" r="8" fill="#94a3b8"/>
              <circle cx="380" cy="215" r="8" fill="#94a3b8"/><circle cx="460" cy="215" r="8" fill="#94a3b8"/><circle cx="540" cy="215" r="8" fill="#94a3b8"/><circle cx="620" cy="215" r="8" fill="#94a3b8"/><circle cx="700" cy="215" r="10" fill="#15803d"/><circle cx="780" cy="215" r="8" fill="#94a3b8"/><circle cx="860" cy="215" r="8" fill="#94a3b8"/>
              <circle cx="380" cy="285" r="8" fill="#94a3b8"/><circle cx="460" cy="285" r="10" fill="#15803d"/><circle cx="540" cy="285" r="8" fill="#94a3b8"/><circle cx="620" cy="285" r="8" fill="#94a3b8"/><circle cx="700" cy="285" r="8" fill="#94a3b8"/><circle cx="780" cy="285" r="8" fill="#94a3b8"/><circle cx="860" cy="285" r="8" fill="#94a3b8"/>
              <text x="630" y="330" text-anchor="middle" fill="#475569" font-size="11.5">Scans 100% of vectors (1,232 / 1,232) → zero approximation error</text>
            </g>

            <!-- Exact Result Box -->
            <rect x="984" y="132" width="248" height="162" rx="12" fill="rgba(21,128,61,0.10)" stroke="#15803d" stroke-width="1.8"/>
            <text x="1108" y="164" text-anchor="middle" fill="#15803d" font-size="13" font-weight="800">EXACT GROUND TRUTH</text>
            <text x="1108" y="196" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="700">Recall@K = 100.0%</text>
            <text x="1108" y="224" text-anchor="middle" fill="#475569" font-size="11.5">HNSW RAM = 0 Bytes</text>
            <text x="1108" y="252" text-anchor="middle" fill="#b45309" font-size="11.5">Trade-off: O(N) latency at scale</text>
          </svg>

          <!-- SUB-TAB 2: HNSW GRAPH -->
          <svg id="a2-pane-hnsw" class="view-hidden" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="18" width="1240" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="44" y="48" fill="#6d28d9" font-size="13" font-weight="800">HNSW — HIERARCHICAL NAVIGABLE SMALL WORLD GRAPH (O(log N) EXPRESSWAY)</text>
            <text x="44" y="70" fill="#475569" font-size="12">Skips 99% of vectors by jumping across sparse upper highways (Layer 2 → Layer 1) before zeroing in on dense Layer 0.</text>

            <!-- 3 Isometric Layers -->
            <polygon points="100,108 820,108 870,146 60,146" fill="rgba(109,40,217,0.12)" stroke="#6d28d9"/>
            <text x="80" y="132" fill="#6d28d9" font-size="11" font-weight="800">LAYER 2 (EXPRESS)</text>
            <circle cx="240" cy="127" r="7" fill="#2563eb"/><circle cx="620" cy="127" r="7" fill="#6d28d9"/>
            <line x1="247" y1="127" x2="613" y2="127" stroke="#6d28d9" stroke-width="2.5"/>

            <polygon points="100,190 820,190 870,228 60,228" fill="rgba(37,99,235,0.10)" stroke="#2563eb"/>
            <text x="80" y="214" fill="#2563eb" font-size="11" font-weight="800">LAYER 1 (REGIONAL)</text>
            <circle cx="240" cy="209" r="6" fill="#64748b"/><circle cx="450" cy="209" r="7" fill="#2563eb"/><circle cx="620" cy="209" r="7" fill="#2563eb"/><circle cx="760" cy="209" r="6" fill="#64748b"/>
            <line x1="620" y1="134" x2="620" y2="202" stroke="#2563eb" stroke-width="2"/><line x1="613" y1="209" x2="457" y2="209" stroke="#2563eb" stroke-width="2.5"/>

            <polygon points="100,274 820,274 870,318 60,318" fill="rgba(21,128,61,0.10)" stroke="#15803d"/>
            <text x="80" y="300" fill="#15803d" font-size="11" font-weight="800">LAYER 0 (ALL VECTORS)</text>
            <circle cx="200" cy="296" r="5" fill="#64748b"/><circle cx="310" cy="296" r="5" fill="#64748b"/><circle cx="450" cy="296" r="7" fill="#15803d"/><circle cx="545" cy="296" r="9" fill="#15803d"/><circle cx="660" cy="296" r="5" fill="#64748b"/><circle cx="770" cy="296" r="5" fill="#64748b"/>
            <line x1="450" y1="216" x2="450" y2="289" stroke="#15803d" stroke-width="2"/><line x1="457" y1="296" x2="536" y2="296" stroke="#15803d" stroke-width="2.5"/>
            <text x="545" y="340" text-anchor="middle" fill="#15803d" font-size="12" font-weight="800">★ Nearest Match Found in 4 Hops!</text>

            <!-- Traveling HNSW Walker Dot -->
            <circle id="a2-hnsw-dot" cx="240" cy="127" r="8" fill="#0f172a"/>

            <!-- Right: Hyperparameter Knobs Card -->
            <rect x="910" y="100" width="322" height="252" rx="12" fill="#f1f5f9" stroke="#cbd5e1"/>
            <text x="932" y="130" fill="#0f172a" font-size="13" font-weight="800">THE 3 HNSW HYPERPARAMETERS</text>
            <text x="932" y="164" fill="#2563eb" font-size="12.5" font-weight="800">m = 4 (4–10)</text>
            <text x="932" y="184" fill="#475569" font-size="11.5">Bi-directional links per node. Higher = better</text>
            <text x="932" y="200" fill="#475569" font-size="11.5">recall, more RAM &amp; slower index build.</text>
            <text x="932" y="236" fill="#6d28d9" font-size="12.5" font-weight="800">efConstruction = 400 (100–1000)</text>
            <text x="932" y="256" fill="#475569" font-size="11.5">Candidate pool size at index BUILD time.</text>
            <text x="932" y="292" fill="#15803d" font-size="12.5" font-weight="800">efSearch = 500 (100–1000)</text>
            <text x="932" y="312" fill="#475569" font-size="11.5">Candidate pool size at QUERY time.</text>
            <text x="932" y="328" fill="#475569" font-size="11.5">Higher = better recall, slightly more latency.</text>
          </svg>

          <!-- SUB-TAB 3: QUANTIZATION + OVERSAMPLING & DISK RESCORING -->
          <svg id="a2-pane-quant" class="view-hidden" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <rect x="18" y="14" width="1244" height="190" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="38" y="40" fill="#0f172a" font-size="12" font-weight="800">STEP 1 · LIVE VECTOR RAM COMPRESSION (1,232 CHUNKS × 3,072 DIMS)</text>
            <text x="38" y="74" fill="#6d28d9" font-size="12" font-weight="700">float32 (15.22 MB · 100%)</text>
            <rect x="260" y="56" width="975" height="28" rx="6" fill="#e2e8f0" stroke="#6d28d9"/>
            <text x="276" y="74" fill="#1e293b" font-family="monospace" font-size="11.5"> 0.4182 | -0.0914 |  0.7721 | -0.3308 |  0.1459 |  0.6023 | -0.5142 |  0.2891 | … (3,072 floats)</text>
            <text x="38" y="124" fill="#2563eb" font-size="12" font-weight="700">Scalar int8 (5.41 MB · 35.6%)</text>
            <rect x="260" y="106" width="975" height="28" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
            <rect id="a2-bar-scalar" x="260" y="106" width="975" height="28" rx="6" fill="rgba(37,99,235,0.22)" stroke="#2563eb"/>
            <text x="274" y="124" fill="#2563eb" font-family="monospace" font-size="11.5" font-weight="700">+53 | -12 | +98 | -42 | +19 | +77 | -65 | +37 …</text>
            <text x="38" y="174" fill="#15803d" font-size="12" font-weight="700">Binary 1-bit (549 KB · 3.6%)</text>
            <rect x="260" y="156" width="975" height="28" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
            <rect id="a2-bar-binary" x="260" y="156" width="975" height="28" rx="6" fill="rgba(21,128,61,0.25)" stroke="#15803d"/>
            <text x="274" y="174" fill="#15803d" font-family="monospace" font-size="12" font-weight="800">10101101…</text>
            <text id="a2-bin-lbl" x="392" y="174" fill="#15803d" font-size="12" font-weight="800" opacity="0">~28× / 96.4% smaller in RAM!</text>

            <rect x="18" y="220" width="1244" height="176" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="38" y="246" fill="#0f172a" font-size="12" font-weight="800">STEP 2 · YOU PICK ONE COMPRESSION FOR YOUR INDEX — THEN OVERSAMPLE &amp; RESCORE ON DISK:</text>
            <g style="cursor:pointer;" onclick="setAct2QuantChoice('scalar')">
              <rect id="a2-q-scalar" x="850" y="228" width="185" height="26" rx="6" fill="#f1f5f9" stroke="#2563eb"/>
              <text x="942" y="245" text-anchor="middle" fill="#2563eb" font-size="11" font-weight="800">Scalar int8 (4× oversample)</text>
            </g>
            <g style="cursor:pointer;" onclick="setAct2QuantChoice('binary')">
              <rect id="a2-q-binary" x="1045" y="228" width="192" height="26" rx="6" fill="rgba(21,128,61,0.28)" stroke="#15803d"/>
              <text x="1141" y="245" text-anchor="middle" fill="#15803d" font-size="11" font-weight="800">Binary 1-bit (10× oversample)</text>
            </g>
            <rect x="38" y="266" width="210" height="108" rx="10" fill="#f1f5f9" stroke="#2563eb"/>
            <text x="143" y="296" text-anchor="middle" fill="#2563eb" font-size="12" font-weight="800">QUERY (k=5)</text>
            <text x="143" y="320" text-anchor="middle" fill="#1e293b" font-size="11.5">"Sydney hotel cap?"</text>
            <text id="a2-q-over" x="143" y="346" text-anchor="middle" fill="#b45309" font-size="11.5" font-weight="700">oversampling = 10×</text>

            <rect id="a2-s2" x="302" y="266" width="286" height="108" rx="10" fill="#f1f5f9" stroke="#15803d" opacity="0.25"/>
            <text id="a2-s2-title" x="445" y="292" text-anchor="middle" fill="#15803d" font-size="12" font-weight="800">1. BINARY 1-BIT IN RAM (549 KB)</text>
            <text id="a2-s2-sub" x="445" y="316" text-anchor="middle" fill="#475569" font-size="11">Grabs wide shortlist: 5 × 10 = 50 docs</text>
            <text x="445" y="348" text-anchor="middle" fill="#1e293b" font-family="monospace" font-size="12">[ #4, #1*, #9, #2*, #7 … ]</text>

            <rect id="a2-s3" x="642" y="266" width="276" height="108" rx="10" fill="#f1f5f9" stroke="#b45309" opacity="0.25"/>
            <text x="780" y="292" text-anchor="middle" fill="#b45309" font-size="12" font-weight="800">2. HD RESCORE (FLOAT32 DISK)</text>
            <text id="a2-s3-sub" x="780" y="316" text-anchor="middle" fill="#1e293b" font-size="11.5">Reads disk float32 for ONLY those 50</text>
            <text x="780" y="344" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="700">Exact cosine re-ranks the shortlist!</text>

            <rect id="a2-s4" x="972" y="266" width="266" height="108" rx="10" fill="rgba(21,128,61,0.10)" stroke="#15803d" stroke-width="1.8" opacity="0.25"/>
            <text x="1105" y="292" text-anchor="middle" fill="#15803d" font-size="12" font-weight="800">3. EXACT TOP-5 RETURNED</text>
            <text x="1105" y="320" text-anchor="middle" fill="#0f172a" font-size="12" font-weight="700">[ #1, #2, #3, #4, #5 ]</text>
            <text id="a2-s4-sub" x="1105" y="348" text-anchor="middle" fill="#15803d" font-size="12" font-weight="800">100% Recall@5 · 96.4% Less RAM</text>
            <circle id="a2-dot" cx="250" cy="320" r="7" fill="#0f172a" opacity="0"/>
          </svg>

          <!-- SUB-TAB 4: HYBRID (BM25 + VECTOR + RRF + SEMANTIC) -->
          <svg id="a2-pane-hybrid" class="view-hidden" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="18" width="1240" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="44" y="48" fill="#b45309" font-size="13" font-weight="800">HYBRID SEARCH — KEYWORD (BM25) + VECTOR (HNSW) → RECIPROCAL RANK FUSION (RRF) → SEMANTIC RANKER</text>
            <text x="44" y="70" fill="#475569" font-size="12">Vectors understand meaning ("catastrophic outage"); BM25 nails exact IDs ("SEV-0", "FIN-TE-2026"). Hybrid combines both!</text>

            <rect x="44" y="156" width="196" height="108" rx="10" fill="#f1f5f9" stroke="#0f172a"/>
            <text x="142" y="188" text-anchor="middle" fill="#0f172a" font-size="12" font-weight="800">USER QUERY</text>
            <text x="142" y="214" text-anchor="middle" fill="#b45309" font-size="11.5" font-weight="700">"SEV-0 outage SLA</text>
            <text x="142" y="234" text-anchor="middle" fill="#2563eb" font-size="11.5" font-weight="700">&amp; postmortem?"</text>

            <!-- Top Lane: BM25 -->
            <path d="M 240 190 L 312 146" stroke="#b45309" stroke-width="2.5" class="flow-line"/>
            <rect x="318" y="88" width="296" height="114" rx="10" fill="#f1f5f9" stroke="#b45309"/>
            <text x="334" y="112" fill="#b45309" font-size="12" font-weight="800">BM25 — BEST MATCHING 25 (INVERTED INDEX)</text>
            <text x="334" y="133" fill="#1e293b" font-size="11">• Term Freq (saturated) + Rarity (IDF) + Doc Length</text>
            <text x="334" y="152" fill="#475569" font-size="11">• Exact token match: "SEV-0", "FIN-TE-2026"</text>
            <text x="334" y="176" fill="#b45309" font-family="monospace" font-size="11">Ranks: [Doc7 (#1), Doc4 (#2), …]</text>

            <!-- Bottom Lane: Vector -->
            <path d="M 240 230 L 312 276" stroke="#2563eb" stroke-width="2.5" class="flow-line"/>
            <rect x="318" y="226" width="296" height="106" rx="10" fill="#f1f5f9" stroke="#2563eb"/>
            <text x="334" y="250" fill="#2563eb" font-size="12" font-weight="800">VECTOR HNSW (SEMANTIC SIMILARITY)</text>
            <text x="334" y="272" fill="#1e293b" font-size="11">• Cosine distance on 3,072-dim embeddings</text>
            <text x="334" y="291" fill="#475569" font-size="11">• Meaning match: "catastrophic outage" ≈ SEV-0</text>
            <text x="334" y="315" fill="#2563eb" font-family="monospace" font-size="11">Ranks: [Doc7 (#1), Doc9 (#2), …]</text>

            <!-- RRF Fusion -->
            <path d="M 614 146 L 672 196" stroke="#b45309" stroke-width="2.5" class="flow-line"/>
            <path d="M 614 276 L 672 226" stroke="#2563eb" stroke-width="2.5" class="flow-line"/>
            <rect x="676" y="138" width="256" height="144" rx="12" fill="#e2e8f0" stroke="#6d28d9" stroke-width="1.8"/>
            <text x="804" y="166" text-anchor="middle" fill="#6d28d9" font-size="12" font-weight="800">RECIPROCAL RANK FUSION (RRF)</text>
            <text x="804" y="190" text-anchor="middle" fill="#1e293b" font-family="monospace" font-size="11.5">score = Σ 1 / (60 + rank)</text>
            <text x="804" y="216" text-anchor="middle" fill="#475569" font-size="11">Ignores incompatible raw scores</text>
            <text x="804" y="234" text-anchor="middle" fill="#475569" font-size="11">(BM25 vs. cosine) — merges by rank.</text>
            <text x="804" y="258" text-anchor="middle" fill="#15803d" font-size="11" font-weight="700">Docs ranked high in BOTH win.</text>

            <!-- L2 Semantic Ranker -->
            <line x1="922" y1="210" x2="982" y2="210" stroke="#15803d" stroke-width="2.5" class="flow-line"/>
            <rect x="988" y="146" width="246" height="128" rx="12" fill="rgba(21,128,61,0.10)" stroke="#15803d" stroke-width="1.8"/>
            <text x="1111" y="178" text-anchor="middle" fill="#15803d" font-size="12.5" font-weight="800">L2 SEMANTIC RANKER</text>
            <text x="1111" y="206" text-anchor="middle" fill="#0f172a" font-size="11.5">Cross-encoder scores each</text>
            <text x="1111" y="224" text-anchor="middle" fill="#0f172a" font-size="11.5">(query, chunk) pair in top 50</text>
            <text x="1111" y="254" text-anchor="middle" fill="#15803d" font-size="12" font-weight="800">Highest Precision for RAG!</text>
          </svg>
        </div>

        <div class="slide-points">
          <div class="point-box"><strong>1. Exhaustive kNN vs. HNSW</strong><span><code>exhaustiveKnn</code> scans 100% of vectors (ground truth); <code>HNSW</code> jumps across layers in O(log N) hops.</span></div>
          <div class="point-box"><strong>2. Quantization + Disk Rescoring</strong><span>1-bit "thumbnails" in RAM grab 10× candidates fast; preserved float32 originals on disk rescore them to 100% Recall@5.</span></div>
          <div class="point-box"><strong>3. Hybrid (BM25 + Vector + Reciprocal Rank Fusion)</strong><span>RRF merges keyword and vector lists by rank position (ignoring incompatible raw scores); toggle <strong>Hybrid</strong> in the Live Demo to test exact codes like <code>SEV-0</code>.</span></div>
        </div>
      </div>
    `;

    const barS = document.getElementById('a2-bar-scalar');
    const barB = document.getElementById('a2-bar-binary');
    const binLbl = document.getElementById('a2-bin-lbl');
    const s2 = document.getElementById('a2-s2');
    const s3 = document.getElementById('a2-s3');
    const s4 = document.getElementById('a2-s4');
    const dot = document.getElementById('a2-dot');
    const knnSweep = document.getElementById('a2-knn-sweep');
    const hnswDot = document.getElementById('a2-hnsw-dot');

    startLoop('act2', 9000, (t) => {
      // Quantization animation
      barS.setAttribute('width', lerp(975, 347, seg(t, 0.10, 0.32)).toFixed(1));
      barB.setAttribute('width', lerp(975, 114, seg(t, 0.26, 0.48)).toFixed(1));
      binLbl.setAttribute('opacity', seg(t, 0.44, 0.52).toFixed(2));
      s2.setAttribute('opacity', lerp(0.25, 1, seg(t, 0.52, 0.62)).toFixed(2));
      s3.setAttribute('opacity', lerp(0.25, 1, seg(t, 0.66, 0.76)).toFixed(2));
      s4.setAttribute('opacity', lerp(0.25, 1, seg(t, 0.80, 0.88)).toFixed(2));
      if (t >= 0.50 && t <= 0.86) {
        dot.setAttribute('opacity', '1');
        dot.setAttribute('cx', lerp(250, 972, seg(t, 0.50, 0.86)).toFixed(1));
      } else dot.setAttribute('opacity', '0');

      // Exhaustive kNN radar sweep
      if (knnSweep) knnSweep.setAttribute('x', lerp(326, 916, (t * 2) % 1).toFixed(1));

      // HNSW 4-hop walker
      if (hnswDot) {
        const ht = (t * 2) % 1;
        if (ht < 0.25) { hnswDot.setAttribute('cx', lerp(240, 620, seg(ht, 0, 0.25)).toFixed(1)); hnswDot.setAttribute('cy', '127'); }
        else if (ht < 0.45) { hnswDot.setAttribute('cx', '620'); hnswDot.setAttribute('cy', lerp(127, 209, seg(ht, 0.25, 0.45)).toFixed(1)); }
        else if (ht < 0.65) { hnswDot.setAttribute('cx', lerp(620, 450, seg(ht, 0.45, 0.65)).toFixed(1)); hnswDot.setAttribute('cy', '209'); }
        else if (ht < 0.82) { hnswDot.setAttribute('cx', '450'); hnswDot.setAttribute('cy', lerp(209, 296, seg(ht, 0.65, 0.82)).toFixed(1)); }
        else { hnswDot.setAttribute('cx', lerp(450, 545, seg(ht, 0.82, 0.98)).toFixed(1)); hnswDot.setAttribute('cy', '296'); }
      }
    });
  }

  // =========================================================================
  // ACT 3: 3-Tab Visual Story (KB Fan-Out | Indexed vs Remote SP | Retriever 1)
  // =========================================================================
  window.setAct3Tab = function (tab) {
    for (const k of ['fanout', 'sharepoint', 'retriever1']) {
      const btn = document.getElementById(`a3-tab-${k}`);
      const pane = document.getElementById(`a3-pane-${k}`);
      if (btn) btn.classList.toggle('active', k === tab);
      if (pane) pane.classList.toggle('view-hidden', k !== tab);
    }
  };

  function mountAct3() {
    const host = document.getElementById('act3-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell">
        <div style="display:grid; grid-template-columns:minmax(260px, 1fr) auto; gap:20px; align-items:start;">
          <div>
            <div class="slide-kicker">3 · Knowledge Bases, SharePoint &amp; Retriever 1 <span class="pill amber" style="font-size:10px;padding:1px 7px;margin-left:6px;vertical-align:middle;">PUBLIC PREVIEW</span></div>
            <h2 class="slide-title">How Knowledge Bases, SharePoint ACLs &amp; Retriever 1 Work</h2>
            <p class="slide-sub">How a Knowledge Base queries multiple sources, how Remote SharePoint handles permissions, and how <code>microsoft-retriever-1</code> speeds up retrieval.</p>
          </div>
          <div class="row" style="margin-left:auto; justify-content:flex-end;">
            <div class="segmented">
              <button id="a3-tab-fanout" class="active" onclick="setAct3Tab('fanout')">1. KB Fan-Out</button>
              <button id="a3-tab-sharepoint" onclick="setAct3Tab('sharepoint')">2. Indexed vs. Remote SP</button>
              <button id="a3-tab-retriever1" onclick="setAct3Tab('retriever1')">3. Microsoft Retriever 1</button>
            </div>
            ${transportHtml('act3')}
          </div>
        </div>

        <div class="diagram-stage">
          <!-- SUB-TAB 1: KNOWLEDGE BASE MULTI-SOURCE FAN-OUT -->
          <svg id="a3-pane-fanout" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="18" width="1240" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="44" y="48" fill="#6d28d9" font-size="13" font-weight="800">ONE KNOWLEDGE BASE OVER MULTIPLE SPECIALIZED KNOWLEDGE SOURCES</text>
            <text x="44" y="70" fill="#475569" font-size="12">Split content when schema, chunking, freshness, or ACLs differ — the Knowledge Base plans subqueries, fans out in parallel, and reranks.</text>

            <rect x="44" y="148" width="232" height="148" rx="12" fill="#f1f5f9" stroke="#6d28d9" stroke-width="1.8"/>
            <text x="160" y="180" text-anchor="middle" fill="#6d28d9" font-size="12" font-weight="800">COMPOUND QUESTION</text>
            <text x="160" y="210" text-anchor="middle" fill="#0f172a" font-size="12.5">"What's our 2027</text>
            <text x="160" y="230" text-anchor="middle" fill="#0f172a" font-size="12.5">wellness stipend AND</text>
            <text x="160" y="250" text-anchor="middle" fill="#0f172a" font-size="12.5">the Sydney hotel cap?"</text>
            <text x="160" y="278" text-anchor="middle" fill="#b45309" font-size="11">🔑 User Entra Token attached</text>

            <line x1="276" y1="222" x2="344" y2="222" stroke="#94a3b8" stroke-width="2.5"/>
            <polygon points="348,166 472,136 472,308 348,278" fill="#e2e8f0" stroke="#6d28d9" stroke-width="1.8"/>
            <text x="415" y="216" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="800">QUERY</text>
            <text x="415" y="236" text-anchor="middle" fill="#6d28d9" font-size="12" font-weight="700">PLANNER</text>

            <path d="M 472 176 L 598 154" stroke="#94a3b8" stroke-width="2.2"/>
            <path d="M 472 268 L 598 292" stroke="#94a3b8" stroke-width="2.2"/>
            <path d="M 936 154 L 1004 206" stroke="#94a3b8" stroke-width="2.2"/>
            <path d="M 936 292 L 1004 238" stroke="#94a3b8" stroke-width="2.2"/>

            <rect id="a3-srcA" x="602" y="102" width="334" height="106" rx="12" fill="#f1f5f9" stroke="#2563eb" opacity="0.3"/>
            <text x="620" y="130" fill="#2563eb" font-size="12" font-weight="800">SOURCE 1 · searchIndex (Policies)</text>
            <text x="620" y="156" fill="#1e293b" font-size="12.5">Subquery: "Sydney nightly hotel cap Tier 1"</text>
            <text x="620" y="184" fill="#15803d" font-size="11.5">→ 01_travel_policy.txt (USD $340/night)</text>

            <rect id="a3-srcB" x="602" y="238" width="334" height="110" rx="12" fill="#f1f5f9" stroke="#b45309" opacity="0.3"/>
            <text x="620" y="266" fill="#b45309" font-size="12" font-weight="800">SOURCE 2 · remoteSharePoint 🔑</text>
            <text x="620" y="292" fill="#1e293b" font-size="12.5">Subquery: "2027 wellness stipend"</text>
            <text x="620" y="320" fill="#b45309" font-size="11.5">→ Live Copilot Retrieval API (User ACLs!)</text>

            <rect id="a3-rerank" x="1008" y="148" width="232" height="148" rx="12" fill="#e2e8f0" stroke="#0f172a" opacity="0.3"/>
            <text x="1124" y="182" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="800">SEMANTIC RERANKER</text>
            <text x="1124" y="212" text-anchor="middle" fill="#475569" font-size="11.5">Unified ranking across sources</text>
            <text x="1124" y="244" text-anchor="middle" fill="#15803d" font-size="12" font-weight="700">✓ Cited Policy Chunk</text>
            <text x="1124" y="270" text-anchor="middle" fill="#b45309" font-size="12" font-weight="700">✓ Cited SharePoint Doc</text>

            <rect id="a3-envA" x="472" y="168" width="24" height="16" rx="3" fill="#2563eb" opacity="0"/>
            <rect id="a3-envB" x="472" y="260" width="24" height="16" rx="3" fill="#b45309" opacity="0"/>
          </svg>

          <!-- SUB-TAB 2: INDEXED VS REMOTE SHAREPOINT ACLs -->
          <svg id="a3-pane-sharepoint" class="view-hidden" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <!-- Left: Indexed SharePoint -->
            <rect x="20" y="18" width="598" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="44" y="50" fill="#2563eb" font-size="13.5" font-weight="800">OPTION A · INDEXED SHAREPOINT (ACL SYNC)</text>
            <text x="44" y="72" fill="#475569" font-size="12">Copies documents + SharePoint ACLs into an Azure AI Search index on a schedule.</text>

            <rect x="44" y="102" width="160" height="78" rx="10" fill="#f1f5f9" stroke="#94a3b8"/>
            <text x="124" y="136" text-anchor="middle" fill="#0f172a" font-size="12.5" font-weight="700">SharePoint Site</text>
            <text x="124" y="158" text-anchor="middle" fill="#475569" font-size="11">Docs + ACLs</text>

            <line x1="204" y1="141" x2="290" y2="141" stroke="#2563eb" stroke-width="2.5" class="flow-line"/>
            <text x="247" y="128" text-anchor="middle" fill="#b45309" font-size="10.5" font-weight="700">Scheduled Crawl</text>

            <rect x="294" y="102" width="298" height="78" rx="10" fill="#f1f5f9" stroke="#2563eb"/>
            <text x="443" y="134" text-anchor="middle" fill="#2563eb" font-size="12.5" font-weight="800">Azure AI Search Index</text>
            <text x="443" y="158" text-anchor="middle" fill="#475569" font-size="11">Copied chunks + synced ACL metadata</text>

            <rect x="44" y="210" width="548" height="156" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="64" y="238" fill="#15803d" font-size="12" font-weight="700">✓ Best when: You need custom Skills Pipelines, OCR, or massive offline enrichment.</text>
            <text x="64" y="268" fill="#b45309" font-size="12" font-weight="700">⚠ Trade-off 1: Sync lag — if an admin revokes access in SharePoint, it waits for next crawl.</text>
            <text x="64" y="298" fill="#b45309" font-size="12" font-weight="700">⚠ Trade-off 2: Duplicates data outside Microsoft 365 governance boundary.</text>
            <text x="64" y="332" fill="#475569" font-size="11.5">Query time: Search validates user's Entra token against synced ACL fields.</text>

            <!-- Right: Remote SharePoint -->
            <rect x="644" y="18" width="616" height="374" rx="12" fill="#ffffff" stroke="#15803d" stroke-width="1.6"/>
            <text x="668" y="50" fill="#15803d" font-size="13.5" font-weight="800">OPTION B · REMOTE SHAREPOINT (PUBLIC PREVIEW)</text>
            <text x="668" y="72" fill="#475569" font-size="12">Zero Search index copy — Foundry IQ queries SharePoint live as the signed-in user.</text>

            <rect x="668" y="102" width="184" height="78" rx="10" fill="#f1f5f9" stroke="#15803d"/>
            <text x="760" y="134" text-anchor="middle" fill="#0f172a" font-size="12" font-weight="800">Foundry IQ KB</text>
            <text x="760" y="158" text-anchor="middle" fill="#b45309" font-size="11">🔑 User Entra JWT</text>

            <line x1="852" y1="141" x2="946" y2="141" stroke="#15803d" stroke-width="2.5" class="flow-line"/>
            <text x="899" y="128" text-anchor="middle" fill="#15803d" font-size="10.5" font-weight="700">Live Query</text>

            <rect x="950" y="102" width="284" height="78" rx="10" fill="rgba(21,128,61,0.10)" stroke="#15803d"/>
            <text x="1092" y="134" text-anchor="middle" fill="#15803d" font-size="12.5" font-weight="800">M365 Copilot Retrieval API</text>
            <text x="1092" y="158" text-anchor="middle" fill="#1e293b" font-size="11">SharePoint Hybrid Index + Live ACLs</text>

            <rect x="668" y="210" width="566" height="156" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="688" y="238" fill="#15803d" font-size="12" font-weight="700">✓ No separate Search-side ACL sync — freshness follows Microsoft 365 processing.</text>
            <text x="688" y="268" fill="#15803d" font-size="12" font-weight="700">✓ Honors Microsoft Purview sensitivity labels automatically; no data duplication.</text>
            <text x="688" y="298" fill="#2563eb" font-size="12" font-weight="700">ℹ Prereqs: Same Entra tenant as Azure + M365 Copilot license (or Retrieval PAYG).</text>
            <text x="688" y="332" fill="#475569" font-size="11.5">Note: Queries SharePoint sites only (not personal OneDrive).</text>
          </svg>

          <!-- SUB-TAB 3: MICROSOFT RETRIEVER 1 (2-TIER AUTO ESCALATION) -->
          <svg id="a3-pane-retriever1" class="view-hidden" viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="18" width="1240" height="374" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="44" y="48" fill="#15803d" font-size="13.5" font-weight="800">MICROSOFT RETRIEVER 1 (CONCEPT · NOT YET IN AUSTRALIAEAST) — "auto" VS. "medium"</text>
            <text x="44" y="70" fill="#475569" font-size="12">Solves the #1 objection to Agentic Retrieval ("Won't calling an LLM inside search add 5 seconds &amp; burn tokens on every query?").</text>

            <!-- Incoming Query -->
            <rect x="44" y="164" width="210" height="114" rx="12" fill="#f1f5f9" stroke="#0f172a"/>
            <text x="149" y="198" text-anchor="middle" fill="#0f172a" font-size="12.5" font-weight="800">INCOMING QUERY</text>
            <text x="149" y="224" text-anchor="middle" fill="#475569" font-size="11.5">retrievalReasoningEffort:</text>
            <text x="149" y="246" text-anchor="middle" fill="#15803d" font-family="monospace" font-size="13" font-weight="800">"auto"</text>

            <line x1="254" y1="221" x2="342" y2="221" stroke="#15803d" stroke-width="2.5" class="flow-line"/>

            <!-- Tier 1: Microsoft Retriever 1 Gate -->
            <rect x="348" y="138" width="296" height="166" rx="14" fill="rgba(21,128,61,0.10)" stroke="#15803d" stroke-width="2"/>
            <text x="496" y="170" text-anchor="middle" fill="#15803d" font-size="13" font-weight="800">TIER 1 · microsoft-retriever-1</text>
            <text x="496" y="196" text-anchor="middle" fill="#1e293b" font-size="12">Specialized model hosted INSIDE</text>
            <text x="496" y="216" text-anchor="middle" fill="#1e293b" font-size="12">Foundry IQ (zero external wiring)</text>
            <text x="496" y="248" text-anchor="middle" fill="#475569" font-size="11.5">Reformulates using corpus terms</text>
            <text x="496" y="270" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="700">Uses external planning LLM at medium effort</text>

            <!-- Branch 1: 80% Fast Path -->
            <path d="M 644 176 L 762 138" stroke="#15803d" stroke-width="3" class="flow-line"/>
            <text x="702" y="138" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="800">~80% Done!</text>
            <rect x="768" y="92" width="464" height="114" rx="12" fill="#f1f5f9" stroke="#15803d" stroke-width="1.8"/>
            <text x="790" y="122" fill="#15803d" font-size="13" font-weight="800">✓ SUB-SECOND RETRIEVAL (NO EXTERNAL PLANNING LLM)</text>
            <text x="790" y="150" fill="#0f172a" font-size="13" font-weight="700">Blended Auto vs. Medium: 5.09s → 0.76s (-85%)</text>
            <text x="790" y="176" fill="#475569" font-size="12">83.6% fewer external tokens · 90% of medium's recall</text>

            <!-- Branch 2: 20% Escalation -->
            <path d="M 644 266 L 762 304" stroke="#6d28d9" stroke-width="2.5" class="flow-line"/>
            <text x="702" y="314" text-anchor="middle" fill="#6d28d9" font-size="11.5" font-weight="800">~20% Complex</text>
            <rect x="768" y="240" width="464" height="118" rx="12" fill="#f1f5f9" stroke="#6d28d9" stroke-width="1.6"/>
            <text x="790" y="270" fill="#6d28d9" font-size="13" font-weight="800">↗ ESCALATE TO EXTERNAL LLM (MEDIUM EFFORT)</text>
            <text x="790" y="298" fill="#1e293b" font-size="12">Triggered by multiple semantic intents or when</text>
            <text x="790" y="318" fill="#1e293b" font-size="12">Retriever 1's initial pass needs deeper planning</text>
            <text x="790" y="342" fill="#475569" font-size="11">Requires Standard Knowledge Retrieval plan</text>

            <circle id="a3-r1-dot" cx="256" cy="221" r="7" fill="#15803d"/>
          </svg>
        </div>

        <div style="background:#f8fafc; border:1px solid var(--border); border-radius:10px; padding:12px 16px;">
          <div class="row" style="justify-content:space-between; margin-bottom:10px;">
            <span style="font-size:11.5px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:var(--muted);">Supported Foundry IQ Knowledge Sources Ecosystem (Compose Any Mix in One KB)</span>
            <span class="muted" style="font-size:11.5px;">Open Foundry Portal to browse all connectors ↗</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(6, minmax(0,1fr)); gap:10px;">
            <div class="stage" style="border-color:rgba(109,40,217,0.55); background:rgba(109,40,217,0.08);">
              <div style="font-size:13px; font-weight:800; color:#6d28d9;">⬡ Fabric IQ &amp; Ontology</div>
              <div class="muted" style="font-size:11px; margin-top:3px;">OneLake structured entities, relationships &amp; Power BI semantic models</div>
            </div>
            <div class="stage" style="border-color:rgba(37,99,235,0.5);">
              <div style="font-size:13px; font-weight:800; color:#2563eb;">⌕ AI Search Index</div>
              <div class="muted" style="font-size:11px; margin-top:3px;">Custom skillsets, HNSW, quantization &amp; hybrid (active in demo)</div>
            </div>
            <div class="stage" style="border-color:rgba(21,128,61,0.5);">
              <div style="font-size:13px; font-weight:800; color:#15803d;">▤ Remote SharePoint</div>
              <div class="muted" style="font-size:11px; margin-top:3px;">Live Copilot Retrieval API, zero ACL lag + Purview (active in demo)</div>
            </div>
            <div class="stage">
              <div style="font-size:13px; font-weight:800; color:#0f172a;">◫ Blob &amp; ADLS Gen2</div>
              <div class="muted" style="font-size:11px; margin-top:3px;">Blob: managed ingestion + Entity Graphs (no ADLS/ACLs); ADLS: file ACLs</div>
            </div>
            <div class="stage">
              <div style="font-size:13px; font-weight:800; color:#0f172a;">◩ Microsoft OneLake</div>
              <div class="muted" style="font-size:11px; margin-top:3px;">Lakehouse files with Entra ACLs (shortcuts excluded from ACLs)</div>
            </div>
            <div class="stage">
              <div style="font-size:13px; font-weight:800; color:#0f172a;">◎ Web &amp; Indexed SP</div>
              <div class="muted" style="font-size:11px; margin-top:3px;">Public Web grounding, scheduled Indexed SharePoint &amp; more</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const envA = document.getElementById('a3-envA');
    const envB = document.getElementById('a3-envB');
    const srcA = document.getElementById('a3-srcA');
    const srcB = document.getElementById('a3-srcB');
    const rerank = document.getElementById('a3-rerank');
    const r1Dot = document.getElementById('a3-r1-dot');

    startLoop('act3', 8000, (t) => {
      if (t >= 0.15 && t <= 0.45) {
        const p = seg(t, 0.15, 0.45);
        envA.setAttribute('opacity', '1'); envB.setAttribute('opacity', '1');
        envA.setAttribute('x', lerp(472, 584, p).toFixed(1)); envA.setAttribute('y', lerp(168, 146, p).toFixed(1));
        envB.setAttribute('x', lerp(472, 584, p).toFixed(1)); envB.setAttribute('y', lerp(260, 284, p).toFixed(1));
      } else if (t >= 0.55 && t <= 0.80) {
        const p = seg(t, 0.55, 0.80);
        envA.setAttribute('opacity', '1'); envB.setAttribute('opacity', '1');
        envA.setAttribute('x', lerp(936, 992, p).toFixed(1)); envA.setAttribute('y', lerp(146, 198, p).toFixed(1));
        envB.setAttribute('x', lerp(936, 992, p).toFixed(1)); envB.setAttribute('y', lerp(284, 230, p).toFixed(1));
      } else {
        envA.setAttribute('opacity', '0'); envB.setAttribute('opacity', '0');
      }
      srcA.setAttribute('opacity', lerp(0.3, 1, seg(t, 0.38, 0.50)).toFixed(2));
      srcB.setAttribute('opacity', lerp(0.3, 1, seg(t, 0.38, 0.50)).toFixed(2));
      rerank.setAttribute('opacity', lerp(0.3, 1, seg(t, 0.74, 0.86)).toFixed(2));

      if (r1Dot) {
        const rt = (t * 2) % 1;
        if (rt < 0.45) {
          r1Dot.setAttribute('cx', lerp(256, 496, seg(rt, 0, 0.45)).toFixed(1));
          r1Dot.setAttribute('cy', '221');
          r1Dot.setAttribute('fill', '#15803d');
        } else {
          const p = seg(rt, 0.45, 0.95);
          const escalate = t >= 0.5;
          r1Dot.setAttribute('cx', lerp(644, 768, p).toFixed(1));
          r1Dot.setAttribute('cy', lerp(escalate ? 266 : 176, escalate ? 304 : 138, p).toFixed(1));
          r1Dot.setAttribute('fill', escalate ? '#6d28d9' : '#15803d');
        }
      }
    });
  }

  // =========================================================================
  // ACT 4: Dual Entry (NL->Auto-GQL & Direct GQL) -> 4 Clustered Neighborhoods -> Chunk Index Hydration
  // =========================================================================
  function mountAct4() {
    const host = document.getElementById('act4-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell">
        <div style="display:grid; grid-template-columns:minmax(260px, 1fr) auto; gap:20px; align-items:start;">
          <div>
            <div class="slide-kicker">4 · Entity Graph &amp; GQL <span class="pill amber" style="font-size:10px;padding:1px 7px;margin-left:6px;vertical-align:middle;">PUBLIC PREVIEW</span></div>
            <h2 class="slide-title">How Entity Graphs Are Extracted &amp; Queried with GQL</h2>
            <p class="slide-sub">Query with plain English (the Knowledge Base writes GQL for you) or send GQL directly. Traversed edges pull back their matching text chunks via <code>chunkId</code>.</p>
          </div>
          <div class="row" style="margin-left:auto; justify-content:flex-end;">
            <button id="a4-q-all" class="preset-chip" onclick="setAct4Spotlight('all')">Full Unified Graph</button>
            <button id="a4-q-sydney" class="preset-chip" onclick="setAct4Spotlight('sydney')">Query: Rules in Sydney</button>
            <button id="a4-q-approvals" class="preset-chip" onclick="setAct4Spotlight('approvals')">Query: CFO &amp; VP Approvals</button>
            <button id="a4-q-security" class="preset-chip" onclick="setAct4Spotlight('security')">Query: Security &amp; SEV-0</button>
          </div>
        </div>

        <div class="diagram-stage">
          <svg id="a4-pane-entity" viewBox="0 0 1280 440" xmlns="http://www.w3.org/2000/svg">
            <!-- COLUMN 1 (LEFT): DUAL ENTRY POINTS -->
            <rect x="14" y="14" width="276" height="412" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="152" y="38" text-anchor="middle" fill="#0f172a" font-size="11.5" font-weight="800">1. TWO WAYS TO QUERY</text>

            <!-- Entry A: Natural Language -->
            <rect x="28" y="54" width="248" height="122" rx="10" fill="#f1f5f9" stroke="#6d28d9"/>
            <text x="42" y="76" fill="#6d28d9" font-size="11" font-weight="800">A. NATURAL LANGUAGE (KB / Agent)</text>
            <text id="a4-nl-text" x="42" y="100" fill="#0f172a" font-size="11.5">"Which policies define rules</text>
            <text id="a4-nl-text2" x="42" y="117" fill="#0f172a" font-size="11.5">that apply in Sydney?"</text>
            <rect x="42" y="132" width="220" height="32" rx="6" fill="rgba(109,40,217,0.14)"/>
            <text x="152" y="152" text-anchor="middle" fill="#6d28d9" font-size="10.5" font-weight="700">KB LLM reads ontology → writes GQL</text>

            <text x="152" y="196" text-anchor="middle" fill="#64748b" font-size="11" font-weight="800">— OR —</text>

            <!-- Entry B: Direct GQL -->
            <rect x="28" y="208" width="248" height="92" rx="10" fill="#f1f5f9" stroke="#2563eb"/>
            <text x="42" y="230" fill="#2563eb" font-size="11" font-weight="800">B. DIRECT GQL (search.graph)</text>
            <text x="42" y="252" fill="#1e293b" font-size="11">App sends raw GQL directly</text>
            <text x="42" y="270" fill="#475569" font-size="10.5">Deterministic · ~1s · No LLM planner</text>
            <text x="42" y="288" fill="#2563eb" font-family="monospace" font-size="10">POST /docs/search.graph</text>

            <!-- Active GQL Box -->
            <rect x="28" y="314" width="248" height="98" rx="8" fill="#f8fafc" stroke="#15803d"/>
            <text x="40" y="334" fill="#15803d" font-size="10.5" font-weight="800">EXECUTED GQL QUERY:</text>
            <text id="a4-gql-l1" x="40" y="355" fill="#1e293b" font-family="monospace" font-size="10">Select a query above to</text>
            <text id="a4-gql-l2" x="40" y="372" fill="#1e293b" font-family="monospace" font-size="10">traverse the Graph Index</text>
            <text id="a4-gql-l3" x="40" y="389" fill="#15803d" font-family="monospace" font-size="10">&amp; hydrate source chunks.</text>

            <!-- Arrow 1 -> 2 -->
            <line x1="292" y1="220" x2="316" y2="220" stroke="#15803d" stroke-width="2.5"/>
            <polygon points="320,220 311,215 311,225" fill="#15803d"/>

            <!-- COLUMN 2 (CENTER): 4 CLEARLY CLUSTERED NEIGHBORHOODS -->
            <rect x="322" y="14" width="606" height="412" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="340" y="38" fill="#0f172a" font-size="11.5" font-weight="800">2. ONE UNIFIED GRAPH INDEX</text>
            <text x="912" y="38" text-anchor="end" fill="#64748b" font-size="10">● Dept  ● Policy  ● Rule  ● Role  ● Location</text>



            <g id="a4-edges-layer"></g>
            <g id="a4-nodes-layer"></g>
            <g id="a4-pulses-layer"></g>

            <!-- Arrow 2 -> 3 -->
            <line x1="930" y1="220" x2="954" y2="220" stroke="#b45309" stroke-width="2.5"/>
            <polygon points="958,220 949,215 949,225" fill="#b45309"/>

            <!-- COLUMN 3 (RIGHT): OPTIONAL LINKED CHUNK INDEX HYDRATION -->
            <rect x="960" y="14" width="306" height="412" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="1113" y="38" text-anchor="middle" fill="#b45309" font-size="11.5" font-weight="800">3. OPTIONAL CHUNK HYDRATION</text>
            <text x="1113" y="56" text-anchor="middle" fill="#475569" font-size="10.5">provenance: none | ids | hydrate (capped)</text>

            <g id="a4-chunk-1" style="transition:opacity 0.4s ease;">
              <rect x="974" y="72" width="278" height="102" rx="9" fill="#f1f5f9" stroke="#cbd5e1"/>
              <text id="a4-ch1-title" x="988" y="94" fill="#2563eb" font-size="11" font-weight="800">01_travel_and_expense_policy.txt</text>
              <text id="a4-ch1-id" x="988" y="111" fill="#64748b" font-family="monospace" font-size="9.5">chunkId: uid_travel_01</text>
              <text id="a4-ch1-l1" x="988" y="133" fill="#1e293b" font-size="11">"Tier 1 Cities (Sydney, London,</text>
              <text id="a4-ch1-l2" x="988" y="150" fill="#1e293b" font-size="11">Tokyo): hotel cap USD $340/night."</text>
            </g>

            <g id="a4-chunk-2" style="transition:opacity 0.4s ease;">
              <rect x="974" y="188" width="278" height="102" rx="9" fill="#f1f5f9" stroke="#cbd5e1"/>
              <text id="a4-ch2-title" x="988" y="210" fill="#6d28d9" font-size="11" font-weight="800">02_remote_and_hybrid_work.txt</text>
              <text id="a4-ch2-id" x="988" y="227" fill="#64748b" font-family="monospace" font-size="9.5">chunkId: uid_hybrid_00</text>
              <text id="a4-ch2-l1" x="988" y="249" fill="#1e293b" font-size="11">"Hub offices (Sydney, Seattle, London):</text>
              <text id="a4-ch2-l2" x="988" y="266" fill="#1e293b" font-size="11">in-office Tue, Wed, Thu."</text>
            </g>

            <rect x="974" y="308" width="278" height="102" rx="9" fill="#f8fafc" stroke="#15803d"/>
            <text x="988" y="330" fill="#15803d" font-size="11" font-weight="800">PROVENANCE MODES (YOUR CHOICE):</text>
            <text x="988" y="352" fill="#1e293b" font-size="11">• none (default): GQL rows / COUNT only</text>
            <text x="988" y="372" fill="#1e293b" font-size="11">• ids: edgeId + chunkId pointers only</text>
            <text x="988" y="392" fill="#b45309" font-size="11" font-weight="700">• hydrate: capped source chunks + URLs</text>
          </svg>

        </div>

        <div class="slide-points">
          <div class="point-box"><strong>Two Entry Points</strong><span>Send <strong>Natural Language</strong> to the Knowledge Base (LLM writes GQL) or send <strong>Direct GQL</strong> to <code>docs/search.graph</code>.</span></div>
          <div class="point-box"><strong>Relational Index Over Chunks</strong><span>Foundry IQ owns both the <strong>Graph Index</strong> and the <strong>Chunk Index</strong> — every edge stores the <code>chunkId</code> that asserted it.</span></div>
          <div class="point-box"><strong>Prerequisites &amp; Ontology Updates</strong><span>Requires Native Blob Soft Delete (versioning off). Changing the ontology later requires a reprocessing cache configured at creation.</span></div>
        </div>
      </div>
    `;

    const COLORS = { Dept: '#2563eb', Policy: '#6d28d9', Rule: '#15803d', Role: '#b45309', Loc: '#be185d' };

    const NODES = [
      // Left arc: Departments
      { id: 'treasury', label: 'Treasury', type: 'Dept', x: 368, y: 88 },
      { id: 'hr', label: 'People & HR', type: 'Dept', x: 368, y: 178 },
      { id: 'sourcing', label: 'Procurement', type: 'Dept', x: 368, y: 268 },
      { id: 'ciso', label: 'CISO Office', type: 'Dept', x: 368, y: 348 },
      { id: 'sre', label: 'SRE Team', type: 'Dept', x: 368, y: 404 },

      // Second wave: Policies
      { id: 'travel_pol', label: 'Travel Policy', type: 'Policy', x: 486, y: 92 },
      { id: 'hybrid_pol', label: 'Hybrid Policy', type: 'Policy', x: 486, y: 174 },
      { id: 'parental', label: 'Parental Pol', type: 'Policy', x: 486, y: 230 },
      { id: 'vendor_pol', label: 'Vendor Policy', type: 'Policy', x: 486, y: 288 },
      { id: 'infosec', label: 'InfoSec Pol', type: 'Policy', x: 486, y: 348 },
      { id: 'ir_pol', label: 'Incident Pol', type: 'Policy', x: 486, y: 404 },

      // Third wave: Rules & Programs
      { id: 'tier1', label: 'Tier 1 Cap', type: 'Rule', x: 632, y: 74 },
      { id: 'hub_sched', label: 'Tue–Thu Hub', type: 'Rule', x: 632, y: 146 },
      { id: 'biz_class', label: 'Biz Class', type: 'Rule', x: 632, y: 210 },
      { id: 'paid_20w', label: '20w Paid', type: 'Rule', x: 632, y: 264 },
      { id: 'spend_250k', label: '$250K Spend', type: 'Rule', x: 632, y: 314 },
      { id: 'fido2', label: 'FIDO2 / Purview', type: 'Rule', x: 632, y: 360 },
      { id: 'sev0', label: 'SEV-0 (5m)', type: 'Rule', x: 632, y: 404 },

      // Right hub layer: SHARED cross-policy entities (ONE Sydney, ONE London, ONE Dept VP, ONE Full-Time!)
      { id: 'sydney', label: 'Sydney', type: 'Loc', x: 822, y: 86 },
      { id: 'london', label: 'London', type: 'Loc', x: 862, y: 144 },
      { id: 'seattle', label: 'Seattle', type: 'Loc', x: 806, y: 184 },
      { id: 'sr_dir', label: 'Sr. Director', type: 'Role', x: 868, y: 224 },
      { id: 'vp', label: 'Dept VP', type: 'Role', x: 804, y: 266 },
      { id: 'cfo', label: 'CFO', type: 'Role', x: 874, y: 312 },
      { id: 'fte', label: 'Full-Time Emp', type: 'Role', x: 804, y: 356 },
      { id: 'ic_role', label: 'Incident Cmdr', type: 'Role', x: 866, y: 404 },
    ];

    // ONE genuinely connected graph — every edge carries its ontology predicate label!
    const EDGES = [
      ['treasury', 'travel_pol', 'ownsPolicy'],
      ['hr', 'hybrid_pol', 'ownsPolicy'], ['hr', 'parental', 'ownsPolicy'],
      ['sourcing', 'vendor_pol', 'ownsPolicy'],
      ['ciso', 'infosec', 'ownsPolicy'],
      ['sre', 'ir_pol', 'ownsPolicy'],
      ['travel_pol', 'tier1', 'definesRule'], ['travel_pol', 'biz_class', 'definesRule'],
      ['hybrid_pol', 'hub_sched', 'definesRule'],
      ['parental', 'paid_20w', 'definesRule'],
      ['vendor_pol', 'spend_250k', 'definesRule'],
      ['infosec', 'fido2', 'definesRule'], ['infosec', 'sev0', 'definesRule'],
      ['ir_pol', 'sev0', 'definesRule'],
      ['tier1', 'sydney', 'appliesInLocation'], ['tier1', 'london', 'appliesInLocation'],
      ['hub_sched', 'sydney', 'appliesInLocation'], ['hub_sched', 'london', 'appliesInLocation'],
      ['hub_sched', 'seattle', 'appliesInLocation'], ['hub_sched', 'fte', 'appliesToRole'],
      ['biz_class', 'sr_dir', 'appliesToRole'], ['biz_class', 'vp', 'appliesToRole'],
      ['paid_20w', 'fte', 'appliesToRole'],
      ['spend_250k', 'cfo', 'appliesToRole'], ['spend_250k', 'vp', 'appliesToRole'],
      ['fido2', 'fte', 'appliesToRole'],
      ['sev0', 'ic_role', 'appliesToRole'], ['sev0', 'vp', 'appliesToRole'],
    ];

    const nodeMap = Object.fromEntries(NODES.map((n) => [n.id, n]));

    // Each spotlight defines progressive hops: hop 0 = anchor(s), hop 1 = 1-hop neighbors, hop 2 = 2-hop results!
    const SPOTLIGHTS = {
      all: {
        hops: null,
        reversePulse: false,
        nl: ['"Which policies define rules', 'that apply in Sydney?"'],
        gql: ['Showing full unified graph (26 nodes)', 'Click any query button above to', 'watch hop-by-hop GQL traversal.'],
        ch1: ['01_travel_and_expense_policy.txt', 'chunkId: uid_travel_01', '"Tier 1 Cities (Sydney, London,', 'Tokyo): hotel cap USD $340/night."'],
        ch2: ['02_remote_and_hybrid_work.txt', 'chunkId: uid_hybrid_00', '"Hub offices (Sydney, Seattle, London):', 'in-office Tue, Wed, Thu."'],
      },
      sydney: {
        hops: [
          { nodes: ['sydney'], edges: [] },
          { nodes: ['tier1', 'hub_sched'], edges: ['tier1->sydney', 'hub_sched->sydney'] },
          { nodes: ['travel_pol', 'hybrid_pol'], edges: ['travel_pol->tier1', 'hybrid_pol->hub_sched'] },
        ],
        reversePulse: true,
        nl: ['"Which policies define rules', 'that apply in Sydney?"'],
        gql: ["MATCH (p:Policy)-[:definesRule]->(r)", "  -[:appliesInLocation]->(l:Location)", "WHERE l.name = 'Sydney' (anchor!)"],
        provEdges: { 'tier1->sydney': '[1]', 'hub_sched->sydney': '[2]' },
        ch1: ['[1] 01_travel_and_expense_policy.txt', '← edge appliesInLocation · chunkId: uid_travel_01', '"Tier 1 Cities (Sydney, London,', 'Tokyo): hotel cap USD $340/night."'],
        ch2: ['[2] 02_remote_and_hybrid_work.txt', '← edge appliesInLocation · chunkId: uid_hybrid_00', '"Hub offices (Sydney, Seattle, London):', 'in-office Tue, Wed, Thu."'],
      },
      approvals: {
        hops: [
          { nodes: ['cfo', 'vp', 'sr_dir'], edges: [] },
          { nodes: ['spend_250k', 'biz_class'], edges: ['spend_250k->cfo', 'spend_250k->vp', 'biz_class->sr_dir', 'biz_class->vp'] },
          { nodes: ['vendor_pol', 'travel_pol'], edges: ['vendor_pol->spend_250k', 'travel_pol->biz_class'] },
        ],
        reversePulse: true,
        nl: ['"Which rules require CFO, VP,', 'or Senior Director approval?"'],
        gql: ["MATCH (p:Policy)-[:definesRule]->(r)", "  -[:appliesToRole]->(x:Role)", "WHERE x.name IN ['CFO','VP','Sr.Dir']"],
        provEdges: { 'spend_250k->cfo': '[1]', 'biz_class->sr_dir': '[2]' },
        ch1: ['[1] 06_vendor_procurement.txt', '← edge appliesToRole · chunkId: uid_vendor_00', '"Over USD $250,000/yr: requires', 'CFO and General Counsel sign-off."'],
        ch2: ['[2] 01_travel_and_expense_policy.txt', '← edge appliesToRole · chunkId: uid_travel_00', '"Flights >9h: Business Class eligible', 'for Senior Directors and above."'],
      },
      security: {
        hops: [
          { nodes: ['ciso', 'sre'], edges: [] },
          { nodes: ['infosec', 'ir_pol'], edges: ['ciso->infosec', 'sre->ir_pol'] },
          { nodes: ['fido2', 'sev0', 'ic_role'], edges: ['infosec->fido2', 'infosec->sev0', 'ir_pol->sev0', 'sev0->ic_role'] },
        ],
        reversePulse: false,
        nl: ['"Which security & SRE policies', 'govern FIDO2 and SEV-0?"'],
        gql: ["MATCH (d:Department)-[:ownsPolicy]->(p)", "  -[:definesRule]->(r)", "WHERE d.name IN ['CISO','SRE'] (anchor!)"],
        provEdges: { 'infosec->fido2': '[1]', 'ir_pol->sev0': '[2]' },
        ch1: ['[1] 04_information_security.txt', '← edge definesRule · chunkId: uid_infosec_01', '"FIDO2 MFA required; every SharePoint', 'doc must carry a Purview label."'],
        ch2: ['[2] 07_cloud_incident_response.txt', '← edge definesRule · chunkId: uid_sre_00', '"SEV-0: Acknowledge in 5 mins;', 'Incident Commander leads bridge."'],
      },
    };

    const edgesLayer = document.getElementById('a4-edges-layer');
    const nodesLayer = document.getElementById('a4-nodes-layer');
    const pulsesLayer = document.getElementById('a4-pulses-layer');

    const edgeEls = EDGES.map(([a, b, pred]) => {
      const u = nodeMap[a], v = nodeMap[b];
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', u.x); line.setAttribute('y1', u.y);
      line.setAttribute('x2', v.x); line.setAttribute('y2', v.y);
      line.setAttribute('stroke', '#64748b');
      line.setAttribute('stroke-width', '1.6');
      line.setAttribute('opacity', '0.55');
      line.style.transition = 'opacity 0.35s ease, stroke 0.3s ease, stroke-width 0.3s ease';
      edgesLayer.appendChild(line);

      // Relationship pill label at midpoint (shown when edge is lit!)
      const mx = (u.x + v.x) / 2;
      const my = (u.y + v.y) / 2 - 7;
      const lblGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      lblGroup.setAttribute('opacity', '0');
      lblGroup.style.transition = 'opacity 0.35s ease';
      const w = Math.max(54, pred.length * 5.6 + 10);
      const pill = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      pill.setAttribute('x', (mx - w / 2).toFixed(1));
      pill.setAttribute('y', (my - 9).toFixed(1));
      pill.setAttribute('width', w.toFixed(1));
      pill.setAttribute('height', '15');
      pill.setAttribute('rx', '4');
      pill.setAttribute('fill', '#ffffff');
      pill.setAttribute('stroke', COLORS[u.type]);
      pill.setAttribute('stroke-width', '1');
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', mx.toFixed(1));
      txt.setAttribute('y', (my + 1.5).toFixed(1));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('fill', '#0f172a');
      txt.setAttribute('font-size', '8.5');
      txt.setAttribute('font-weight', '700');
      txt.textContent = pred;
      lblGroup.appendChild(pill);
      lblGroup.appendChild(txt);
      pulsesLayer.appendChild(lblGroup);

      return { el: line, lbl: lblGroup, pill, lblTxt: txt, mx, key: `${a}->${b}`, u, v, pred, lit: false };
    });

    const nodeEls = NODES.map((n) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.style.transition = 'opacity 0.35s ease';
      const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      halo.setAttribute('cx', n.x); halo.setAttribute('cy', n.y);
      halo.setAttribute('r', '13'); halo.setAttribute('fill', COLORS[n.type]);
      halo.setAttribute('opacity', '0');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', n.x); dot.setAttribute('cy', n.y);
      dot.setAttribute('r', '7.5'); dot.setAttribute('fill', '#ffffff');
      dot.setAttribute('stroke', COLORS[n.type]); dot.setAttribute('stroke-width', '2');
      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', n.x); txt.setAttribute('y', n.y + 19);
      txt.setAttribute('text-anchor', 'middle'); txt.setAttribute('fill', '#334155');
      txt.setAttribute('font-size', '9.5'); txt.textContent = n.label;
      g.appendChild(halo); g.appendChild(dot); g.appendChild(txt);
      nodesLayer.appendChild(g);
      return { n, g, halo, dot, txt, lit: false };
    });

    const packetPool = Array.from({ length: 8 }, () => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', '4'); c.setAttribute('fill', '#0f172a'); c.setAttribute('opacity', '0');
      pulsesLayer.appendChild(c);
      return c;
    });

    let currentMode = 'sydney';
    let currentReversePulse = true;
    let cascadeStartMs = performance.now();
    let lastStageRendered = -1;

    function applyHopStage(mode, stageIdx) {
      const sp = SPOTLIGHTS[mode] || SPOTLIGHTS.all;
      const isAll = !sp.hops;

      const litNodeSet = new Set();
      const litEdgeSet = new Set();
      if (!isAll) {
        const maxHop = Math.min(stageIdx, sp.hops.length - 1);
        for (let h = 0; h <= maxHop; h++) {
          for (const nid of sp.hops[h].nodes) litNodeSet.add(nid);
          for (const eid of sp.hops[h].edges) litEdgeSet.add(eid);
        }
      }

      for (const item of edgeEls) {
        const lit = !isAll && litEdgeSet.has(item.key);
        item.lit = lit;
        item.el.setAttribute('stroke', lit ? COLORS[item.u.type] : '#64748b');
        item.el.setAttribute('stroke-width', lit ? '2.8' : '1.5');
        // Keep background graph clearly readable (0.24) instead of pitch-black!
        item.el.setAttribute('opacity', isAll ? '0.62' : (lit ? '1' : '0.24'));
        const samplePred = ['treasury->travel_pol', 'travel_pol->tier1', 'tier1->sydney', 'spend_250k->cfo'].includes(item.key);
        const badge = (lit && sp.provEdges && sp.provEdges[item.key]) ? ` ${sp.provEdges[item.key]}` : '';
        const textVal = item.pred + badge;
        item.lblTxt.textContent = textVal;
        const bw = Math.max(54, textVal.length * 5.6 + 10);
        item.pill.setAttribute('width', bw.toFixed(1));
        item.pill.setAttribute('x', (item.mx - bw / 2).toFixed(1));
        item.pill.setAttribute('stroke', badge ? '#b45309' : COLORS[item.u.type]);
        item.lblTxt.setAttribute('fill', badge ? '#b45309' : '#0f172a');
        item.lbl.setAttribute('opacity', lit ? '1' : (isAll && samplePred ? '0.88' : '0'));
      }

      for (const item of nodeEls) {
        const lit = !isAll && litNodeSet.has(item.n.id);
        item.lit = lit;
        item.g.setAttribute('opacity', isAll ? '1' : (lit ? '1' : '0.32'));
        item.dot.setAttribute('r', lit ? '9' : '7.5');
        item.dot.setAttribute('stroke-width', lit ? '2.8' : '1.8');
        if (!lit) item.halo.setAttribute('opacity', '0');
        item.txt.setAttribute('fill', lit ? '#0f172a' : '#334155');
        item.txt.setAttribute('font-weight', lit ? '800' : '500');
      }

      const chunksReady = isAll ? false : (stageIdx >= (sp.hops.length - 1));
      document.getElementById('a4-chunk-1').setAttribute('opacity', chunksReady ? '1' : '0.35');
      document.getElementById('a4-chunk-2').setAttribute('opacity', chunksReady ? '1' : '0.35');
    }

    window.setAct4Spotlight = function (mode) {
      currentMode = mode;
      const sp = SPOTLIGHTS[mode] || SPOTLIGHTS.all;
      currentReversePulse = Boolean(sp.reversePulse);
      cascadeStartMs = performance.now();
      lastStageRendered = -1;

      document.getElementById('a4-nl-text').textContent = sp.nl[0];
      document.getElementById('a4-nl-text2').textContent = sp.nl[1];
      document.getElementById('a4-gql-l1').textContent = sp.gql[0];
      document.getElementById('a4-gql-l2').textContent = sp.gql[1];
      document.getElementById('a4-gql-l3').textContent = sp.gql[2];
      document.getElementById('a4-ch1-title').textContent = sp.ch1[0];
      document.getElementById('a4-ch1-id').textContent = sp.ch1[1];
      document.getElementById('a4-ch1-l1').textContent = sp.ch1[2];
      document.getElementById('a4-ch1-l2').textContent = sp.ch1[3];
      document.getElementById('a4-ch2-title').textContent = sp.ch2[0];
      document.getElementById('a4-ch2-id').textContent = sp.ch2[1];
      document.getElementById('a4-ch2-l1').textContent = sp.ch2[2];
      document.getElementById('a4-ch2-l2').textContent = sp.ch2[3];

      for (const k of ['all', 'sydney', 'approvals', 'security']) {
        const b = document.getElementById(`a4-q-${k}`);
        if (b) {
          b.style.borderColor = k === mode ? '#0f172a' : '';
          b.style.color = k === mode ? '#0f172a' : '';
        }
      }
      applyHopStage(mode, 0);
    };

    // Start directly on Sydney so the audience immediately sees anchor -> hop 1 -> hop 2 cascade!
    window.setAct4Spotlight('all');
    let phaseClock = 0;

    startLoop('act4', 4000, () => {
      phaseClock = (phaseClock + 0.012) % 1;
      const elapsed = performance.now() - cascadeStartMs;
      // Progressive cascade: 0ms -> hop 0 (anchor), 650ms -> hop 1, 1300ms -> hop 2 + chunks!
      const stage = elapsed < 650 ? 0 : elapsed < 1300 ? 1 : 2;
      if (stage !== lastStageRendered) {
        lastStageRendered = stage;
        applyHopStage(currentMode, stage);
      }

      const litEdges = edgeEls.filter((e) => e.lit);
      const pulseWave = 0.5 + 0.5 * Math.sin(phaseClock * Math.PI * 2);

      for (const item of nodeEls) {
        if (item.lit) {
          item.halo.setAttribute('r', (12 + pulseWave * 5).toFixed(1));
          item.halo.setAttribute('opacity', (0.14 + pulseWave * 0.22).toFixed(2));
        }
      }
      for (let i = 0; i < packetPool.length; i++) {
        const pkt = packetPool[i];
        if (i < litEdges.length) {
          const e = litEdges[i];
          const p = ease((phaseClock + i * 0.14) % 1);
          const from = currentReversePulse ? e.v : e.u;
          const to = currentReversePulse ? e.u : e.v;
          pkt.setAttribute('cx', lerp(from.x, to.x, p).toFixed(1));
          pkt.setAttribute('cy', lerp(from.y, to.y, p).toFixed(1));
          pkt.setAttribute('opacity', '0.95');
        } else {
          pkt.setAttribute('opacity', '0');
        }
      }
    }, true);
  }

  // =========================================================================
  // ACT 5: Clean Single-Pipeline Interactive User A / User B Toggle
  // =========================================================================
  function mountAct5() {
    const host = document.getElementById('act5-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell">
        <div style="display:grid; grid-template-columns:minmax(260px, 1fr) auto; gap:20px; align-items:start;">
          <div>
            <div class="slide-kicker">6 · Per-User Security Trimming <span class="pill amber" style="font-size:10px;padding:1px 7px;margin-left:6px;vertical-align:middle;">PUBLIC PREVIEW</span></div>
            <h2 class="slide-title">How Per-User Security Trimming Works in a Prompt Agent</h2>
            <p class="slide-sub">Toggle between <strong>User A</strong> and <strong>User B</strong> to see how the <em>exact same</em> Foundry Prompt Agent and MCP Knowledge Base return different SharePoint results based solely on the caller's Entra token.</p>
          </div>
          <div class="segmented" style="margin-left:auto;">
            <button id="a5-btn-A" class="active" onclick="setAct5User('A')">User A · Executive (Full Access)</button>
            <button id="a5-btn-B" onclick="setAct5User('B')">User B · Employee (All-Staff Only)</button>
          </div>
        </div>

        <div class="diagram-stage">
          <svg viewBox="0 0 1280 410" xmlns="http://www.w3.org/2000/svg">
            <!-- 1. CALLER -->
            <rect id="a5-caller-box" x="24" y="102" width="214" height="206" rx="14" fill="#ffffff" stroke="#15803d" stroke-width="2" style="transition:stroke 0.35s ease;"/>
            <text id="a5-caller-role" x="131" y="136" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="800">USER A · EXECUTIVE</text>
            <text id="a5-caller-name" x="131" y="164" text-anchor="middle" fill="#0f172a" font-size="15" font-weight="800">Deal-Team Member</text>
            <rect id="a5-jwt-pill" x="44" y="182" width="174" height="30" rx="7" fill="rgba(21,128,61,0.14)" stroke="#15803d"/>
            <text id="a5-jwt-txt" x="131" y="201" text-anchor="middle" fill="#15803d" font-size="11" font-weight="700">🔑 Executive Entra JWT</text>
            <text x="131" y="242" text-anchor="middle" fill="#475569" font-size="11.5">"What are our 2027</text>
            <text x="131" y="260" text-anchor="middle" fill="#475569" font-size="11.5">benefits &amp; Project</text>
            <text x="131" y="278" text-anchor="middle" fill="#475569" font-size="11.5">Meridian details?"</text>

            <!-- Line 1 -> 2 -->
            <line id="a5-l1" x1="238" y1="205" x2="314" y2="205" stroke="#15803d" stroke-width="2.6" class="flow-line"/>

            <!-- 2. SINGLE FOUNDRY PROMPT AGENT + MCP -->
            <rect x="318" y="84" width="250" height="242" rx="14" fill="#ffffff" stroke="#6d28d9" stroke-width="2"/>
            <text x="443" y="114" text-anchor="middle" fill="#6d28d9" font-size="11.5" font-weight="800">ONE FOUNDRY PROMPT AGENT</text>
            <text x="443" y="140" text-anchor="middle" fill="#0f172a" font-size="14.5" font-weight="800">contoso-enterprise-assistant</text>
            <text x="443" y="162" text-anchor="middle" fill="#2563eb" font-size="12" font-weight="700">Model: gpt-5.6-luna (v1)</text>

            <rect x="340" y="182" width="206" height="62" rx="9" fill="#f1f5f9" stroke="#94a3b8"/>
            <text x="443" y="206" text-anchor="middle" fill="#0f172a" font-size="11.5" font-weight="700">MCP: knowledge_base_retrieve</text>
            <text x="443" y="228" text-anchor="middle" fill="#b45309" font-family="monospace" font-size="10">x-ms-query-source-auth</text>

            <text id="a5-token-pass" x="443" y="276" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="700">Forwards User A's JWT live</text>
            <text x="443" y="298" text-anchor="middle" fill="#64748b" font-size="11">Zero custom ACL code in agent</text>

            <!-- Lines 2 -> 3 (split to the 2 SharePoint docs) -->
            <path d="M 568 175 C 605 175, 605 130, 646 130" fill="none" stroke="#15803d" stroke-width="2.5" class="flow-line"/>
            <path id="a5-l-meridian-in" d="M 568 235 C 605 235, 605 280, 646 280" fill="none" stroke="#15803d" stroke-width="2.5" class="flow-line"/>

            <!-- 3. SHAREPOINT SITE (LIVE COPILOT RETRIEVAL API) -->
            <rect x="650" y="34" width="302" height="342" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.8"/>
            <text x="801" y="64" text-anchor="middle" fill="#0f172a" font-size="12" font-weight="800">SHAREPOINT (COPILOT RETRIEVAL API)</text>
            <text x="801" y="84" text-anchor="middle" fill="#475569" font-size="11">Evaluates live SharePoint ACLs + Purview labels</text>

            <!-- Doc 1: Public (always allowed) -->
            <rect x="672" y="102" width="258" height="106" rx="10" fill="#f1f5f9" stroke="#15803d" stroke-width="1.8"/>
            <text x="688" y="128" fill="#0f172a" font-size="12" font-weight="700">📄 2027_Employee_Benefits.docx</text>
            <text x="688" y="150" fill="#475569" font-size="11">ACL: All Contoso Employees</text>
            <rect x="688" y="166" width="226" height="28" rx="6" fill="rgba(21,128,61,0.14)"/>
            <text x="801" y="184" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="800">🔓 ALLOWED → Returned to Agent</text>

            <!-- Doc 2: Restricted (flips green <-> red!) -->
            <rect id="a5-doc2-box" x="672" y="232" width="258" height="120" rx="10" fill="#f1f5f9" stroke="#15803d" stroke-width="1.8" style="transition:stroke 0.35s ease, fill 0.35s ease;"/>
            <text x="688" y="258" fill="#0f172a" font-size="12" font-weight="700">📄 CONFIDENTIAL_Project_Meridian.docx</text>
            <text x="688" y="280" fill="#475569" font-size="11">ACL: Inheritance Broken · Executive Only</text>
            <rect id="a5-doc2-badge" x="688" y="298" width="226" height="36" rx="6" fill="rgba(21,128,61,0.14)"/>
            <text id="a5-doc2-status" x="801" y="320" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="800">🔓 ALLOWED → Returned to Agent</text>

            <!-- Lines 3 -> 4 -->
            <path d="M 952 155 C 986 155, 986 175, 1018 175" fill="none" stroke="#15803d" stroke-width="2.5" class="flow-line"/>
            <path id="a5-l-meridian-out" d="M 952 292 C 986 292, 986 245, 1018 245" fill="none" stroke="#15803d" stroke-width="2.5" class="flow-line"/>
            <g id="a5-block-x" opacity="0" style="transition:opacity 0.3s ease;">
              <circle cx="985" cy="272" r="14" fill="#f1f5f9" stroke="#dc2626" stroke-width="2"/>
              <text x="985" y="277" text-anchor="middle" fill="#dc2626" font-size="13" font-weight="800">✕</text>
            </g>

            <!-- 4. AGENT RESPONSE -->
            <rect id="a5-resp-box" x="1022" y="84" width="236" height="242" rx="14" fill="#ffffff" stroke="#15803d" stroke-width="2" style="transition:stroke 0.35s ease;"/>
            <text id="a5-resp-hdr" x="1140" y="114" text-anchor="middle" fill="#15803d" font-size="11.5" font-weight="800">USER A RESPONSE</text>
            <text id="a5-resp-ctx" x="1140" y="136" text-anchor="middle" fill="#475569" font-size="11">2 SharePoint docs in LLM context</text>

            <rect x="1038" y="154" width="204" height="58" rx="8" fill="#f1f5f9" stroke="#cbd5e1"/>
            <text x="1050" y="176" fill="#15803d" font-size="11" font-weight="800">✓ 2027 Employee Benefits</text>
            <text x="1050" y="196" fill="#1e293b" font-size="11">USD $2,400 wellness stipend</text>

            <rect id="a5-resp-m-box" x="1038" y="226" width="204" height="82" rx="8" fill="#f1f5f9" stroke="#15803d"/>
            <text id="a5-resp-m-hdr" x="1050" y="248" fill="#15803d" font-size="11" font-weight="800">✓ Project Meridian</text>
            <text id="a5-resp-m-l1" x="1050" y="268" fill="#1e293b" font-size="11">$420M Northstar acquisition</text>
            <text id="a5-resp-m-l2" x="1050" y="286" fill="#1e293b" font-size="11">$18.5M exec retention pool</text>
          </svg>
        </div>

        <div class="slide-points">
          <div class="point-box"><strong>1. One Agent, Zero ACL Code</strong><span>Both users call the exact same Foundry Prompt Agent version — permissions are never hardcoded in prompts.</span></div>
          <div class="point-box"><strong>2. Pre-LLM Trimming</strong><span>SharePoint drops restricted files <em>before</em> the MCP tool responds — unauthorized text never enters the LLM context.</span></div>
          <div class="point-box"><strong>3. Live Demo Next</strong><span>Click <strong>Live Demo</strong> to sign in User A + User B and fire this exact prompt side-by-side!</span></div>
        </div>
      </div>
    `;

    window.setAct5User = function (who) {
      const isA = who === 'A';
      document.getElementById('a5-btn-A').classList.toggle('active', isA);
      document.getElementById('a5-btn-B').classList.toggle('active', !isA);

      const accent = isA ? '#15803d' : '#b45309';
      document.getElementById('a5-caller-box').setAttribute('stroke', accent);
      document.getElementById('a5-caller-role').setAttribute('fill', accent);
      document.getElementById('a5-caller-role').textContent = isA ? 'USER A · EXECUTIVE' : 'USER B · EMPLOYEE';
      document.getElementById('a5-caller-name').textContent = isA ? 'Deal-Team Member' : 'All-Staff Employee';
      document.getElementById('a5-jwt-pill').setAttribute('stroke', accent);
      document.getElementById('a5-jwt-pill').setAttribute('fill', isA ? 'rgba(21,128,61,0.14)' : 'rgba(180,83,9,0.14)');
      document.getElementById('a5-jwt-txt').setAttribute('fill', accent);
      document.getElementById('a5-jwt-txt').textContent = isA ? '🔑 Executive Entra JWT' : '🔑 Employee Entra JWT';
      document.getElementById('a5-l1').setAttribute('stroke', accent);
      document.getElementById('a5-token-pass').setAttribute('fill', accent);
      document.getElementById('a5-token-pass').textContent = isA ? "Forwards User A's JWT live" : "Forwards User B's JWT live";

      // Restricted doc flips cleanly between green ALLOWED and red BLOCKED
      const mCol = isA ? '#15803d' : '#dc2626';
      document.getElementById('a5-l-meridian-in').setAttribute('stroke', mCol);
      document.getElementById('a5-l-meridian-out').setAttribute('stroke', mCol);
      document.getElementById('a5-l-meridian-out').setAttribute('opacity', isA ? '1' : '0.35');
      document.getElementById('a5-block-x').setAttribute('opacity', isA ? '0' : '1');
      document.getElementById('a5-doc2-box').setAttribute('stroke', mCol);
      document.getElementById('a5-doc2-box').setAttribute('fill', isA ? '#f1f5f9' : 'rgba(220,38,38,0.08)');
      document.getElementById('a5-doc2-badge').setAttribute('fill', isA ? 'rgba(21,128,61,0.14)' : 'rgba(220,38,38,0.16)');
      document.getElementById('a5-doc2-status').setAttribute('fill', mCol);
      document.getElementById('a5-doc2-status').textContent = isA ? '🔓 ALLOWED → Returned to Agent' : '🔒 ACL TRIMMED — Dropped by SP';

      // Answer card
      document.getElementById('a5-resp-box').setAttribute('stroke', accent);
      document.getElementById('a5-resp-hdr').setAttribute('fill', accent);
      document.getElementById('a5-resp-hdr').textContent = isA ? 'USER A RESPONSE' : 'USER B RESPONSE';
      document.getElementById('a5-resp-ctx').textContent = isA ? '2 SharePoint docs in LLM context' : '1 SharePoint doc in LLM context';
      document.getElementById('a5-resp-m-box').setAttribute('stroke', mCol);
      document.getElementById('a5-resp-m-hdr').setAttribute('fill', mCol);
      document.getElementById('a5-resp-m-hdr').textContent = isA ? '✓ Project Meridian' : '✕ Project Meridian';
      document.getElementById('a5-resp-m-l1').textContent = isA ? '$420M Northstar acquisition' : '"No accessible information';
      document.getElementById('a5-resp-m-l2').textContent = isA ? '$18.5M exec retention pool' : 'found on Project Meridian."';
    };

    window.setAct5User('A');
  }

  // =========================================================================
  // ACT 4B: Standalone Topic Graph (Ranked Pool -> Centroid Buckets & Drop-Off Gate -> Diversified Top-6)
  // =========================================================================
  function mountAct4b() {
    const host = document.getElementById('act4b-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell">
        <div style="display:grid; grid-template-columns:minmax(260px, 1fr) auto; gap:20px; align-items:start;">
          <div>
            <div class="slide-kicker">5 · Topic Graph <span class="pill amber" style="font-size:10px;padding:1px 7px;margin-left:6px;vertical-align:middle;">PUBLIC PREVIEW</span></div>
            <h2 class="slide-title">How Topic Graphs Diversify Retrieval Across Themes</h2>
            <p class="slide-sub">Standard vector search often returns multiple chunks from the same topic. A Topic Graph groups candidates by topic centroids and spreads results across themes — no ontology needed.</p>
          </div>
          <div class="segmented" style="margin-left:auto;">
            <button id="tg-btn-none" onclick="setTopicGraphDemo('none')">Standard Vector (none)</button>
            <button id="tg-btn-balanced" class="active" onclick="setTopicGraphDemo('balanced')">Balanced (drop-off 0.2)</button>
            <button id="tg-btn-diverse" onclick="setTopicGraphDemo('diverse')">Diverse (drop-off 0.6)</button>
          </div>
        </div>

        <div class="diagram-stage">
          <svg viewBox="0 0 1280 430" xmlns="http://www.w3.org/2000/svg">
            <!-- COLUMN 1: RAW OVERSAMPLED VECTOR POOL (SHOWING TUNNEL VISION) -->
            <rect x="14" y="14" width="330" height="402" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="32" y="40" fill="#0f172a" font-size="11.5" font-weight="800">1. OVERSAMPLED VECTOR POOL (1,000)</text>
            <text x="32" y="58" fill="#475569" font-size="10.5">Sorted by raw cosine similarity — notice top 6 are ALL blue!</text>
            <g id="tg-pool-list"></g>

            <!-- Arrow 1 -> 2 -->
            <line x1="346" y1="215" x2="374" y2="215" stroke="#64748b" stroke-width="2.5"/>
            <polygon points="378,215 369,210 369,220" fill="#64748b"/>

            <!-- COLUMN 2: 4 TOPIC CENTROID BUCKETS + DROP-OFF THRESHOLD -->
            <rect x="380" y="14" width="510" height="402" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="398" y="40" fill="#0f172a" font-size="11.5" font-weight="800">2. BUCKET BY TOPIC CENTROIDS + ROUND-ROBIN GATE</text>
            <text id="tg-gate-caption" x="398" y="58" fill="#15803d" font-size="11" font-weight="700">Balanced (0.2): admits other topics within 20% of leader (≥ 0.73)</text>

            <!-- 4 Horizontal Bucket Bars with clear score meter & drop-off threshold line -->
            <g id="tg-buckets"></g>

            <!-- Vertical Drop-Off Threshold Line -->
            <line id="tg-cutoff-line" x1="720" y1="74" x2="720" y2="338" stroke="#b45309" stroke-width="2" stroke-dasharray="5 4"/>
            <text id="tg-cutoff-lbl" x="720" y="356" text-anchor="middle" fill="#b45309" font-size="10.5" font-weight="800">Drop-off Gate (≥ 0.73)</text>

            <rect x="398" y="368" width="474" height="36" rx="7" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="412" y="390" fill="#475569" font-family="monospace" font-size="10.5" id="tg-json-bar">"topicGraph": { "kind": "balanced", "minDiversityPoolSize": 1000 }</text>

            <!-- Arrow 2 -> 3 -->
            <line x1="892" y1="215" x2="920" y2="215" stroke="#15803d" stroke-width="2.5"/>
            <polygon points="924,215 915,210 915,220" fill="#15803d"/>

            <!-- COLUMN 3: FINAL TOP-6 RETURNED TO AGENT -->
            <rect x="926" y="14" width="340" height="402" rx="12" fill="#ffffff" stroke="#cbd5e1"/>
            <text x="944" y="40" fill="#0f172a" font-size="11.5" font-weight="800">3. FINAL TOP-6 SENT TO AGENT</text>
            <text id="tg-out-summary" x="944" y="58" fill="#15803d" font-size="11" font-weight="700">3 distinct themes represented</text>
            <g id="tg-out-list"></g>

            <!-- Theme Coverage Meter Bar -->
            <text x="944" y="366" fill="#475569" font-size="10.5" font-weight="700">THEME COVERAGE IN TOP-6:</text>
            <g id="tg-coverage-bar"></g>
          </svg>
        </div>

        <div class="slide-points">
          <div class="point-box"><strong>Why Centroids + Cosine Similarity?</strong><span>Plain cosine top-<code>k</code> crowds onto one dense cluster. A regular companion index (<code>contoso-topics</code>) stores 1 center-point vector (<code>object_vector</code>) per theme in the same embedding space — Foundry IQ uses cosine similarity to bucket candidates to their nearest centroid, then picks across themes (no <code>topic_id</code> needed on chunks).</span></div>
          <div class="point-box"><strong>Balanced vs. Diverse Sampling</strong><span><code>balanced</code> interleaves topic-sampled hits with top matches (drop-off 0.2); <code>diverse</code> spreads wider. Note: doc-level ACLs not supported in preview.</span></div>
          <div class="point-box"><strong>Bridge to Entity Graph</strong><span>Use Topic Graphs first to discover themes in an unfamiliar corpus, then draft a JSON-LD ontology for Entity Graphs.</span></div>
        </div>
      </div>
    `;

    const POOL = [
      { id: 't1', topic: 'Travel', col: '#2563eb', title: 'Travel · Airfare & Business Class', score: 0.91 },
      { id: 't2', topic: 'Travel', col: '#2563eb', title: 'Travel · Tier 1 Sydney Hotel Cap', score: 0.89 },
      { id: 't3', topic: 'Travel', col: '#2563eb', title: 'Travel · Daily Meal Per Diem', score: 0.88 },
      { id: 't4', topic: 'Travel', col: '#2563eb', title: 'Travel · Rail & Ground Transport', score: 0.86 },
      { id: 't5', topic: 'Travel', col: '#2563eb', title: 'Travel · Itemized Receipts >$25', score: 0.85 },
      { id: 't6', topic: 'Travel', col: '#2563eb', title: 'Travel · Expense Anomaly Audits', score: 0.84 },
      { id: 'h1', topic: 'Hybrid', col: '#6d28d9', title: 'Hybrid · Tue–Thu Hub & WFA', score: 0.81 },
      { id: 'h2', topic: 'Hybrid', col: '#6d28d9', title: 'Hybrid · Home Office $1,500 Stipend', score: 0.76 },
      { id: 's1', topic: 'Security', col: '#15803d', title: 'Security · Purview Sensitivity Labels', score: 0.78 },
      { id: 's2', topic: 'Security', col: '#15803d', title: 'Security · FIDO2 MFA & Intune MDM', score: 0.74 },
      { id: 'r1', topic: 'SRE', col: '#b45309', title: 'SRE · SEV-0 5-Min SLA & Bridge', score: 0.68 },
    ];

    const BUCKETS = [
      { name: 'Topic A · Travel & Expense ★', col: '#2563eb', best: 0.91, count: '6 top hits' },
      { name: 'Topic B · Hybrid & People ★', col: '#6d28d9', best: 0.81, count: '2 hits' },
      { name: 'Topic C · Security & Purview ★', col: '#15803d', best: 0.78, count: '2 hits' },
      { name: 'Topic D · SRE & Incidents ★', col: '#b45309', best: 0.68, count: '1 hit' },
    ];

    const MODES = {
      none: {
        caption: 'Standard Vector (none): takes raw top 6 — all 6 come from Topic A!',
        cutoffX: 860,
        cutoffLbl: 'No Diversity Sampling',
        minScore: 0.92,
        json: '"topicGraph": { "kind": "none" }',
        summary: '1 theme only (100% Travel — tunnel vision)',
        picks: ['t1', 't2', 't3', 't4', 't5', 't6'],
      },
      balanced: {
        caption: 'Balanced (drop-off 0.2): admits topics within 20% of leader (≥ 0.73)',
        cutoffX: 690,
        cutoffLbl: 'Balanced Gate (≥ 0.73)',
        minScore: 0.73,
        json: '"topicGraph": { "kind": "balanced", "minDiversityPoolSize": 1000 }',
        summary: '3 themes represented (Travel, Hybrid, Security)',
        picks: ['t1', 'h1', 's1', 't2', 'h2', 's2'],
      },
      diverse: {
        caption: 'Diverse (drop-off 0.6): widens gate so ALL 4 themes contribute round-robin',
        cutoffX: 540,
        cutoffLbl: 'Diverse Gate (≥ 0.36)',
        minScore: 0.36,
        json: '"topicGraph": { "kind": "diverse", "diversityFactor": 0.6 }',
        summary: 'All 4 themes represented (broad executive view)',
        picks: ['t1', 'h1', 's1', 'r1', 't2', 'h2'],
      },
    };

    const poolMap = Object.fromEntries(POOL.map((x) => [x.id, x]));

    window.setTopicGraphDemo = function (mode) {
      const m = MODES[mode] || MODES.balanced;
      for (const k of ['none', 'balanced', 'diverse']) {
        const b = document.getElementById(`tg-btn-${k}`);
        if (b) b.classList.toggle('active', k === mode);
      }

      const pickSet = new Set(m.picks);

      // Render Column 1: Pool
      document.getElementById('tg-pool-list').innerHTML = POOL.map((item, idx) => {
        const y = 72 + idx * 30;
        const hit = pickSet.has(item.id);
        return `
          <rect x="28" y="${y}" width="302" height="25" rx="5" fill="${hit ? '#f1f5f9' : '#f8fafc'}" stroke="${hit ? item.col : '#cbd5e1'}" opacity="${hit ? 1 : 0.42}"/>
          <rect x="28" y="${y}" width="5" height="25" rx="2" fill="${item.col}" opacity="${hit ? 1 : 0.4}"/>
          <text x="42" y="${y + 16}" fill="${hit ? '#0f172a' : '#64748b'}" font-size="10.5" font-weight="${hit ? 700 : 400}">${item.title}</text>
          <text x="320" y="${y + 16}" text-anchor="end" fill="${hit ? item.col : '#64748b'}" font-family="monospace" font-size="10.5">${item.score.toFixed(2)}</text>
        `;
      }).join('');

      // Render Column 2: 4 Centroid Buckets
      document.getElementById('tg-gate-caption').textContent = m.caption;
      document.getElementById('tg-json-bar').textContent = m.json;
      const line = document.getElementById('tg-cutoff-line');
      const lbl = document.getElementById('tg-cutoff-lbl');
      line.setAttribute('x1', m.cutoffX); line.setAttribute('x2', m.cutoffX);
      line.setAttribute('opacity', mode === 'none' ? '0.2' : '0.95');
      lbl.setAttribute('x', m.cutoffX); lbl.textContent = m.cutoffLbl;

      document.getElementById('tg-buckets').innerHTML = BUCKETS.map((b, idx) => {
        const y = 84 + idx * 66;
        const admitted = mode === 'none' ? (idx === 0) : (b.best >= m.minScore);
        const barW = Math.round(b.best * 440);
        return `
          <g opacity="${admitted ? 1 : 0.28}">
            <text x="398" y="${y}" fill="${b.col}" font-size="11.5" font-weight="800">${b.name}</text>
            <text x="872" y="${y}" text-anchor="end" fill="${admitted ? '#15803d' : '#dc2626'}" font-size="10.5" font-weight="700">${admitted ? '✓ ADMITTED' : '✕ BELOW GATE'}</text>
            <rect x="398" y="${y + 8}" width="474" height="26" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
            <rect x="398" y="${y + 8}" width="${barW}" height="26" rx="6" fill="${b.col}" opacity="0.28"/>
            <text x="410" y="${y + 25}" fill="#0f172a" font-family="monospace" font-size="11" font-weight="700">Best chunk score: ${b.best.toFixed(2)} (${b.count})</text>
          </g>
        `;
      }).join('');

      // Render Column 3: Final Top-6
      document.getElementById('tg-out-summary').textContent = m.summary;
      document.getElementById('tg-out-list').innerHTML = m.picks.map((id, idx) => {
        const item = poolMap[id];
        const y = 74 + idx * 45;
        return `
          <rect x="942" y="${y}" width="308" height="37" rx="7" fill="#f1f5f9" stroke="${item.col}"/>
          <rect x="942" y="${y}" width="6" height="37" rx="3" fill="${item.col}"/>
          <text x="958" y="${y + 23}" fill="#0f172a" font-size="11.5" font-weight="700">#${idx + 1}  ${item.title}</text>
          <text x="1238" y="${y + 23}" text-anchor="end" fill="${item.col}" font-family="monospace" font-size="11">${item.score.toFixed(2)}</text>
        `;
      }).join('');

      // Render Theme Coverage Color Bar (6 segments)
      document.getElementById('tg-coverage-bar').innerHTML = m.picks.map((id, idx) => {
        const item = poolMap[id];
        return `<rect x="${942 + idx * 52}" y="376" width="48" height="20" rx="4" fill="${item.col}"/>`;
      }).join('');
    };

    window.setTopicGraphDemo('balanced');
  }

  // =========================================================================
  // ACT 6: Scaling Foundry IQ — Polished Dedicated (R x P) vs Serverless SKU
  // =========================================================================
  function mountAct6() {
    const host = document.getElementById('act6-story');
    if (!host) return;
    host.innerHTML = `
      <div class="slide-shell" style="gap:16px;">
        <div>
          <div class="slide-kicker">7 · Scaling &amp; Pricing Models</div>
          <h2 class="slide-title">How to Scale Foundry IQ: Dedicated vs. Serverless</h2>
          <p class="slide-sub">Use <strong>Dedicated</strong> (Replicas × Partitions) for steady traffic, predictable latency, and private networking. Use <strong>Serverless</strong> (CU/h + GB/mo) for bursty, variable, or multitenant workloads with zero capacity planning.</p>
        </div>

        <div class="grid-2" style="flex:1; align-items:stretch;">
          <!-- LEFT: DEDICATED MODEL -->
          <div class="card" style="margin-bottom:0; background:#f8fafc; display:flex; flex-direction:column; gap:14px;">
            <div class="row" style="justify-content:space-between;">
              <div>
                <h3 style="margin:0; color:#2563eb; font-size:16px;">Dedicated · Provisioned Capacity</h3>
                <div class="muted" style="font-size:12px;">Billed hourly by <strong>Search Units (SU = Replicas × Partitions)</strong></div>
              </div>
              <span id="sc-su-pill" class="pill accent" style="font-size:13px; font-weight:800;">6 SUs (3R × 2P)</span>
            </div>

            <!-- Clean Control Strip -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; background:#ffffff; border:1px solid #cbd5e1; border-radius:10px; padding:10px 14px;">
              <div>
                <div class="row" style="justify-content:space-between; margin-bottom:4px;">
                  <span style="font-size:12px; font-weight:700; color:#2563eb;">Replicas (QPS &amp; HA)</span>
                  <strong id="sc-r-val" style="font-size:13px; color:#0f172a;">3</strong>
                </div>
                <input id="sc-r" type="range" min="1" max="6" value="3" style="width:100%; accent-color:#2563eb;" oninput="renderScaleGrid()" />
              </div>
              <div>
                <div class="row" style="justify-content:space-between; margin-bottom:4px;">
                  <span style="font-size:12px; font-weight:700; color:#6d28d9;">Partitions (Storage &amp; Shards)</span>
                  <strong id="sc-p-val" style="font-size:13px; color:#0f172a;">2</strong>
                </div>
                <input id="sc-p" type="range" min="1" max="4" value="2" style="width:100%; accent-color:#6d28d9;" oninput="renderScaleGrid()" />
              </div>
            </div>

            <!-- Polished Dedicated Topology SVG -->
            <svg id="sc-grid-svg" viewBox="0 0 600 260" width="100%" style="display:block; background:#ffffff; border:1px solid #cbd5e1; border-radius:10px; flex:1;"></svg>

            <!-- Live Readout Badges -->
            <div style="display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px;">
              <div class="stage" style="padding:10px 12px;">
                <div class="metric-label">Availability SLA</div>
                <div id="sc-sla" style="font-size:13px; font-weight:800; color:#15803d; margin-top:3px;">99.9% Read + Write</div>
              </div>
              <div class="stage" style="padding:10px 12px;">
                <div class="metric-label">Query / SP Capacity</div>
                <div id="sc-qps" style="font-size:13px; font-weight:800; color:#2563eb; margin-top:3px;">3× QPS · 3 SP parallel</div>
              </div>
              <div class="stage" style="padding:10px 12px;">
                <div class="metric-label">Storage / Vector RAM</div>
                <div id="sc-store" style="font-size:13px; font-weight:800; color:#6d28d9; margin-top:3px;">2× Shards &amp; Indexing</div>
              </div>
            </div>
          </div>

          <!-- RIGHT: SERVERLESS MODEL -->
          <div class="card" style="margin-bottom:0; background:#f8fafc; display:flex; flex-direction:column; gap:14px;">
            <div class="row" style="justify-content:space-between;">
              <div>
                <h3 style="margin:0; color:#15803d; font-size:16px;">Serverless · Consumption-Based</h3>
                <div class="muted" style="font-size:12px;">Zero replicas, partitions, or SUs — auto-scales compute &amp; storage</div>
              </div>
              <span class="pill green" style="font-size:12px; font-weight:800;">Lifetime Read/Write SLA</span>
            </div>

            <!-- Clean Billing Strip -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; background:#ffffff; border:1px solid #cbd5e1; border-radius:10px; padding:10px 14px;">
              <div>
                <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.06em; color:#475569;">Compute Meter</div>
                <div style="font-size:13px; font-weight:800; color:#15803d; margin-top:2px;">CU / hour <span class="muted" style="font-weight:400;">(queries + indexing)</span></div>
              </div>
              <div>
                <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.06em; color:#475569;">Storage Meter</div>
                <div style="font-size:13px; font-weight:800; color:#0f172a; margin-top:2px;">GB / month <span class="muted" style="font-weight:400;">(indexed data)</span></div>
              </div>
            </div>

            <!-- Polished Serverless vs Dedicated Demand Curve SVG -->
            <svg viewBox="0 0 600 260" width="100%" style="display:block; background:#ffffff; border:1px solid #cbd5e1; border-radius:10px; flex:1;">
              <defs>
                <linearGradient id="svlFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#15803d" stop-opacity="0.30"/>
                  <stop offset="100%" stop-color="#15803d" stop-opacity="0.02"/>
                </linearGradient>
              </defs>
              <text x="20" y="26" fill="#475569" font-size="11" font-weight="800">DEMAND CURVE: SERVERLESS CONSUMPTION VS. DEDICATED PEAK PROVISIONING</text>

              <!-- Subtle horizontal gridlines -->
              <line x1="36" y1="64" x2="574" y2="64" stroke="#cbd5e1" stroke-width="1"/>
              <line x1="36" y1="116" x2="574" y2="116" stroke="#cbd5e1" stroke-width="1"/>
              <line x1="36" y1="168" x2="574" y2="168" stroke="#cbd5e1" stroke-width="1"/>
              <line x1="36" y1="216" x2="574" y2="216" stroke="#94a3b8" stroke-width="1.2"/>

              <!-- Dedicated flat ceiling -->
              <line x1="36" y1="64" x2="574" y2="64" stroke="#2563eb" stroke-width="2" stroke-dasharray="7 5"/>
              <rect x="366" y="42" width="208" height="20" rx="4" fill="#f1f5f9" stroke="#2563eb" stroke-width="1"/>
              <text x="470" y="55" text-anchor="middle" fill="#2563eb" font-size="10" font-weight="700">Dedicated: paid 24×7 at peak</text>

              <!-- Smooth bursty Serverless area curve -->
              <path d="M 36 212 L 100 212 C 122 212, 126 98, 152 98 C 178 98, 184 212, 210 212 L 308 212 C 334 212, 344 74, 378 74 C 412 74, 422 212, 448 212 L 574 212 L 574 216 L 36 216 Z" fill="url(#svlFill)"/>
              <path d="M 36 212 L 100 212 C 122 212, 126 98, 152 98 C 178 98, 184 212, 210 212 L 308 212 C 334 212, 344 74, 378 74 C 412 74, 422 212, 448 212 L 574 212" fill="none" stroke="#15803d" stroke-width="2.6"/>

              <!-- Clean non-overlapping labels -->
              <rect x="216" y="182" width="88" height="22" rx="5" fill="#f1f5f9" stroke="#cbd5e1"/>
              <text x="260" y="197" text-anchor="middle" fill="#15803d" font-size="10" font-weight="700">Idle: 0 CU/h</text>

              <rect x="328" y="114" width="100" height="22" rx="5" fill="#f1f5f9" stroke="#15803d"/>
              <text x="378" y="129" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="700">Auto-scales up</text>

              <text x="36" y="236" fill="#64748b" font-size="10">00:00</text>
              <text x="152" y="236" text-anchor="middle" fill="#64748b" font-size="10">09:00 Morning spike</text>
              <text x="378" y="236" text-anchor="middle" fill="#64748b" font-size="10">14:00 Batch + Q&amp;A burst</text>
              <text x="574" y="236" text-anchor="end" fill="#64748b" font-size="10">24:00</text>
            </svg>

            <!-- Best Fit vs Trade-offs -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
              <div class="stage" style="padding:10px 12px; border-color:rgba(21,128,61,0.35);">
                <div class="metric-label" style="color:#15803d;">Best For Serverless</div>
                <div class="muted" style="font-size:11.5px; margin-top:3px;">Bursty traffic, dev/test, variable SaaS (0 CU/h after ~10m idle; storage GB/mo still billed + cold start).</div>
              </div>
              <div class="stage" style="padding:10px 12px; border-color:rgba(180,83,9,0.35);">
                <div class="metric-label" style="color:#b45309;">Serverless Constraints</div>
                <div class="muted" style="font-size:11.5px; margin-top:3px;">No migration to/from Dedicated · No outbound Shared Private Links · 1 Remote SP query at a time.</div>
              </div>
            </div>
          </div>
        </div>

        <div class="slide-points">
          <div class="point-box"><strong>Dedicated Tiers at a Glance</strong><span><strong>Basic</strong> (small prod, ≤3R) · <strong>Standard S1–S3</strong> (general purpose) · <strong>S3 HD</strong> (high-density multitenant) · <strong>L1 / L2</strong> (storage-optimized, up to 2 TB/partition).</span></div>
          <div class="point-box"><strong>Scale Replicas vs. Partitions</strong><span>Add <strong>Replicas</strong> for QPS, HA SLA, and Remote SharePoint concurrency. Add <strong>Partitions</strong> for storage, vector RAM, and indexing throughput.</span></div>
          <div class="point-box"><strong>Quantization Saves Partitions</strong><span>Cutting vector RAM by 96% with Binary Quantization (Act 2) lets huge corpora fit on far fewer partitions and smaller SKUs.</span></div>
        </div>
      </div>
    `;

    window.renderScaleGrid = function () {
      const r = Number(document.getElementById('sc-r').value);
      const pCount = Number(document.getElementById('sc-p').value);
      const sus = r * pCount;
      document.getElementById('sc-r-val').textContent = r;
      document.getElementById('sc-p-val').textContent = pCount;
      document.getElementById('sc-su-pill').textContent = `${sus} SU${sus > 1 ? 's' : ''} (${r}R × ${pCount}P)`;
      document.getElementById('sc-qps').textContent = `${r}× QPS · ${r} SP parallel`;
      document.getElementById('sc-store').textContent = `${pCount}× Shard${pCount > 1 ? 's' : ''} & Indexing`;

      const slaEl = document.getElementById('sc-sla');
      if (r >= 3) { slaEl.textContent = '99.9% Read + Write'; slaEl.style.color = '#15803d'; }
      else if (r === 2) { slaEl.textContent = '99.9% Read Only'; slaEl.style.color = '#b45309'; }
      else { slaEl.textContent = 'No HA SLA (1R)'; slaEl.style.color = '#dc2626'; }

      const svg = document.getElementById('sc-grid-svg');
      const gridLeft = 96;
      const gridRight = 576;
      const gridW = gridRight - gridLeft;
      const gapX = 10;
      const cellW = Math.floor((gridW - gapX * (r - 1)) / r);
      const startY = 82;
      const availH = 162;
      const gapY = 10;
      const cellH = Math.min(38, Math.floor((availH - gapY * (pCount - 1)) / pCount));

      // Top Load Balancer fanning queries to each Replica column
      let html = `
        <rect x="${gridLeft}" y="14" width="${gridW}" height="28" rx="6" fill="#f1f5f9" stroke="#2563eb" stroke-width="1.2"/>
        <text x="${gridLeft + gridW / 2}" y="32" text-anchor="middle" fill="#2563eb" font-size="11" font-weight="800">INCOMING QUERIES → LOAD BALANCED ACROSS ${r} REPLICA${r > 1 ? 'S' : ''}</text>
      `;

      for (let ri = 0; ri < r; ri++) {
        const cx = gridLeft + ri * (cellW + gapX) + cellW / 2;
        html += `<line x1="${cx}" y1="42" x2="${cx}" y2="62" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="3 3"/>`;
        html += `<text x="${cx}" y="74" text-anchor="middle" fill="#2563eb" font-size="10.5" font-weight="800">Replica ${ri + 1}</text>`;
      }

      for (let pi = 0; pi < pCount; pi++) {
        const y = startY + pi * (cellH + gapY);
        html += `<text x="16" y="${y + cellH / 2 + 4}" fill="#6d28d9" font-size="10.5" font-weight="800">Shard P${pi + 1}</text>`;
        for (let ri = 0; ri < r; ri++) {
          const x = gridLeft + ri * (cellW + gapX);
          html += `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="6" fill="rgba(37,99,235,0.14)" stroke="#94a3b8" stroke-width="1.2"/>`;
          html += `<rect x="${x}" y="${y}" width="4" height="${cellH}" rx="2" fill="#6d28d9"/>`;
          html += `<text x="${x + cellW / 2}" y="${y + cellH / 2 + 4}" text-anchor="middle" fill="#1e293b" font-size="10.5" font-weight="700">Copy of P${pi + 1}</text>`;
        }
      }
      svg.innerHTML = html;
    };

    window.renderScaleGrid();
  }

  window.mountVisualStories = function () {
    mountAct1();
    mountAct2();
    mountAct3();
    mountAct4();
    mountAct4b();
    mountAct5();
    mountAct6();
  };
})();
