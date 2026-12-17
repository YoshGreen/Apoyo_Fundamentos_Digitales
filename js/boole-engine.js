(function (FD) {
  // Tokenizer & Parser for Boolean Expressions
  // Supports: A-Z, 0, 1, ', !, ~, *, ·, +, ^, ⊕, (, ), implicit multiplication AB, A(B+C)
  function tokenize(input) {
    const tokens = [];
    const s = input.replace(/\s+/g, '');
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (/[A-Za-z]/.test(ch)) {
        tokens.push({ type: 'VAR', value: ch.toUpperCase() });
      } else if (ch === '0' || ch === '1') {
        tokens.push({ type: 'CONST', value: Number(ch) });
      } else if (ch === '!' || ch === '~') {
        tokens.push({ type: 'PREFIX_NOT' });
      } else if (ch === "'") {
        tokens.push({ type: 'POSTFIX_NOT' });
      } else if (ch === '*' || ch === '·' || ch === '&' || ch === '.') {
        tokens.push({ type: 'AND' });
      } else if (ch === '+' || ch === '|') {
        tokens.push({ type: 'OR' });
      } else if (ch === '^' || ch === '⊕') {
        tokens.push({ type: 'XOR' });
      } else if (ch === '(') {
        tokens.push({ type: 'LPAREN' });
      } else if (ch === ')') {
        tokens.push({ type: 'RPAREN' });
      } else {
        throw new Error(`Símbolo no reconocido: "${ch}"`);
      }
    }

    // Insert implicit ANDs: VAR/CONST/RPAREN/POSTFIX_NOT followed by VAR/CONST/LPAREN/PREFIX_NOT
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const curr = tokens[i];
      out.push(curr);
      if (i + 1 < tokens.length) {
        const next = tokens[i + 1];
        const leftCanEnd = curr.type === 'VAR' || curr.type === 'CONST' || curr.type === 'RPAREN' || curr.type === 'POSTFIX_NOT';
        const rightCanStart = next.type === 'VAR' || next.type === 'CONST' || next.type === 'LPAREN' || next.type === 'PREFIX_NOT';
        if (leftCanEnd && rightCanStart) {
          out.push({ type: 'AND' });
        }
      }
    }
    return out;
  }

  function parseExpression(input) {
    const tokens = tokenize(input);
    if (tokens.length === 0) throw new Error('Ingresa una expresión booleana.');
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseOr() {
      let left = parseXor();
      while (peek() && peek().type === 'OR') {
        consume();
        const right = parseXor();
        left = { type: 'OR', left, right };
      }
      return left;
    }

    function parseXor() {
      let left = parseAnd();
      while (peek() && peek().type === 'XOR') {
        consume();
        const right = parseAnd();
        left = { type: 'XOR', left, right };
      }
      return left;
    }

    function parseAnd() {
      let left = parseUnary();
      while (peek() && peek().type === 'AND') {
        consume();
        const right = parseUnary();
        left = { type: 'AND', left, right };
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === 'PREFIX_NOT') {
        consume();
        return { type: 'NOT', child: parseUnary() };
      }
      let node = parsePrimary();
      while (peek() && peek().type === 'POSTFIX_NOT') {
        consume();
        node = { type: 'NOT', child: node };
      }
      return node;
    }

    function parsePrimary() {
      const t = peek();
      if (!t) throw new Error('Expresión incompleta al final.');
      if (t.type === 'VAR') { consume(); return { type: 'VAR', name: t.value }; }
      if (t.type === 'CONST') { consume(); return { type: 'CONST', value: t.value }; }
      if (t.type === 'LPAREN') {
        consume();
        const expr = parseOr();
        if (!peek() || peek().type !== 'RPAREN') throw new Error('Falta un paréntesis de cierre ")".');
        consume();
        return expr;
      }
      throw new Error(`Token inesperado: ${t.type}`);
    }

    const ast = parseOr();
    if (pos < tokens.length) throw new Error('Sintaxis inválida cerca de un paréntesis o operador.');
    return ast;
  }

  function getVars(ast, set = new Set()) {
    if (!ast) return set;
    if (ast.type === 'VAR') set.add(ast.name);
    if (ast.child) getVars(ast.child, set);
    if (ast.left) getVars(ast.left, set);
    if (ast.right) getVars(ast.right, set);
    return set;
  }

  function evalAst(ast, env) {
    switch (ast.type) {
      case 'CONST': return ast.value;
      case 'VAR': return env[ast.name] ? 1 : 0;
      case 'NOT': return evalAst(ast.child, env) ? 0 : 1;
      case 'AND': return (evalAst(ast.left, env) & evalAst(ast.right, env));
      case 'OR': return (evalAst(ast.left, env) | evalAst(ast.right, env));
      case 'XOR': return (evalAst(ast.left, env) ^ evalAst(ast.right, env));
      default: return 0;
    }
  }

  function astEqual(a, b) {
    if (!a || !b || a.type !== b.type) return false;
    if (a.type === 'CONST') return a.value === b.value;
    if (a.type === 'VAR') return a.name === b.name;
    if (a.type === 'NOT') return astEqual(a.child, b.child);
    return (astEqual(a.left, b.left) && astEqual(a.right, b.right)) ||
           (astEqual(a.left, b.right) && astEqual(a.right, b.left));
  }

  function isComplementPair(a, b) {
    return (a.type === 'NOT' && astEqual(a.child, b)) || (b.type === 'NOT' && astEqual(b.child, a));
  }

  function cloneAst(n) {
    return JSON.parse(JSON.stringify(n));
  }

  function countGates(ast) {
    if (!ast || ast.type === 'VAR' || ast.type === 'CONST') return 0;
    if (ast.type === 'NOT') return 1 + countGates(ast.child);
    return 1 + countGates(ast.left) + countGates(ast.right);
  }

  // Flatten associative ops
  function flattenOp(node, opType) {
    if (node.type !== opType) return [node];
    return [...flattenOp(node.left, opType), ...flattenOp(node.right, opType)];
  }

  function rebuildOp(items, opType) {
    if (items.length === 1) return items[0];
    return items.slice(1).reduce((acc, cur) => ({ type: opType, left: acc, right: cur }), items[0]);
  }

  function astSignature(node) {
    if (node.type === 'CONST') return String(node.value);
    if (node.type === 'VAR') return node.name;
    if (node.type === 'NOT') return `!(${astSignature(node.child)})`;
    return `(${astSignature(node.left)}${node.type}${astSignature(node.right)})`;
  }

  // Single-pass algebraic rule application returning { node, rule } or null
  function applyOneRule(node) {
    if (!node) return null;

    // 1. Expand XOR if present: A ^ B = A'B + AB'
    if (node.type === 'XOR') {
      return {
        node: {
          type: 'OR',
          left: { type: 'AND', left: { type: 'NOT', child: cloneAst(node.left) }, right: cloneAst(node.right) },
          right: { type: 'AND', left: cloneAst(node.left), right: { type: 'NOT', child: cloneAst(node.right) } }
        },
        rule: 'Definición XOR: A⊕B = A\'B + AB\''
      };
    }

    // 2. NOT rules (Double negation, Const negation, DeMorgan)
    if (node.type === 'NOT') {
      const c = node.child;
      if (c.type === 'CONST') {
        return { node: { type: 'CONST', value: c.value ? 0 : 1 }, rule: 'Negación de constante' };
      }
      if (c.type === 'NOT') {
        return { node: cloneAst(c.child), rule: 'Regla 9: Doble Negación (A\'\' = A)' };
      }
      if (c.type === 'AND') {
        return {
          node: { type: 'OR', left: { type: 'NOT', child: cloneAst(c.left) }, right: { type: 'NOT', child: cloneAst(c.right) } },
          rule: 'Teorema de DeMorgan: (A·B)\' = A\' + B\''
        };
      }
      if (c.type === 'OR') {
        return {
          node: { type: 'AND', left: { type: 'NOT', child: cloneAst(c.left) }, right: { type: 'NOT', child: cloneAst(c.right) } },
          rule: 'Teorema de DeMorgan: (A+B)\' = A\'·B\''
        };
      }
      const sub = applyOneRule(c);
      if (sub) return { node: { type: 'NOT', child: sub.node }, rule: sub.rule };
      return null;
    }

    // 3. AND rules
    if (node.type === 'AND') {
      // Recurse children first if NOT/XOR/OR inside? Wait: distribute AND over OR
      const factors = flattenOp(node, 'AND');

      // Check constants: A * 0 = 0, A * 1 = A
      if (factors.some(f => f.type === 'CONST' && f.value === 0)) {
        return { node: { type: 'CONST', value: 0 }, rule: 'Regla 3: Anulación AND (A·0 = 0)' };
      }
      if (factors.length > 1 && factors.some(f => f.type === 'CONST' && f.value === 1)) {
        const filtered = factors.filter(f => !(f.type === 'CONST' && f.value === 1));
        return {
          node: filtered.length ? rebuildOp(filtered, 'AND') : { type: 'CONST', value: 1 },
          rule: 'Regla 4: Identidad AND (A·1 = A)'
        };
      }

      // Check Complement: A * A' = 0
      for (let i = 0; i < factors.length; i++) {
        for (let j = i + 1; j < factors.length; j++) {
          if (isComplementPair(factors[i], factors[j])) {
            return { node: { type: 'CONST', value: 0 }, rule: 'Regla 8: Complemento AND (A·A\' = 0)' };
          }
        }
      }

      // Check Idempotence: A * A = A
      for (let i = 0; i < factors.length; i++) {
        for (let j = i + 1; j < factors.length; j++) {
          if (astEqual(factors[i], factors[j])) {
            const next = factors.filter((_, idx) => idx !== j);
            return { node: rebuildOp(next, 'AND'), rule: 'Regla 7: Idempotencia AND (A·A = A)' };
          }
        }
      }

      // Try simplifying inside a child
      const subL = applyOneRule(node.left);
      if (subL) return { node: { type: 'AND', left: subL.node, right: cloneAst(node.right) }, rule: subL.rule };
      const subR = applyOneRule(node.right);
      if (subR) return { node: { type: 'AND', left: cloneAst(node.left), right: subR.node }, rule: subR.rule };

      // Distributive law: A(B+C) = AB + AC
      if (node.right.type === 'OR') {
        return {
          node: {
            type: 'OR',
            left: { type: 'AND', left: cloneAst(node.left), right: cloneAst(node.right.left) },
            right: { type: 'AND', left: cloneAst(node.left), right: cloneAst(node.right.right) }
          },
          rule: 'Ley Distributiva: A(B+C) = AB + AC'
        };
      }
      if (node.left.type === 'OR') {
        return {
          node: {
            type: 'OR',
            left: { type: 'AND', left: cloneAst(node.left.left), right: cloneAst(node.right) },
            right: { type: 'AND', left: cloneAst(node.left.right), right: cloneAst(node.right) }
          },
          rule: 'Ley Distributiva: (A+B)C = AC + BC'
        };
      }
      return null;
    }

    // 4. OR rules
    if (node.type === 'OR') {
      // Simplify children first
      const subL = applyOneRule(node.left);
      if (subL) return { node: { type: 'OR', left: subL.node, right: cloneAst(node.right) }, rule: subL.rule };
      const subR = applyOneRule(node.right);
      if (subR) return { node: { type: 'OR', left: cloneAst(node.left), right: subR.node }, rule: subR.rule };

      const terms = flattenOp(node, 'OR');

      // Regla 2: A + 1 = 1
      if (terms.some(t => t.type === 'CONST' && t.value === 1)) {
        return { node: { type: 'CONST', value: 1 }, rule: 'Regla 2: Anulación OR (A + 1 = 1)' };
      }
      // Regla 1: A + 0 = A
      if (terms.length > 1 && terms.some(t => t.type === 'CONST' && t.value === 0)) {
        const filtered = terms.filter(t => !(t.type === 'CONST' && t.value === 0));
        return {
          node: filtered.length ? rebuildOp(filtered, 'OR') : { type: 'CONST', value: 0 },
          rule: 'Regla 1: Identidad OR (A + 0 = A)'
        };
      }

      // Regla 6: A + A' = 1
      for (let i = 0; i < terms.length; i++) {
        for (let j = i + 1; j < terms.length; j++) {
          if (isComplementPair(terms[i], terms[j])) {
            return { node: { type: 'CONST', value: 1 }, rule: 'Regla 6: Complemento OR (A + A\' = 1)' };
          }
        }
      }

      // Regla 5: A + A = A
      for (let i = 0; i < terms.length; i++) {
        for (let j = i + 1; j < terms.length; j++) {
          if (astEqual(terms[i], terms[j])) {
            const next = terms.filter((_, idx) => idx !== j);
            return { node: rebuildOp(next, 'OR'), rule: 'Regla 5: Idempotencia OR (A + A = A)' };
          }
        }
      }

      // Regla 10: Absorción A + AB = A
      for (let i = 0; i < terms.length; i++) {
        const fA = flattenOp(terms[i], 'AND');
        for (let j = 0; j < terms.length; j++) {
          if (i === j) continue;
          const fB = flattenOp(terms[j], 'AND');
          if (fA.length < fB.length && fA.every(fa => fB.some(fb => astEqual(fa, fb)))) {
            const next = terms.filter((_, idx) => idx !== j);
            return { node: rebuildOp(next, 'OR'), rule: 'Regla 10: Absorción (A + AB = A)' };
          }
        }
      }

      // Regla 11: A + A'B = A + B
      for (let i = 0; i < terms.length; i++) {
        if (terms[i].type === 'VAR' || terms[i].type === 'NOT') {
          for (let j = 0; j < terms.length; j++) {
            if (i === j) continue;
            const fB = flattenOp(terms[j], 'AND');
            const compIdx = fB.findIndex(fb => isComplementPair(terms[i], fb));
            if (compIdx !== -1 && fB.length >= 2) {
              const rem = fB.filter((_, idx) => idx !== compIdx);
              const next = terms.map((t, idx) => idx === j ? rebuildOp(rem, 'AND') : t);
              return { node: rebuildOp(next, 'OR'), rule: 'Regla 11: Reducción (A + A\'B = A + B)' };
            }
          }
        }
      }

      // Adyacencia lógica: XY + XY' = X
      for (let i = 0; i < terms.length; i++) {
        const fA = flattenOp(terms[i], 'AND');
        for (let j = i + 1; j < terms.length; j++) {
          const fB = flattenOp(terms[j], 'AND');
          if (fA.length === fB.length && fA.length >= 2) {
            let diffCount = 0;
            let diffIdxA = -1;
            const usedB = new Set();
            fA.forEach((fa, idxA) => {
              const matchB = fB.findIndex((fb, idxB) => !usedB.has(idxB) && astEqual(fa, fb));
              if (matchB !== -1) {
                usedB.add(matchB);
              } else {
                diffCount++;
                diffIdxA = idxA;
              }
            });
            if (diffCount === 1) {
              const remBIdx = fB.findIndex((_, idxB) => !usedB.has(idxB));
              if (remBIdx !== -1 && isComplementPair(fA[diffIdxA], fB[remBIdx])) {
                const common = fA.filter((_, idx) => idx !== diffIdxA);
                const next = terms.filter((_, idx) => idx !== j);
                next[i] = rebuildOp(common, 'AND');
                return { node: rebuildOp(next, 'OR'), rule: 'Factorización + Complemento (AB + AB\' = A)' };
              }
            }
          }
        }
      }
    }
    return null;
  }

  // Exact Quine-McCluskey fallback if algebraic steps leave any redundant terms
  function exactMinimizeFromTruth(vars, truthValues) {
    const n = vars.length;
    if (truthValues.every(v => v === 0)) return { constVal: 0, terms: [] };
    if (truthValues.every(v => v === 1)) return { constVal: 1, terms: [] };

    const total = 1 << n;
    const fullMask = total - 1;
    const need = [];
    truthValues.forEach((v, i) => { if (v === 1) need.push(i); });

    const cubes = [];
    for (let mask = 0; mask <= fullMask; mask++) {
      for (let val = 0; val <= fullMask; val++) {
        if ((val & mask) !== val) continue;
        const cov = [];
        for (let m = 0; m < total; m++) if ((m & mask) === val) cov.push(m);
        if (cov.every(m => truthValues[m] === 1)) cubes.push({ mask, val, cov });
      }
    }
    const primes = cubes.filter(c => !cubes.some(d => d !== c && d.cov.length > c.cov.length && c.cov.every(m => d.cov.includes(m))));
    let best = null, bestCost = 1e9;
    const walk = (chosen, cost) => {
      if (cost >= bestCost) return;
      const miss = need.find(m => !chosen.some(c => c.cov.includes(m)));
      if (miss === undefined) { best = chosen; bestCost = cost; return; }
      primes.filter(p => p.cov.includes(miss)).forEach(p => {
        let lits = 0;
        for (let b = 0; b < n; b++) if (p.mask & (1 << b)) lits++;
        walk(chosen.concat(p), cost + 100 + lits);
      });
    };
    walk([], 0);

    const terms = (best || []).map(c => {
      const lits = [];
      for (let i = 0; i < n; i++) {
        const bit = 1 << (n - 1 - i);
        if (c.mask & bit) {
          lits.push({ name: vars[i], neg: (c.val & bit) === 0 });
        }
      }
      return lits;
    });
    return { constVal: null, terms };
  }

  function termsToAst(terms, constVal) {
    if (constVal === 0 || constVal === 1) return { type: 'CONST', value: constVal };
    const andNodes = terms.map(lits => {
      const nodes = lits.map(l => l.neg ? { type: 'NOT', child: { type: 'VAR', name: l.name } } : { type: 'VAR', name: l.name });
      return rebuildOp(nodes, 'AND');
    });
    return rebuildOp(andNodes, 'OR');
  }

  FD.simplifyExpression = function (rawInput) {
    const origAst = parseExpression(rawInput);
    const vars = Array.from(getVars(origAst)).sort();
    const n = vars.length;
    if (n > 5) throw new Error('Máximo 5 variables para tabla de verdad en vivo.');

    // Compute original truth table
    const totalRows = 1 << n;
    const origTruth = [];
    for (let i = 0; i < totalRows; i++) {
      const env = {};
      for (let b = 0; b < n; b++) {
        env[vars[b]] = (i >> (n - 1 - b)) & 1;
      }
      origTruth.push(evalAst(origAst, env));
    }

    const steps = [{ ast: cloneAst(origAst), rule: 'Expresión original' }];
    let curr = cloneAst(origAst);
    const seen = new Set([astSignature(curr)]);

    for (let iter = 0; iter < 35; iter++) {
      const res = applyOneRule(curr);
      if (!res) break;
      const sig = astSignature(res.node);
      if (seen.has(sig)) break;
      seen.add(sig);
      curr = res.node;
      steps.push({ ast: cloneAst(curr), rule: res.rule });
    }

    // Check if Quine-McCluskey gives an even smaller SOP
    const qm = exactMinimizeFromTruth(vars, origTruth);
    const qmAst = termsToAst(qm.terms, qm.constVal);
    if (countGates(qmAst) < countGates(curr)) {
      curr = qmAst;
      steps.push({ ast: cloneAst(curr), rule: 'Minimización Canónica (Implicantes Primos)' });
    }

    // Verify 100% equivalence
    const simpTruth = [];
    let equivalent = true;
    for (let i = 0; i < totalRows; i++) {
      const env = {};
      for (let b = 0; b < n; b++) env[vars[b]] = (i >> (n - 1 - b)) & 1;
      const val = evalAst(curr, env);
      simpTruth.push(val);
      if (val !== origTruth[i]) equivalent = false;
    }

    // Build circuit terms from final AST or QM
    const circuitData = countGates(curr) <= countGates(qmAst) && curr.type !== 'CONST'
      ? qm
      : qm;

    // Actually extract terms directly from curr if it's already SOP, else use qm
    let finalTerms = qm.terms;
    let finalConst = curr.type === 'CONST' ? curr.value : qm.constVal;

    const origGates = countGates(origAst);
    const simpGates = countGates(curr);
    const savingsPct = origGates > 0 ? Math.max(0, Math.round(((origGates - simpGates) / origGates) * 100)) : 0;

    return {
      origAst,
      finalAst: curr,
      vars,
      steps,
      origTruth,
      simpTruth,
      equivalent,
      origGates,
      simpGates,
      savingsPct,
      circuitTerms: finalTerms,
      circuitConst: finalConst
    };
  };

  FD.parseExpression = parseExpression;
  FD.evalAst = evalAst;
})(window.FDLab);
