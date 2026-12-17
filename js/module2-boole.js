(function (FD) {
  const EXAM_BOOLE_EXAMPLES = [
    { label: 'Clásico Floyd: AB + A(B+C) + B(B+C)', expr: 'AB + A(B+C) + B(B+C)' },
    { label: 'DeMorgan Anidado: !(!(A*B) + C)', expr: '!(!(A*B) + C)' },
    { label: 'Regla 11: A + A\'B', expr: "A + A'B" },
    { label: 'Constante 1: A + A\'', expr: "A + A'" },
    { label: 'Constante 0: A · A\'', expr: "A * A'" },
    { label: 'Consenso 3 vars: A\'B\'C + A\'BC + AB', expr: "A'B'C + A'BC + AB" }
  ];

  function buildSubTheoryHtml() {
    return `
      <div class="grid-3">
        <div class="subcard">
          <strong style="color:var(--accent)">Operaciones Básicas + Universales</strong>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; font-family:var(--font-mono); font-size:13px;">
            <div>NOT: <span class="overbar">A</span></div>
            <div>AND: A · B</div>
            <div>OR: A + B</div>
            <div>XOR: A ⊕ B</div>
            <div style="color:var(--blue)">NAND: <span class="overbar">A·B</span></div>
            <div style="color:var(--blue)">NOR: <span class="overbar">A+B</span></div>
          </div>
          <p style="font-size:12px; color:var(--text-dim); margin-top:10px;">Conjunto binario {0, 1} como estados lógicos.</p>
        </div>

        <div class="subcard">
          <strong style="color:var(--blue)">3 Leyes Fundamentales</strong>
          <div class="mono" style="font-size:13px; margin-top:10px; display:flex; flex-direction:column; gap:6px;">
            <div>Conmutativa: A+B = B+A · AB = BA</div>
            <div>Asociativa: A+(B+C) = (A+B)+C</div>
            <div style="color:var(--accent)">Doble Distributiva: A + BC = (A+B)(A+C)</div>
          </div>
        </div>

        <div class="subcard">
          <strong style="color:var(--warn)">Dualidad y Formas Canónicas</strong>
          <div class="mono" style="font-size:13px; margin-top:10px; display:flex; flex-direction:column; gap:6px;">
            <div>Dualidad: (+ ↔ ·) y (0 ↔ 1)</div>
            <div>SOP: Suma de Minitérminos (F = 1)</div>
            <div>POS: Producto de Maxitérminos (F = 0)</div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="subcard">
          <strong style="color:var(--accent)">Las 12 Reglas de Simplificación (Floyd Cap. 4.2)</strong>
          <div class="grid-3" style="margin-top:10px; font-family:var(--font-mono); font-size:12px; gap:8px;">
            <div>1. A + 0 = A<br>2. A + 1 = 1<br>3. A · 0 = 0<br>4. A · 1 = A</div>
            <div>5. A + A = A<br>6. A + <span class="overbar">A</span> = 1<br>7. A · A = A<br>8. A · <span class="overbar">A</span> = 0</div>
            <div style="color:var(--accent)">9. <span class="overbar"><span class="overbar">A</span></span> = A<br>10. A + AB = A<br>11. A + <span class="overbar">A</span>B = A + B<br>12. (A+B)(A+C) = A+BC</div>
          </div>
        </div>

        <div class="subcard">
          <strong style="color:var(--blue)">Teoremas de DeMorgan (Floyd Cap. 4.3)</strong>
          <div class="mono" style="font-size:14px; margin:10px 0; display:flex; flex-direction:column; gap:8px;">
            <div>1º: <span class="overbar">A · B</span> = <span class="overbar">A</span> + <span class="overbar">B</span> &nbsp;(NAND ≡ OR entradas negadas)</div>
            <div>2º: <span class="overbar">A + B</span> = <span class="overbar">A</span> · <span class="overbar">B</span> &nbsp;(NOR ≡ AND entradas negadas)</div>
          </div>
          <span class="badge warn">Regla mnemotécnica: "Corta la barra y cambia el signo"</span>
        </div>
      </div>
    `;
  }

  function initSimplifier(root) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Simplificador Algebraico Paso a Paso + Circuito Automático</h2>
          <select id="m2ExamSelect" class="select" aria-label="Cargar ejemplo de examen">
            <option value="">Cargar ejemplo de examen...</option>
            ${EXAM_BOOLE_EXAMPLES.map((ex, i) => `<option value="${i}">${ex.label}</option>`).join('')}
          </select>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <input id="m2ExprInput" class="input mono-lg" style="flex:1; min-width:240px;" value="AB + A(B+C) + B(B+C)" placeholder="Ej: AB + A(B+C) + B(B+C)" />
          <button id="m2SimplifyBtn" class="btn primary">Simplificar</button>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:6px;" aria-label="Teclado rápido booleano">
          ${['A', 'B', 'C', 'D', "'", '+', '·', '(', ')', '⊕'].map(k => `<button class="btn sm m2-key" data-key="${k === '·' ? '*' : k === '⊕' ? '^' : k}">${k}</button>`).join('')}
          <button id="m2ClearExpr" class="btn sm" style="color:var(--warn);">Limpiar</button>
        </div>

        <div id="m2Error" class="alert-warn" style="display:none;"></div>
      </div>

      <div id="m2Output" class="grid-2" style="align-items:start;">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Transformación Paso a Paso</h3>
            <span id="m2EquivBadge" class="badge"></span>
          </div>
          <div id="m2StepsList" style="display:flex; flex-direction:column; gap:8px;"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Circuito Simplificado (ANSI/IEEE)</h3>
            <span id="m2SavingsBadge" class="badge warn"></span>
          </div>
          <div id="m2CircuitBox" style="display:flex; justify-content:center; padding:8px 0; overflow-x:auto;"></div>
          <div style="border-top:1px solid var(--border); padding-top:12px;">
            <strong style="font-size:14px; color:var(--text-muted);">Tabla de Verdad Comparativa (Original vs. Simplificada)</strong>
            <div id="m2TruthBox" style="margin-top:8px; max-height:240px; overflow-y:auto;"></div>
          </div>
        </div>
      </div>
    `;

    const inputEl = document.getElementById('m2ExprInput');
    const errEl = document.getElementById('m2Error');
    const stepsEl = document.getElementById('m2StepsList');
    const circuitEl = document.getElementById('m2CircuitBox');
    const truthEl = document.getElementById('m2TruthBox');
    const equivBadge = document.getElementById('m2EquivBadge');
    const savingsBadge = document.getElementById('m2SavingsBadge');
    const outputEl = document.getElementById('m2Output');

    function runSimplify() {
      try {
        const res = FD.simplifyExpression(inputEl.value);
        errEl.style.display = 'none';
        outputEl.style.display = 'grid';

        stepsEl.innerHTML = res.steps.map((st, idx) => {
          const isLast = idx === res.steps.length - 1;
          return `<div class="step-row ${isLast ? 'final' : ''}">
            <span>${idx === 0 ? 'F = ' : '= '}${FD.astToHtml(st.ast)}</span>
            <span class="badge ${isLast ? '' : 'blue'}">${FD.escapeHtml(st.rule)}</span>
          </div>`;
        }).join('');

        equivBadge.textContent = res.equivalent ? '100% Equivalente ✓' : 'Error de equivalencia';
        savingsBadge.textContent = `De ${res.origGates} compuertas a ${res.simpGates} (${res.savingsPct}% menos hardware)`;

        circuitEl.innerHTML = FD.buildTwoLevelCircuitSVG(res.circuitTerms, 'SOP', res.circuitConst);

        // Truth table
        if (res.vars.length === 0) {
          truthEl.innerHTML = `<div class="mono" style="color:var(--accent)">Función constante: F = ${res.origTruth[0]}</div>`;
        } else {
          const headers = res.vars.map(v => `<th>${v}</th>`).join('') + '<th>F<sub>orig</sub></th><th>F<sub>simp</sub></th>';
          const rows = res.origTruth.map((ov, i) => {
            const bits = res.vars.map((_, b) => `<td>${(i >> (res.vars.length - 1 - b)) & 1}</td>`).join('');
            const sv = res.simpTruth[i];
            return `<tr>${bits}<td class="${ov ? 'val-1' : 'val-0'}">${ov}</td><td class="${sv ? 'val-1' : 'val-0'}">${sv}</td></tr>`;
          }).join('');
          truthEl.innerHTML = `<table class="data-table"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
        }
      } catch (err) {
        errEl.style.display = 'block';
        errEl.textContent = err.message;
        outputEl.style.display = 'none';
      }
    }

    root.querySelectorAll('.m2-key').forEach(btn => {
      btn.addEventListener('click', () => {
        inputEl.value += btn.dataset.key;
        inputEl.focus();
      });
    });

    document.getElementById('m2ClearExpr').addEventListener('click', () => {
      inputEl.value = '';
      inputEl.focus();
    });

    document.getElementById('m2SimplifyBtn').addEventListener('click', runSimplify);
    inputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSimplify(); });

    document.getElementById('m2ExamSelect').addEventListener('change', (e) => {
      if (e.target.value === '') return;
      inputEl.value = EXAM_BOOLE_EXAMPLES[Number(e.target.value)].expr;
      runSimplify();
    });

    runSimplify();
  }

  // Sub-section C: Interactive Gate Sandbox
  function initSandbox(root) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Sandbox Interactivo de Compuertas</h2>
            <p class="module-subtitle">Arrastra nodos, haz clic en los interruptores A–E (0/1) y arrastra desde un pin de salida (derecha) a un pin de entrada (izquierda).</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button id="sbEx1" class="btn sm">Ejemplo 1: NAND Universal</button>
            <button id="sbEx2" class="btn sm">Ejemplo 2: A·B + C</button>
            <button id="sbDeleteSel" class="btn sm" style="color:var(--warn);">Eliminar Seleccionado</button>
            <button id="sbClear" class="btn sm" style="color:var(--pink);">Limpiar Lienzo</button>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <span style="font-size:13px; color:var(--text-dim);">Añadir entrada:</span>
          ${['A', 'B', 'C', 'D', 'E'].map(v => `<button class="btn sm sb-add-in" data-var="${v}">+ ${v}</button>`).join('')}
          <span style="font-size:13px; color:var(--text-dim); margin-left:8px;">Añadir compuerta:</span>
          ${['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'].map(g => `<button class="btn sm sb-add-gate" data-gate="${g}">+ ${g}</button>`).join('')}
        </div>

        <div class="sandbox-wrap">
          <svg id="sbSvg" class="sandbox-svg" viewBox="0 0 920 460"></svg>
        </div>

        <div class="grid-2" style="align-items:start;">
          <div class="subcard">
            <strong style="color:var(--accent)">Análisis en Vivo del Circuito (Salida F)</strong>
            <div id="sbAnalysis" style="margin-top:10px; display:flex; flex-direction:column; gap:8px;"></div>
          </div>
          <div class="subcard" style="max-height:220px; overflow-y:auto;">
            <strong style="color:var(--blue)">Tabla de Verdad Generada</strong>
            <div id="sbTruth" style="margin-top:8px;"></div>
          </div>
        </div>
      </div>
    `;

    const svg = document.getElementById('sbSvg');
    const analysisEl = document.getElementById('sbAnalysis');
    const truthEl = document.getElementById('sbTruth');

    let nextId = 1;
    let nodes = [];
    let wires = [];
    let selectedId = null;
    let draggingNode = null;
    let dragOffset = { x: 0, y: 0 };
    let wiringFrom = null; // { nodeId, x, y }
    let mousePos = { x: 0, y: 0 };

    function loadPreset1() {
      nextId = 10;
      nodes = [
        { id: 1, kind: 'IN', label: 'A', val: 1, x: 70, y: 120 },
        { id: 2, kind: 'IN', label: 'B', val: 1, x: 70, y: 240 },
        { id: 3, kind: 'GATE', gate: 'NAND', x: 340, y: 180 },
        { id: 4, kind: 'OUT', label: 'F', x: 680, y: 180 }
      ];
      wires = [
        { id: 5, from: 1, to: 3, pin: 0 },
        { id: 6, from: 2, to: 3, pin: 1 },
        { id: 7, from: 3, to: 4, pin: 0 }
      ];
      selectedId = null;
      render();
    }

    function loadPreset2() {
      nextId = 20;
      nodes = [
        { id: 1, kind: 'IN', label: 'A', val: 1, x: 70, y: 90 },
        { id: 2, kind: 'IN', label: 'B', val: 0, x: 70, y: 190 },
        { id: 3, kind: 'IN', label: 'C', val: 1, x: 70, y: 310 },
        { id: 4, kind: 'GATE', gate: 'AND', x: 300, y: 140 },
        { id: 5, kind: 'GATE', gate: 'OR', x: 520, y: 220 },
        { id: 6, kind: 'OUT', label: 'F', x: 760, y: 220 }
      ];
      wires = [
        { id: 10, from: 1, to: 4, pin: 0 },
        { id: 11, from: 2, to: 4, pin: 1 },
        { id: 12, from: 4, to: 5, pin: 0 },
        { id: 13, from: 3, to: 5, pin: 1 },
        { id: 14, from: 5, to: 6, pin: 0 }
      ];
      selectedId = null;
      render();
    }

    function getInputPinCount(node) {
      if (node.kind === 'IN') return 0;
      if (node.kind === 'OUT' || (node.kind === 'GATE' && node.gate === 'NOT')) return 1;
      return 2;
    }

    function getPinPos(node, isOut, pinIdx = 0) {
      if (node.kind === 'IN') return { x: node.x + 42, y: node.y };
      if (node.kind === 'OUT') return { x: node.x - 42, y: node.y };
      if (isOut) return { x: node.x + 46, y: node.y };
      const count = getInputPinCount(node);
      if (count === 1) return { x: node.x - 44, y: node.y };
      return { x: node.x - 44, y: node.y + (pinIdx === 0 ? -14 : 14) };
    }

    // Evaluate circuit graph safely with cycle detection
    function evalNode(nodeId, envOverride = null, visited = new Set()) {
      if (visited.has(nodeId)) return { err: 'Bucle/ciclo detectado en los cables.' };
      const node = nodes.find(n => n.id === nodeId);
      if (!node) return { err: 'Nodo no encontrado.' };
      if (node.kind === 'IN') {
        const val = envOverride ? (envOverride[node.label] ?? 0) : node.val;
        return { val, expr: node.label };
      }

      const nextVisited = new Set(visited);
      nextVisited.add(nodeId);

      const need = getInputPinCount(node);
      const inputs = [];
      for (let p = 0; p < need; p++) {
        const w = wires.find(w => w.to === nodeId && w.pin === p);
        if (!w) return { disconnected: true };
        const res = evalNode(w.from, envOverride, nextVisited);
        if (res.err || res.disconnected) return res;
        inputs.push(res);
      }

      if (node.kind === 'OUT') return inputs[0];

      const a = inputs[0], b = inputs[1];
      switch (node.gate) {
        case 'NOT': return { val: a.val ? 0 : 1, expr: `!(${a.expr})` };
        case 'AND': return { val: a.val & b.val, expr: `(${a.expr}*${b.expr})` };
        case 'OR': return { val: a.val | b.val, expr: `(${a.expr}+${b.expr})` };
        case 'NAND': return { val: (a.val & b.val) ? 0 : 1, expr: `!(${a.expr}*${b.expr})` };
        case 'NOR': return { val: (a.val | b.val) ? 0 : 1, expr: `!(${a.expr}+${b.expr})` };
        case 'XOR': return { val: a.val ^ b.val, expr: `(${a.expr}^${b.expr})` };
        case 'XNOR': return { val: (a.val ^ b.val) ? 0 : 1, expr: `!((${a.expr}^${b.expr}))` };
        default: return { val: 0, expr: '0' };
      }
    }

    function render() {
      // Compute live values for all nodes
      const nodeSignals = {};
      nodes.forEach(n => {
        const r = evalNode(n.id);
        nodeSignals[n.id] = r.err || r.disconnected ? null : r.val;
      });

      let html = '';
      // Draw wires
      wires.forEach(w => {
        const fn = nodes.find(n => n.id === w.from);
        const tn = nodes.find(n => n.id === w.to);
        if (!fn || !tn) return;
        const p1 = getPinPos(fn, true);
        const p2 = getPinPos(tn, false, w.pin);
        const sig = nodeSignals[fn.id];
        const col = sig === 1 ? '#b6f36a' : '#5b6f67';
        const dx = Math.max(40, Math.abs(p2.x - p1.x) * 0.5);
        const path = `M${p1.x} ${p1.y} C${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
        const isSel = selectedId === w.id;
        html += `<path data-wire="${w.id}" d="${path}" fill="none" stroke="${isSel ? '#ffd166' : col}" stroke-width="${isSel ? 4 : 3}" style="cursor:pointer" />`;
      });

      if (wiringFrom) {
        html += `<line x1="${wiringFrom.x}" y1="${wiringFrom.y}" x2="${mousePos.x}" y2="${mousePos.y}" stroke="#ffd166" stroke-width="2.5" stroke-dasharray="5 5"/>`;
      }

      // Draw nodes
      nodes.forEach(n => {
        const isSel = selectedId === n.id;
        const sig = nodeSignals[n.id];
        const strokeCol = isSel ? '#ffd166' : (sig === 1 ? '#b6f36a' : '#3a4b45');

        if (n.kind === 'IN') {
          html += `<g data-node="${n.id}" style="cursor:grab">
            <rect x="${n.x - 42}" y="${n.y - 24}" width="84" height="48" rx="10" fill="#101614" stroke="${strokeCol}" stroke-width="2.2"/>
            <text x="${n.x - 26}" y="${n.y + 5}" fill="#e8f0ec" font-family="JetBrains Mono" font-size="15" font-weight="700">${n.label}</text>
            <rect data-toggle="${n.id}" x="${n.x + 2}" y="${n.y - 14}" width="28" height="28" rx="6" fill="${n.val ? '#b6f36a' : '#1f2b27'}" style="cursor:pointer"/>
            <text data-toggle="${n.id}" x="${n.x + 11}" y="${n.y + 5}" fill="${n.val ? '#0b0f0e' : '#9fb0a9'}" font-family="JetBrains Mono" font-size="14" font-weight="700" style="cursor:pointer">${n.val}</text>
            <circle data-outpin="${n.id}" cx="${n.x + 42}" cy="${n.y}" r="7" fill="#b6f36a" stroke="#0b0f0e" stroke-width="2" style="cursor:crosshair"/>
          </g>`;
        } else if (n.kind === 'OUT') {
          const disp = sig === null ? '?' : sig;
          html += `<g data-node="${n.id}" style="cursor:grab">
            <rect x="${n.x - 42}" y="${n.y - 24}" width="84" height="48" rx="10" fill="#101614" stroke="${strokeCol}" stroke-width="2.4"/>
            <text x="${n.x - 18}" y="${n.y + 6}" fill="${sig === 1 ? '#b6f36a' : '#e8f0ec'}" font-family="JetBrains Mono" font-size="16" font-weight="700">${n.label}=${disp}</text>
            <circle data-inpin="${n.id}" data-pinidx="0" cx="${n.x - 42}" cy="${n.y}" r="7" fill="#8ab4ff" stroke="#0b0f0e" stroke-width="2" style="cursor:crosshair"/>
          </g>`;
        } else {
          const cnt = getInputPinCount(n);
          const x = n.x, y = n.y;
          let shape = '';
          const fill = '#141c19';
          if (n.gate === 'NOT') {
            shape = `<path d="M${x - 44} ${y} H${x - 28} M${x + 24} ${y} H${x + 46}" stroke="${strokeCol}" stroke-width="2.2"/>
              <polygon points="${x - 28},${y - 24} ${x - 28},${y + 24} ${x + 14},${y}" fill="${fill}" stroke="${strokeCol}" stroke-width="2.2"/>
              <circle cx="${x + 19}" cy="${y}" r="5" fill="#0b0f0e" stroke="${strokeCol}" stroke-width="2.2"/>`;
          } else if (n.gate === 'AND' || n.gate === 'NAND') {
            const isNand = n.gate === 'NAND';
            const endX = isNand ? x + 28 : x + 46;
            shape = `<path d="M${x - 44} ${y - 14} H${x - 30} M${x - 44} ${y + 14} H${x - 30} M${endX} ${y} H${x + 46}" stroke="${strokeCol}" stroke-width="2.2"/>
              <path d="M${x - 30} ${y - 26} V${y + 26} H${x - 2} A26 26 0 0 0 ${x - 2} ${y - 26} Z" fill="${fill}" stroke="${strokeCol}" stroke-width="2.2"/>
              ${isNand ? `<circle cx="${x + 29}" cy="${y}" r="5" fill="#0b0f0e" stroke="${strokeCol}" stroke-width="2.2"/>` : ''}`;
          } else {
            // OR, NOR, XOR, XNOR
            const isXor = n.gate === 'XOR' || n.gate === 'XNOR';
            const isInv = n.gate === 'NOR' || n.gate === 'XNOR';
            const bodyLeft = isXor ? x - 26 : x - 32;
            const outTip = isInv ? x + 24 : x + 32;
            shape = `<path d="M${x - 44} ${y - 14} H${x - 26} M${x - 44} ${y + 14} H${x - 26} M${isInv ? x + 34 : outTip} ${y} H${x + 46}" stroke="${strokeCol}" stroke-width="2.2"/>
              ${isXor ? `<path d="M${x - 35} ${y - 26} Q${x - 21} ${y} ${x - 35} ${y + 26}" fill="none" stroke="${strokeCol}" stroke-width="2.2"/>` : ''}
              <path d="M${bodyLeft} ${y - 26} Q${bodyLeft + 14} ${y} ${bodyLeft} ${y + 26} Q${x + 8} ${y + 26} ${outTip} ${y} Q${x + 8} ${y - 26} ${bodyLeft} ${y - 26} Z" fill="${fill}" stroke="${strokeCol}" stroke-width="2.2"/>
              ${isInv ? `<circle cx="${outTip + 5}" cy="${y}" r="5" fill="#0b0f0e" stroke="${strokeCol}" stroke-width="2.2"/>` : ''}`;
          }

          html += `<g data-node="${n.id}" style="cursor:grab">
            <rect x="${x - 44}" y="${y - 28}" width="90" height="56" fill="transparent"/>
            ${shape}
            <text x="${x - 6}" y="${y + 4}" text-anchor="middle" fill="#e8f0ec" font-family="JetBrains Mono" font-size="11" font-weight="700">${n.gate}</text>
            ${cnt === 1
              ? `<circle data-inpin="${n.id}" data-pinidx="0" cx="${n.x - 44}" cy="${n.y}" r="7" fill="#8ab4ff" stroke="#0b0f0e" stroke-width="2" style="cursor:crosshair"/>`
              : `<circle data-inpin="${n.id}" data-pinidx="0" cx="${n.x - 44}" cy="${n.y - 14}" r="7" fill="#8ab4ff" stroke="#0b0f0e" stroke-width="2" style="cursor:crosshair"/>
                 <circle data-inpin="${n.id}" data-pinidx="1" cx="${n.x - 44}" cy="${n.y + 14}" r="7" fill="#8ab4ff" stroke="#0b0f0e" stroke-width="2" style="cursor:crosshair"/>`
            }
            <circle data-outpin="${n.id}" cx="${n.x + 46}" cy="${n.y}" r="7" fill="#b6f36a" stroke="#0b0f0e" stroke-width="2" style="cursor:crosshair"/>
          </g>`;
        }
      });

      svg.innerHTML = html;

      // Update live analysis
      const outNode = nodes.find(n => n.kind === 'OUT');
      if (!outNode) {
        analysisEl.innerHTML = `<span style="color:var(--warn)">No hay nodo de Salida F en el lienzo.</span>`;
        truthEl.innerHTML = '';
        return;
      }
      const res = evalNode(outNode.id);
      if (res.err) {
        analysisEl.innerHTML = `<div class="alert-warn">${res.err}</div>`;
        truthEl.innerHTML = '';
        return;
      }
      if (res.disconnected) {
        analysisEl.innerHTML = `<span style="color:var(--text-muted)">Conecta todas las entradas de las compuertas hacia <strong>F</strong> para ver la ecuación y tabla de verdad.</span>`;
        truthEl.innerHTML = '';
        return;
      }

      try {
        const simp = FD.simplifyExpression(res.expr);
        analysisEl.innerHTML = `
          <div class="step-row"><span>Función exacta:</span><strong class="mono">${FD.astToHtml(simp.origAst)}</strong></div>
          <div class="step-row final"><span>Simplificada:</span><strong class="mono" style="color:var(--accent)">${FD.astToHtml(simp.finalAst)}</strong></div>
        `;
        if (simp.vars.length > 0) {
          const hdr = simp.vars.map(v => `<th>${v}</th>`).join('') + '<th>F</th>';
          const rws = simp.origTruth.map((val, i) => {
            const bits = simp.vars.map((_, b) => `<td>${(i >> (simp.vars.length - 1 - b)) & 1}</td>`).join('');
            return `<tr>${bits}<td class="${val ? 'val-1' : 'val-0'}">${val}</td></tr>`;
          }).join('');
          truthEl.innerHTML = `<table class="data-table"><thead><tr>${hdr}</tr></thead><tbody>${rws}</tbody></table>`;
        } else {
          truthEl.innerHTML = `<div class="mono" style="color:var(--accent)">Constante F = ${res.val}</div>`;
        }
      } catch (e) {
        analysisEl.innerHTML = `<span style="color:var(--warn)">${e.message}</span>`;
      }
    }

    function svgPoint(evt) {
      const rect = svg.getBoundingClientRect();
      return {
        x: ((evt.clientX - rect.left) / rect.width) * 920,
        y: ((evt.clientY - rect.top) / rect.height) * 460
      };
    }

    svg.addEventListener('mousedown', (e) => {
      const pt = svgPoint(e);
      const toggleId = e.target.getAttribute('data-toggle');
      if (toggleId) {
        const n = nodes.find(x => x.id === Number(toggleId));
        if (n) { n.val = n.val ? 0 : 1; render(); }
        return;
      }

      const outPin = e.target.getAttribute('data-outpin');
      if (outPin) {
        const n = nodes.find(x => x.id === Number(outPin));
        if (n) {
          const p = getPinPos(n, true);
          wiringFrom = { nodeId: n.id, x: p.x, y: p.y };
          mousePos = pt;
          render();
        }
        return;
      }

      const wireId = e.target.getAttribute('data-wire');
      if (wireId) {
        selectedId = Number(wireId);
        render();
        return;
      }

      const nodeGroup = e.target.closest('[data-node]');
      if (nodeGroup) {
        const nid = Number(nodeGroup.getAttribute('data-node'));
        selectedId = nid;
        const n = nodes.find(x => x.id === nid);
        draggingNode = n;
        dragOffset = { x: pt.x - n.x, y: pt.y - n.y };
        render();
      } else {
        selectedId = null;
        render();
      }
    });

    svg.addEventListener('mousemove', (e) => {
      const pt = svgPoint(e);
      if (draggingNode) {
        draggingNode.x = Math.max(50, Math.min(870, pt.x - dragOffset.x));
        draggingNode.y = Math.max(35, Math.min(425, pt.y - dragOffset.y));
        render();
      } else if (wiringFrom) {
        mousePos = pt;
        render();
      }
    });

    svg.addEventListener('mouseup', (e) => {
      if (wiringFrom) {
        const inPin = e.target.getAttribute('data-inpin');
        if (inPin) {
          const toId = Number(inPin);
          const pinIdx = Number(e.target.getAttribute('data-pinidx'));
          if (toId !== wiringFrom.nodeId) {
            wires = wires.filter(w => !(w.to === toId && w.pin === pinIdx));
            wires.push({ id: nextId++, from: wiringFrom.nodeId, to: toId, pin: pinIdx });
          }
        }
        wiringFrom = null;
        render();
      }
      draggingNode = null;
    });

    svg.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const wireId = e.target.getAttribute('data-wire');
      if (wireId) {
        wires = wires.filter(w => w.id !== Number(wireId));
        render();
        return;
      }
      const nodeGroup = e.target.closest('[data-node]');
      if (nodeGroup) {
        const nid = Number(nodeGroup.getAttribute('data-node'));
        const n = nodes.find(x => x.id === nid);
        if (n && n.kind !== 'OUT') {
          nodes = nodes.filter(x => x.id !== nid);
          wires = wires.filter(w => w.from !== nid && w.to !== nid);
          render();
        }
      }
    });

    root.querySelectorAll('.sb-add-in').forEach(btn => {
      btn.addEventListener('click', () => {
        const lbl = btn.dataset.var;
        if (nodes.some(n => n.kind === 'IN' && n.label === lbl)) return;
        nodes.push({ id: nextId++, kind: 'IN', label: lbl, val: 0, x: 80, y: 70 + (nodes.filter(n => n.kind === 'IN').length * 70) % 340 });
        render();
      });
    });

    root.querySelectorAll('.sb-add-gate').forEach(btn => {
      btn.addEventListener('click', () => {
        nodes.push({ id: nextId++, kind: 'GATE', gate: btn.dataset.gate, x: 380 + (nextId % 3) * 40, y: 120 + (nextId % 4) * 65 });
        render();
      });
    });

    document.getElementById('sbDeleteSel').addEventListener('click', () => {
      if (!selectedId) return;
      wires = wires.filter(w => w.id !== selectedId);
      const n = nodes.find(x => x.id === selectedId);
      if (n && n.kind !== 'OUT') {
        nodes = nodes.filter(x => x.id !== selectedId);
        wires = wires.filter(w => w.from !== selectedId && w.to !== selectedId);
      }
      selectedId = null;
      render();
    });

    document.getElementById('sbClear').addEventListener('click', () => {
      nodes = [{ id: nextId++, kind: 'OUT', label: 'F', x: 760, y: 220 }];
      wires = [];
      selectedId = null;
      render();
    });

    document.getElementById('sbEx1').addEventListener('click', loadPreset1);
    document.getElementById('sbEx2').addEventListener('click', loadPreset2);

    loadPreset1();
  }

  FD.initModule2 = function () {
    const container = document.getElementById('mod-boole');
    if (!container) return;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="module-title">Módulo 2 · Álgebra de Boole y Circuitos</h1>
          <p class="module-subtitle">Teoría de Floyd (Cap. 4), simplificador algebraico paso a paso y sandbox interactivo de compuertas</p>
        </div>
        <div class="subtabs">
          <button class="btn pill m2-subtab" data-sub="theory" aria-pressed="false">A. Teoría y Leyes</button>
          <button class="btn pill m2-subtab" data-sub="simplifier" aria-pressed="true">B. Simplificador + Circuito</button>
          <button class="btn pill m2-subtab" data-sub="sandbox" aria-pressed="false">C. Sandbox Interactivo</button>
        </div>
      </div>

      <div id="m2-sub-theory" class="card" style="display:none;">${buildSubTheoryHtml()}</div>
      <div id="m2-sub-simplifier" style="display:flex; flex-direction:column; gap:18px;"></div>
      <div id="m2-sub-sandbox" style="display:none; flex-direction:column; gap:18px;"></div>
    `;

    initSimplifier(document.getElementById('m2-sub-simplifier'));
    initSandbox(document.getElementById('m2-sub-sandbox'));

    const subTabs = container.querySelectorAll('.m2-subtab');
    const panes = {
      theory: document.getElementById('m2-sub-theory'),
      simplifier: document.getElementById('m2-sub-simplifier'),
      sandbox: document.getElementById('m2-sub-sandbox')
    };

    function switchBooleSub(target) {
      subTabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sub === target)));
      document.querySelectorAll('.subnav-btn[data-boole-sub]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.booleSub === target));
      });
      Object.keys(panes).forEach(k => {
        panes[k].style.display = k === target ? 'flex' : 'none';
      });
    }

    FD.switchBooleSub = switchBooleSub;

    subTabs.forEach(btn => {
      btn.addEventListener('click', () => switchBooleSub(btn.dataset.sub));
    });
  };
})(window.FDLab);
