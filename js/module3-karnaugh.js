(function (FD) {
  const GRAY_2 = ['0', '1'];
  const GRAY_4 = ['00', '01', '11', '10'];

  const KMAP_EXAMPLES = [
    {
      label: '4 vars · Floyd Clásico + Indiferencias',
      n: 4,
      mode: 'SOP',
      cells: [2, 1, 2, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1] // m(1,3,7,11,15)+d(0,2,5)
    },
    {
      label: '4 vars · Las 4 Esquinas (m0, m2, m8, m10)',
      n: 4,
      mode: 'SOP',
      cells: [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0]
    },
    {
      label: '3 vars · Envolvente Izq-Der',
      n: 3,
      mode: 'SOP',
      cells: [1, 0, 1, 0, 1, 0, 1, 0]
    },
    {
      label: '4 vars · Ejemplo POS (Maxitérminos)',
      n: 4,
      mode: 'POS',
      cells: [0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1]
    }
  ];

  function getLayout(n) {
    if (n === 2) return { rowBits: 1, colBits: 1, rows: GRAY_2, cols: GRAY_2 };
    if (n === 3) return { rowBits: 1, colBits: 2, rows: GRAY_2, cols: GRAY_4 };
    return { rowBits: 2, colBits: 2, rows: GRAY_4, cols: GRAY_4 };
  }

  function solveKmap(n, cells, mode) {
    const total = 1 << n;
    const fullMask = total - 1;
    const targetVal = mode === 'SOP' ? 1 : 0;

    const need = [];
    for (let i = 0; i < total; i++) {
      if (cells[i] === targetVal) need.push(i);
    }

    if (need.length === 0) {
      return { constVal: mode === 'SOP' ? 0 : 1, groups: [], terms: [] };
    }
    if (cells.every(v => v === targetVal || v === 2)) {
      return { constVal: mode === 'SOP' ? 1 : 0, groups: [], terms: [] };
    }

    const cubes = [];
    for (let mask = 0; mask <= fullMask; mask++) {
      for (let val = 0; val <= fullMask; val++) {
        if ((val & mask) !== val) continue;
        const cov = [];
        for (let m = 0; m < total; m++) {
          if ((m & mask) === val) cov.push(m);
        }
        if (cov.every(m => cells[m] === targetVal || cells[m] === 2) && cov.some(m => cells[m] === targetVal)) {
          cubes.push({ mask, val, cov });
        }
      }
    }

    const primes = cubes.filter(c => !cubes.some(d => d !== c && d.cov.length > c.cov.length && c.cov.every(m => d.cov.includes(m))));

    let best = null, bestCost = 1e9;
    const walk = (chosen, cost) => {
      if (cost >= bestCost) return;
      const miss = need.find(m => !chosen.some(c => c.cov.includes(m)));
      if (miss === undefined) {
        best = chosen;
        bestCost = cost;
        return;
      }
      primes.filter(p => p.cov.includes(miss)).forEach(p => {
        let lits = 0;
        for (let b = 0; b < n; b++) if (p.mask & (1 << b)) lits++;
        walk(chosen.concat(p), cost + 100 + lits);
      });
    };
    walk([], 0);
    return { constVal: null, groups: best || [], terms: [] };
  }

  function formatGroupResult(n, varNames, group, mode) {
    const lits = [];
    const cancelled = [];
    for (let i = 0; i < n; i++) {
      const bit = 1 << (n - 1 - i);
      if (group.mask & bit) {
        const bitVal = (group.val & bit) !== 0;
        // In SOP: 1 -> V, 0 -> V'. In POS: 0 -> V, 1 -> V'
        const neg = mode === 'SOP' ? !bitVal : bitVal;
        lits.push({ name: varNames[i], neg });
      } else {
        cancelled.push(varNames[i]);
      }
    }

    const html = mode === 'SOP'
      ? (lits.length ? lits.map(l => l.neg ? `<span class="overbar">${FD.escapeHtml(l.name)}</span>` : FD.escapeHtml(l.name)).join('·') : '1')
      : (lits.length ? `(${lits.map(l => l.neg ? `<span class="overbar">${FD.escapeHtml(l.name)}</span>` : FD.escapeHtml(l.name)).join(' + ')})` : '0');

    return { lits, cancelled, html };
  }

  // Draws neat rounded loop overlays including wrap-around edges & 4-corners
  function buildLoopOverlaySVG(n, groups, cellSize = 68, gap = 6) {
    const layout = getLayout(n);
    const numRows = layout.rows.length;
    const numCols = layout.cols.length;
    const step = cellSize + gap;
    const width = numCols * cellSize + (numCols - 1) * gap;
    const height = numRows * cellSize + (numRows - 1) * gap;

    let svg = `<svg class="kmap-overlay" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`;

    // Helper: contiguous segments along a cyclic axis of length len
    function getSegments(indices, len) {
      const sorted = Array.from(new Set(indices)).sort((a, b) => a - b);
      if (sorted.length === len) return [{ start: 0, end: len - 1, wrapLeft: false, wrapRight: false }];
      // Check if wraps around (includes 0 and len-1 with a gap in middle)
      if (len === 4 && sorted.length === 2 && sorted[0] === 0 && sorted[1] === 3) {
        return [
          { start: 0, end: 0, wrapLeft: true, wrapRight: false },
          { start: 3, end: 3, wrapLeft: false, wrapRight: true }
        ];
      }
      return [{ start: sorted[0], end: sorted[sorted.length - 1], wrapLeft: false, wrapRight: false }];
    }

    groups.forEach((g, gi) => {
      const color = FD.COLORS[gi % FD.COLORS.length];
      const pad = 4 + (gi % 3) * 3;
      const rIdxSet = [];
      const cIdxSet = [];

      g.cov.forEach(m => {
        const bin = m.toString(2).padStart(n, '0');
        const rStr = bin.slice(0, layout.rowBits);
        const cStr = bin.slice(layout.rowBits);
        rIdxSet.push(layout.rows.indexOf(rStr));
        cIdxSet.push(layout.cols.indexOf(cStr));
      });

      const rSegs = getSegments(rIdxSet, numRows);
      const cSegs = getSegments(cIdxSet, numCols);

      rSegs.forEach(rs => {
        cSegs.forEach(cs => {
          let x = cs.start * step + pad;
          let y = rs.start * step + pad;
          let w = (cs.end - cs.start + 1) * cellSize + (cs.end - cs.start) * gap - pad * 2;
          let h = (rs.end - rs.start + 1) * cellSize + (rs.end - rs.start) * gap - pad * 2;
          if (cs.wrapLeft) { x -= 10; w += 10; }
          if (cs.wrapRight) { w += 10; }
          if (rs.wrapLeft) { y -= 10; h += 10; }
          if (rs.wrapRight) { h += 10; }

          svg += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${color}" stroke-width="2.5" stroke-opacity="0.92"/>`;
        });
      });
    });

    svg += `</svg>`;
    return svg;
  }

  FD.initModule3 = function () {
    const container = document.getElementById('mod-karnaugh');
    if (!container) return;

    let state = {
      n: 4,
      mode: 'SOP',
      varNames: ['A', 'B', 'C', 'D'],
      cells: [...KMAP_EXAMPLES[0].cells]
    };

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="module-title">Módulo 3 · Mapas de Karnaugh</h1>
          <p class="module-subtitle">Motor exacto Quine-McCluskey (SOP / POS), lazos envolventes y sincronización bidireccional</p>
        </div>
        <select id="m3ExamSelect" class="select" aria-label="Cargar ejemplo de examen">
          <option value="">Cargar ejemplo de examen...</option>
          ${KMAP_EXAMPLES.map((ex, i) => `<option value="${i}">${ex.label}</option>`).join('')}
        </select>
      </div>

      <details class="theory-box">
        <summary>
          <span>Guía Visual Breve · Código Gray, Adyacencia Toroidal y Reglas de Agrupación</span>
          <span class="badge">Desplegar / Colapsar</span>
        </summary>
        <div class="grid-3">
          <div class="subcard">
            <strong style="color:var(--accent)">Código Gray (00 → 01 → 11 → 10)</strong>
            <p style="font-size:13px; color:var(--text-muted); margin-top:6px;">Entre columnas o filas adyacentes solo cambia <strong>1 bit</strong>, garantizando que celdas vecinas cumplan $AB + A\\overline{B} = A$.</p>
          </div>
          <div class="subcard">
            <strong style="color:var(--blue)">Adyacencia en Bordes y 4 Esquinas</strong>
            <p style="font-size:13px; color:var(--text-muted); margin-top:6px;">El mapa es <strong>toroidal</strong>: la fila superior es adyacente a la inferior, la columna izquierda a la derecha, y las <strong>4 esquinas</strong> forman un grupo de 4.</p>
          </div>
          <div class="subcard">
            <strong style="color:var(--warn)">Lazos $2^n$ e Indiferencias (X)</strong>
            <p style="font-size:13px; color:var(--text-muted); margin-top:6px;">Solo se agrupan bloques de 1, 2, 4, 8 o 16 celdas. Las <strong>X</strong> se incluyen únicamente si ayudan a formar un lazo más grande.</p>
          </div>
        </div>
      </details>

      <section class="card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px; align-items:center;">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <span style="color:var(--text-dim); font-size:13px;">Variables:</span>
            ${[2, 3, 4].map(n => `<button class="btn sm m3-vars-btn" data-n="${n}" aria-pressed="${state.n === n}">${n} Variables</button>`).join('')}
            <span style="color:var(--text-dim); font-size:13px; margin-left:8px;">Modo:</span>
            <button class="btn pill sm m3-mode-btn" data-mode="SOP" aria-pressed="true">SOP (1s)</button>
            <button class="btn pill sm m3-mode-btn" data-mode="POS" aria-pressed="false">POS (0s)</button>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="m3All0" class="btn sm">Todo 0</button>
            <button id="m3All1" class="btn sm">Todo 1</button>
            <button id="m3Random" class="btn sm">Aleatorio</button>
          </div>
        </div>

        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <span style="color:var(--text-dim); font-size:13px;">Nombres de variables:</span>
          <div id="m3VarInputs" style="display:flex; gap:6px;"></div>
        </div>
      </section>

      <div class="grid-2" style="align-items:start;">
        <!-- K-Map Interactive Panel -->
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Mapa K Interactivo</h2>
            <span class="badge">Clic cicla: 0 → 1 → X</span>
          </div>
          <div id="m3KmapContainer" style="display:flex; flex-direction:column; align-items:center; gap:10px; overflow-x:auto; padding:6px 0;"></div>
        </section>

        <!-- Truth Table Synchronized -->
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Tabla de Verdad Sincronizada</h2>
            <span class="badge blue">Clic en fila para editar</span>
          </div>
          <div id="m3TruthContainer" style="max-height:380px; overflow-y:auto;"></div>
        </section>
      </div>

      <!-- Result, Loop Explanation & Circuit -->
      <div class="grid-2" style="align-items:start;">
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Explicación Paso a Paso de cada Lazo</h2>
            <span id="m3ModeBadge" class="badge">SOP</span>
          </div>
          <div id="m3FinalEq" class="step-row final" style="font-size:18px;"></div>
          <div id="m3GroupsList" style="display:flex; flex-direction:column; gap:8px;"></div>
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Circuito Lógico Simplificado (SVG)</h2>
            <span class="badge blue">Generación Automática</span>
          </div>
          <div id="m3CircuitBox" style="display:flex; justify-content:center; padding:8px 0; overflow-x:auto;"></div>
        </section>
      </div>
    `;

    const varInputsEl = document.getElementById('m3VarInputs');
    const kmapEl = document.getElementById('m3KmapContainer');
    const truthEl = document.getElementById('m3TruthContainer');
    const finalEqEl = document.getElementById('m3FinalEq');
    const groupsEl = document.getElementById('m3GroupsList');
    const circuitEl = document.getElementById('m3CircuitBox');
    const modeBadgeEl = document.getElementById('m3ModeBadge');

    function renderVarInputs() {
      varInputsEl.innerHTML = '';
      for (let i = 0; i < state.n; i++) {
        const inp = document.createElement('input');
        inp.className = 'input mono';
        inp.style.width = '48px';
        inp.style.textAlign = 'center';
        inp.maxLength = 2;
        inp.value = state.varNames[i];
        inp.addEventListener('input', () => {
          state.varNames[i] = inp.value.trim() || String.fromCharCode(65 + i);
          renderAll(false);
        });
        varInputsEl.appendChild(inp);
      }
    }

    function cycleCell(idx) {
      state.cells[idx] = (state.cells[idx] + 1) % 3;
      renderAll(false);
    }

    function renderAll(rebuildVarInputs = true) {
      if (rebuildVarInputs) renderVarInputs();

      container.querySelectorAll('.m3-vars-btn').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === state.n)));
      container.querySelectorAll('.m3-mode-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
      modeBadgeEl.textContent = state.mode === 'SOP' ? 'SOP (Minitérminos)' : 'POS (Maxitérminos)';

      const layout = getLayout(state.n);
      const activeVars = state.varNames.slice(0, state.n);
      const rowLabel = activeVars.slice(0, layout.rowBits).join('');
      const colLabel = activeVars.slice(layout.rowBits).join('');

      const solved = solveKmap(state.n, state.cells, state.mode);
      const formattedGroups = solved.groups.map(g => formatGroupResult(state.n, activeVars, g, state.mode));

      // Build K-Map Grid + Overlay
      const cellSize = window.innerWidth <= 960 ? 54 : 68;
      const gap = 6;
      const colHeaders = `<div></div>` + layout.cols.map(c => `<div class="mono" style="text-align:center; color:var(--text-dim); font-size:13px;">${c}</div>`).join('');

      let cellsHtml = '';
      layout.rows.forEach((rStr, ri) => {
        layout.cols.forEach((cStr, ci) => {
          const idx = parseInt(rStr + cStr, 2);
          const v = state.cells[idx];
          const disp = v === 2 ? 'X' : String(v);
          const cls = v === 1 ? 'is-1' : v === 2 ? 'is-x' : '';
          cellsHtml += `<button class="kmap-cell ${cls}" data-kidx="${idx}">
            <span style="font-size:10px; color:var(--text-dim); align-self:flex-start;">m<sub>${idx}</sub></span>
            <span style="font-size:22px; font-weight:700;">${disp}</span>
            <span style="height:4px;"></span>
          </button>`;
        });
      });

      const rowLabelsHtml = layout.rows.map(r => `<div class="mono" style="display:flex; align-items:center; justify-content:flex-end; padding-right:8px; height:${cellSize}px; color:var(--text-dim); font-size:13px;">${r}</div>`).join('');

      kmapEl.innerHTML = `
        <div class="mono" style="font-size:13px; color:var(--text-muted);">${rowLabel} \\ ${colLabel}</div>
        <div style="display:grid; grid-template-columns: auto 1fr; gap: 6px; align-items:start;">
          <div></div>
          <div style="display:grid; grid-template-columns:repeat(${layout.cols.length}, ${cellSize}px); gap:${gap}px;">${layout.cols.map(c => `<div class="mono" style="text-align:center; color:var(--text-dim); font-size:13px;">${c}</div>`).join('')}</div>
          <div style="display:flex; flex-direction:column; gap:${gap}px;">${rowLabelsHtml}</div>
          <div class="kmap-wrapper">
            <div class="kmap-grid" style="grid-template-columns:repeat(${layout.cols.length}, ${cellSize}px); gap:${gap}px;">
              ${cellsHtml}
            </div>
            ${buildLoopOverlaySVG(state.n, solved.groups, cellSize, gap)}
          </div>
        </div>
      `;

      kmapEl.querySelectorAll('[data-kidx]').forEach(btn => {
        btn.addEventListener('click', () => cycleCell(Number(btn.dataset.kidx)));
      });

      // Build Synchronized Truth Table
      const total = 1 << state.n;
      const ths = `<th>m</th>` + activeVars.map(v => `<th>${FD.escapeHtml(v)}</th>`).join('') + `<th>F</th>`;
      let tRows = '';
      for (let i = 0; i < total; i++) {
        const v = state.cells[i];
        const disp = v === 2 ? 'X' : String(v);
        const cls = v === 1 ? 'val-1' : v === 2 ? 'val-x' : 'val-0';
        const bits = activeVars.map((_, b) => `<td>${(i >> (state.n - 1 - b)) & 1}</td>`).join('');
        tRows += `<tr data-tidx="${i}" style="cursor:pointer;">
          <td style="color:var(--text-dim);">${i}</td>${bits}<td class="${cls}">${disp}</td>
        </tr>`;
      }
      truthEl.innerHTML = `<table class="data-table"><thead><tr>${ths}</tr></thead><tbody>${tRows}</tbody></table>`;
      truthEl.querySelectorAll('[data-tidx]').forEach(tr => {
        tr.addEventListener('click', () => cycleCell(Number(tr.dataset.tidx)));
      });

      // Build Final Equation & Step-by-step Groups Explanation
      if (solved.constVal !== null) {
        finalEqEl.innerHTML = `<span>F = <strong style="color:var(--accent)">${solved.constVal}</strong></span><span class="badge">Función Constante</span>`;
        groupsEl.innerHTML = `<div class="subcard" style="color:var(--text-muted); font-size:14px;">Todas las celdas activas producen la constante <strong>${solved.constVal}</strong>.</div>`;
        circuitEl.innerHTML = FD.buildTwoLevelCircuitSVG([], state.mode, solved.constVal);
      } else {
        const sep = state.mode === 'SOP' ? ' + ' : ' · ';
        finalEqEl.innerHTML = `<span>F = <strong style="color:var(--accent)">${formattedGroups.map(fg => fg.html).join(sep)}</strong></span>`;

        groupsEl.innerHTML = solved.groups.map((g, gi) => {
          const fg = formattedGroups[gi];
          const color = FD.COLORS[gi % FD.COLORS.length];
          const xUsed = g.cov.filter(m => state.cells[m] === 2);
          const xInfo = xUsed.length ? ` (usa X: m${xUsed.join(', m')})` : '';
          const cancelInfo = fg.cancelled.length ? `Se cancelan: ${fg.cancelled.join(', ')}` : 'Ninguna variable se cancela';
          return `<div class="step-row" style="border-left: 4px solid ${color};">
            <div>
              <strong style="color:${color}">${fg.html}</strong>
              <div style="font-size:12px; color:var(--text-dim); margin-top:2px;">Celdas: m${g.cov.join(', m')}${xInfo}</div>
            </div>
            <span class="badge blue">${cancelInfo}</span>
          </div>`;
        }).join('');

        const circuitTerms = formattedGroups.map(fg => fg.lits);
        circuitEl.innerHTML = FD.buildTwoLevelCircuitSVG(circuitTerms, state.mode, null);
      }
    }

    container.querySelectorAll('.m3-vars-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextN = Number(btn.dataset.n);
        if (nextN === state.n) return;
        state.n = nextN;
        state.cells = Array(1 << nextN).fill(0);
        renderAll(true);
      });
    });

    container.querySelectorAll('.m3-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.mode;
        renderAll(false);
      });
    });

    document.getElementById('m3All0').addEventListener('click', () => {
      state.cells = Array(1 << state.n).fill(0);
      renderAll(false);
    });
    document.getElementById('m3All1').addEventListener('click', () => {
      state.cells = Array(1 << state.n).fill(1);
      renderAll(false);
    });
    document.getElementById('m3Random').addEventListener('click', () => {
      state.cells = Array.from({ length: 1 << state.n }, () => {
        const r = Math.random();
        return r < 0.45 ? 0 : r < 0.88 ? 1 : 2;
      });
      renderAll(false);
    });

    document.getElementById('m3ExamSelect').addEventListener('change', (e) => {
      if (e.target.value === '') return;
      const ex = KMAP_EXAMPLES[Number(e.target.value)];
      state.n = ex.n;
      state.mode = ex.mode;
      state.cells = [...ex.cells];
      renderAll(true);
    });

    renderAll(true);
  };
})(window.FDLab);
