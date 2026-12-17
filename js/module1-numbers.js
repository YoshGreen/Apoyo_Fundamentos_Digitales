(function (FD) {
  const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  const EXAM_EXAMPLES = [
    { label: '25.625 (Base 10 → 2)', val: '25.625', from: 10, to: 2 },
    { label: '1A.F (Base 16 → 2)', val: '1A.F', from: 16, to: 2 },
    { label: '10110.101 (Base 2 → 16)', val: '10110.101', from: 2, to: 16 },
    { label: '347.25 (Base 8 → 2)', val: '347.25', from: 8, to: 2 },
    { label: '0.1 (Base 10 → 2 · Periódica)', val: '0.1', from: 10, to: 2 }
  ];

  function charToVal(ch) {
    return DIGITS.indexOf(ch.toUpperCase());
  }

  function valToChar(v) {
    return DIGITS[v] || '?';
  }

  function buildQuickTable() {
    let rows = '';
    for (let i = 0; i < 16; i++) {
      rows += `<tr>
        <td class="val-1">${i}</td>
        <td>${i.toString(2).padStart(4, '0')}</td>
        <td>${i.toString(8)}</td>
        <td style="color:var(--blue)">${i.toString(16).toUpperCase()}</td>
      </tr>`;
    }
    return `<table class="data-table">
      <thead><tr><th>Dec (10)</th><th>Bin (2)</th><th>Oct (8)</th><th>Hex (16)</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
  }

  function convertNumber(rawInput, fromBase, toBase) {
    const clean = rawInput.trim().toUpperCase().replace(',', '.');
    if (!clean) return { error: 'Ingresa un número para convertir.' };

    const parts = clean.split('.');
    if (parts.length > 2) return { error: 'Formato inválido: solo se permite un punto decimal/fraccionario.' };

    const intStr = parts[0] === '' ? '0' : parts[0];
    const fracStr = parts[1] || '';

    // Validate digits
    for (const ch of intStr + fracStr) {
      const v = charToVal(ch);
      if (v === -1 || v >= fromBase) {
        return { error: `El dígito "${ch}" no es válido en Base ${fromBase} (dígitos permitidos: 0–${valToChar(fromBase - 1)}).` };
      }
    }

    // Step 1: Origin -> Base 10 (Polynomial expansion)
    let intVal = 0;
    const polyTerms = [];
    for (let i = 0; i < intStr.length; i++) {
      const d = charToVal(intStr[i]);
      const power = intStr.length - 1 - i;
      intVal += d * Math.pow(fromBase, power);
      polyTerms.push(`${d}×${fromBase}<sup>${power}</sup>`);
    }

    let fracVal = 0;
    for (let i = 0; i < fracStr.length; i++) {
      const d = charToVal(fracStr[i]);
      const power = -(i + 1);
      fracVal += d * Math.pow(fromBase, power);
      polyTerms.push(`${d}×${fromBase}<sup>${power}</sup>`);
    }

    const totalDec = intVal + fracVal;

    // Step 2: Base 10 -> Target Base
    // Integer divisions
    const divRows = [];
    let q = intVal;
    const intDigits = [];
    if (q === 0) {
      divRows.push({ dividend: 0, divisor: toBase, quotient: 0, rem: 0, remChar: '0' });
      intDigits.push('0');
    } else {
      while (q > 0) {
        const rem = q % toBase;
        const nextQ = Math.floor(q / toBase);
        const remChar = valToChar(rem);
        divRows.push({ dividend: q, divisor: toBase, quotient: nextQ, rem, remChar });
        intDigits.unshift(remChar);
        q = nextQ;
      }
    }

    // Fractional multiplications (limit 10 digits)
    const multRows = [];
    const fracDigits = [];
    let f = fracVal;
    let periodic = false;
    const MAX_FRAC = 10;
    if (fracStr.length > 0 && f > 0) {
      for (let step = 0; step < MAX_FRAC; step++) {
        if (f < 1e-12) break;
        const prod = f * toBase;
        const digitInt = Math.floor(prod + 1e-12);
        const nextF = Math.max(0, prod - digitInt);
        const dChar = valToChar(digitInt);
        multRows.push({
          factor: f.toFixed(6).replace(/\.?0+$/, ''),
          base: toBase,
          product: prod.toFixed(6).replace(/\.?0+$/, ''),
          intPart: `${digitInt} (${dChar})`
        });
        fracDigits.push(dChar);
        f = nextF;
        if (step === MAX_FRAC - 1 && f > 1e-9) {
          periodic = true;
        }
      }
    }

    const outInt = intDigits.join('');
    const outFrac = fracDigits.length > 0 ? '.' + fracDigits.join('') : '';
    const resultStr = outInt + outFrac + (periodic ? '…' : '');

    return {
      clean,
      intStr,
      fracStr,
      polyHtml: polyTerms.join(' + ') + ` = <strong style="color:var(--accent)">${Number(totalDec.toFixed(10))}</strong>`,
      totalDec,
      divRows,
      multRows,
      periodic,
      resultStr,
      outInt,
      outFrac: fracDigits.join('')
    };
  }

  function buildDirectShortcut(intStr, fracStr, fromBase, toBase) {
    const isBinToPow = fromBase === 2 && (toBase === 8 || toBase === 16);
    const isPowToBin = (fromBase === 8 || fromBase === 16) && toBase === 2;
    if (!isBinToPow && !isPowToBin) return '';

    const groupSize = (fromBase === 8 || toBase === 8) ? 3 : 4;
    let html = `<div class="subcard" style="border-color: rgba(94,224,197,0.35);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <strong style="color:var(--teal)">Atajo Directo (Bloques de ${groupSize} bits)</strong>
        <span class="badge blue">Sin pasar por Base 10</span>
      </div>`;

    if (isBinToPow) {
      const padIntLen = Math.ceil(intStr.length / groupSize) * groupSize;
      const paddedInt = intStr.padStart(padIntLen, '0');
      const padFracLen = fracStr ? Math.ceil(fracStr.length / groupSize) * groupSize : 0;
      const paddedFrac = fracStr ? fracStr.padEnd(padFracLen, '0') : '';

      const renderGroups = (str) => {
        const chunks = [];
        for (let i = 0; i < str.length; i += groupSize) {
          const blk = str.slice(i, i + groupSize);
          const col = FD.COLORS[(i / groupSize) % FD.COLORS.length];
          const val = valToChar(parseInt(blk, 2));
          chunks.push(`<span class="bit-group" style="background:rgba(255,255,255,0.04); border:1px solid ${col}; color:${col}">${blk} → ${val}</span>`);
        }
        return chunks.join(' ');
      };

      html += `<div><span style="color:var(--text-dim); font-size:13px;">Parte entera (agrupada de der. a izq.):</span><div style="margin-top:4px">${renderGroups(paddedInt)}</div></div>`;
      if (paddedFrac) {
        html += `<div style="margin-top:8px"><span style="color:var(--text-dim); font-size:13px;">Parte fraccionaria (agrupada de izq. a der.):</span><div style="margin-top:4px">${renderGroups(paddedFrac)}</div></div>`;
      }
    } else {
      // Octal/Hex -> Binario
      const renderDigits = (str) => str.split('').map((ch, idx) => {
        const col = FD.COLORS[idx % FD.COLORS.length];
        const bin = charToVal(ch).toString(2).padStart(groupSize, '0');
        return `<span class="bit-group" style="background:rgba(255,255,255,0.04); border:1px solid ${col}; color:${col}">${ch} → ${bin}</span>`;
      }).join(' ');

      html += `<div><span style="color:var(--text-dim); font-size:13px;">Cada dígito equivale a ${groupSize} bits:</span><div style="margin-top:6px">${renderDigits(intStr)}${fracStr ? ' <span class="mono" style="font-size:18px">.</span> ' + renderDigits(fracStr) : ''}</div></div>`;
    }

    html += `</div>`;
    return html;
  }

  FD.initModule1 = function () {
    const container = document.getElementById('mod-numbers');
    if (!container) return;

    let state = {
      val: '25.625',
      from: 10,
      to: 2
    };

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="module-title">Módulo 1 · Sistemas Numéricos</h1>
          <p class="module-subtitle">Conversión universal (Base 2 a Base 36) con parte fraccionaria y resolución didáctica paso a paso</p>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <select id="m1ExamSelect" class="select" aria-label="Cargar ejemplo de examen">
            <option value="">Cargar ejemplo de examen...</option>
            ${EXAM_EXAMPLES.map((ex, i) => `<option value="${i}">${ex.label}</option>`).join('')}
          </select>
        </div>
      </div>

      <details class="theory-box">
        <summary>
          <span>Teoría Rápida · Teorema Fundamental de la Numeración y Tabla 0–15</span>
          <span class="badge">Desplegar / Colapsar</span>
        </summary>
        <div class="grid-2">
          <div class="subcard">
            <strong style="color:var(--accent)">Teorema Fundamental de la Numeración (TFN)</strong>
            <p style="color:var(--text-muted); font-size:14px; margin:8px 0; line-height:1.5;">
              Todo número en base <strong>$b$</strong> se expresa como la suma ponderada de sus dígitos multiplicados por la potencia de su posición:
            </p>
            <div class="step-row final" style="font-size:14px;">
              <span>N<sub>b</sub> = ∑ d<sub>i</sub> · b<sup>i</sup> = … + d<sub>2</sub>b<sup>2</sup> + d<sub>1</sub>b<sup>1</sup> + d<sub>0</sub>b<sup>0</sup> + d<sub>-1</sub>b<sup>-1</sup> + …</span>
            </div>
            <ul style="margin-top:10px; padding-left:18px; color:var(--text-muted); font-size:13px; line-height:1.6;">
              <li><strong>Binario (Base 2):</strong> {0, 1} — lenguaje nativo del hardware digital.</li>
              <li><strong>Octal (Base 8):</strong> {0–7} — agrupa 3 bits por dígito.</li>
              <li><strong>Hexadecimal (Base 16):</strong> {0–9, A–F} — agrupa 4 bits (1 nibble) por dígito.</li>
            </ul>
          </div>
          <div class="subcard" style="max-height:240px; overflow-y:auto;">
            ${buildQuickTable()}
          </div>
        </div>
      </details>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">Calculadora Universal de Cambio de Base</h2>
          <span class="badge">Bases 2 a 36 · Enteros y Fracciones</span>
        </div>

        <div class="grid-2" style="align-items:end;">
          <div>
            <label for="m1Input" style="display:block; color:var(--text-muted); font-size:13px; margin-bottom:6px;">Número a convertir (ej. 25.625, 1A.F, 10110.101)</label>
            <input id="m1Input" class="input mono-lg" style="width:100%;" value="${state.val}" autocomplete="off" />
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:end;">
            <div style="flex:1; min-width:120px;">
              <label for="m1From" style="display:block; color:var(--text-muted); font-size:13px; margin-bottom:6px;">Base Origen (2–36)</label>
              <input id="m1From" type="number" min="2" max="36" class="input" style="width:100%;" value="${state.from}" />
            </div>
            <button id="m1SwapBtn" class="btn" title="Intercambiar bases">⇄</button>
            <div style="flex:1; min-width:120px;">
              <label for="m1To" style="display:block; color:var(--text-muted); font-size:13px; margin-bottom:6px;">Base Destino (2–36)</label>
              <input id="m1To" type="number" min="2" max="36" class="input" style="width:100%;" value="${state.to}" />
            </div>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="color:var(--text-dim); font-size:13px;">Origen rápido:</span>
            ${[2, 8, 10, 16].map(b => `<button class="btn sm m1-quick-from" data-base="${b}" aria-pressed="${state.from === b}">Base ${b}</button>`).join('')}
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="color:var(--text-dim); font-size:13px;">Destino rápido:</span>
            ${[2, 8, 10, 16].map(b => `<button class="btn sm m1-quick-to" data-base="${b}" aria-pressed="${state.to === b}">Base ${b}</button>`).join('')}
          </div>
        </div>

        <div id="m1Error" class="alert-warn" style="display:none;" aria-live="polite"></div>

        <div id="m1ResultBox" class="step-row final" style="padding:18px 20px;">
          <div>
            <div style="font-size:12px; color:var(--text-dim); font-family:var(--font-ui);">RESULTADO EQUIVALENTE</div>
            <div id="m1ResultText" style="font-size:clamp(22px, 2.2vw, 32px); font-weight:700; color:var(--accent); word-break:break-all;"></div>
          </div>
          <span id="m1ResultBadge" class="badge"></span>
        </div>
      </section>

      <section id="m1StepsCard" class="card">
        <div class="card-header">
          <h2 class="card-title">Resolución Didáctica Paso a Paso</h2>
          <span class="badge blue">Método Floyd</span>
        </div>
        <div id="m1StepsBody" style="display:flex; flex-direction:column; gap:16px;"></div>
      </section>
    `;

    const inputEl = document.getElementById('m1Input');
    const fromEl = document.getElementById('m1From');
    const toEl = document.getElementById('m1To');
    const errEl = document.getElementById('m1Error');
    const resBox = document.getElementById('m1ResultBox');
    const resText = document.getElementById('m1ResultText');
    const resBadge = document.getElementById('m1ResultBadge');
    const stepsCard = document.getElementById('m1StepsCard');
    const stepsBody = document.getElementById('m1StepsBody');

    function render() {
      state.val = inputEl.value;
      state.from = Math.max(2, Math.min(36, parseInt(fromEl.value, 10) || 10));
      state.to = Math.max(2, Math.min(36, parseInt(toEl.value, 10) || 2));

      container.querySelectorAll('.m1-quick-from').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.base) === state.from)));
      container.querySelectorAll('.m1-quick-to').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.base) === state.to)));

      const out = convertNumber(state.val, state.from, state.to);
      if (out.error) {
        errEl.style.display = 'block';
        errEl.textContent = out.error;
        resBox.style.display = 'none';
        stepsCard.style.display = 'none';
        return;
      }

      errEl.style.display = 'none';
      resBox.style.display = 'flex';
      stepsCard.style.display = 'flex';
      resText.innerHTML = `${FD.escapeHtml(out.resultStr)}<sub>(${state.to})</sub>`;
      resBadge.textContent = `Base ${state.from} → Base ${state.to}`;

      let stepsHtml = '';

      // Paso 1: Expansión polinómica
      stepsHtml += `<div class="subcard">
        <div style="font-weight:700; color:var(--blue); margin-bottom:8px;">Paso 1 · Origen (Base ${state.from}) → Base 10 (Expansión Polinómica)</div>
        <div class="mono" style="font-size:14px; line-height:1.7; word-break:break-word;">${out.polyHtml}</div>
      </div>`;

      // Paso 2: Divisiones sucesivas (Entero)
      if (state.to !== 10) {
        const divTableRows = out.divRows.map(r => `<tr>
          <td>${r.dividend} ÷ ${r.divisor}</td>
          <td>${r.quotient}</td>
          <td class="val-1">${r.rem} (${r.remChar})</td>
        </tr>`).join('');

        stepsHtml += `<div class="grid-2">
          <div class="subcard">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong style="color:var(--accent)">Paso 2A · Parte Entera (Divisiones entre ${state.to})</strong>
              <span class="badge">↑ Leer de abajo hacia arriba</span>
            </div>
            <table class="data-table">
              <thead><tr><th>Dividendo ÷ Base</th><th>Cociente</th><th>Residuo</th></tr></thead>
              <tbody>${divTableRows}</tbody>
            </table>
            <div style="margin-top:8px; font-size:13px; color:var(--text-muted);" class="mono">Lectura inversa: <strong style="color:var(--accent)">${out.outInt}</strong></div>
          </div>`;

        if (out.multRows.length > 0) {
          const multTableRows = out.multRows.map(r => `<tr>
            <td>${r.factor} × ${r.base}</td>
            <td>${r.product}</td>
            <td class="val-1">${r.intPart}</td>
          </tr>`).join('');
          stepsHtml += `<div class="subcard">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <strong style="color:var(--accent)">Paso 2B · Parte Fraccionaria (× ${state.to})</strong>
              <span class="badge">↓ Leer de arriba hacia abajo</span>
            </div>
            <table class="data-table">
              <thead><tr><th>Fracción × Base</th><th>Producto</th><th>Parte Entera</th></tr></thead>
              <tbody>${multTableRows}</tbody>
            </table>
            ${out.periodic ? `<div style="margin-top:8px; font-size:12px; color:var(--warn);">Fracción periódica/infinita: truncada a 10 dígitos para claridad.</div>` : ''}
          </div>`;
        } else {
          stepsHtml += `<div class="subcard" style="display:flex; align-items:center; justify-content:center; color:var(--text-dim);">
            Sin parte fraccionaria que multiplicar.
          </div>`;
        }
        stepsHtml += `</div>`;
      }

      // Atajo directo
      stepsHtml += buildDirectShortcut(out.intStr, out.fracStr, state.from, state.to);

      stepsBody.innerHTML = stepsHtml;
    }

    inputEl.addEventListener('input', render);
    fromEl.addEventListener('input', render);
    toEl.addEventListener('input', render);

    container.querySelectorAll('.m1-quick-from').forEach(btn => {
      btn.addEventListener('click', () => {
        fromEl.value = btn.dataset.base;
        render();
      });
    });

    container.querySelectorAll('.m1-quick-to').forEach(btn => {
      btn.addEventListener('click', () => {
        toEl.value = btn.dataset.base;
        render();
      });
    });

    document.getElementById('m1SwapBtn').addEventListener('click', () => {
      const prevFrom = fromEl.value;
      fromEl.value = toEl.value;
      toEl.value = prevFrom;
      render();
    });

    document.getElementById('m1ExamSelect').addEventListener('change', (e) => {
      if (e.target.value === '') return;
      const ex = EXAM_EXAMPLES[Number(e.target.value)];
      inputEl.value = ex.val;
      fromEl.value = ex.from;
      toEl.value = ex.to;
      render();
    });

    render();
  };
})(window.FDLab);
