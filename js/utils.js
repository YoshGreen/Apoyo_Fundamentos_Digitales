window.FDLab = window.FDLab || {};

(function (FD) {
  FD.COLORS = ['#b6f36a', '#5ee0c5', '#ffd166', '#ff8fa3', '#8ab4ff', '#d2a8ff', '#ffab70', '#e8f0ec'];

  FD.escapeHtml = function (str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  // Renders an AST node into clean HTML with crisp CSS overbars
  FD.astToHtml = function (node, parentPrec = 0) {
    if (!node) return '';
    switch (node.type) {
      case 'CONST':
        return String(node.value);
      case 'VAR':
        return FD.escapeHtml(node.name);
      case 'NOT': {
        const inner = node.child.type === 'VAR' || node.child.type === 'CONST'
          ? FD.astToHtml(node.child, 3)
          : FD.astToHtml(node.child, 0);
        return `<span class="overbar">${inner}</span>`;
      }
      case 'AND': {
        const left = FD.astToHtml(node.left, 2);
        const right = FD.astToHtml(node.right, 2);
        const body = `${left}·${right}`;
        return parentPrec > 2 ? `(${body})` : body;
      }
      case 'OR': {
        const left = FD.astToHtml(node.left, 1);
        const right = FD.astToHtml(node.right, 1);
        const body = `${left} + ${right}`;
        return parentPrec > 1 ? `(${body})` : body;
      }
      case 'XOR': {
        const left = FD.astToHtml(node.left, 1);
        const right = FD.astToHtml(node.right, 1);
        const body = `${left} ⊕ ${right}`;
        return parentPrec > 1 ? `(${body})` : body;
      }
      default:
        return '';
    }
  };

  // Renders plain text expression (like "A'B + AB'") into HTML with overbars
  FD.exprTextToHtml = function (text) {
    const escaped = FD.escapeHtml(text);
    // Replace X' with <span class="overbar">X</span>
    return escaped.replace(/([A-Za-z0-9]+)'/g, '<span class="overbar">$1</span>');
  };

  // Generates a clean ANSI/IEEE two-level logic circuit SVG from SOP or POS terms
  // terms: array of arrays of { name: string, neg: boolean }
  // mode: 'SOP' (AND -> OR) | 'POS' (OR -> AND)
  FD.buildTwoLevelCircuitSVG = function (terms, mode = 'SOP', constVal = null) {
    if (constVal === 0 || constVal === 1) {
      const col = constVal === 1 ? '#b6f36a' : '#5b6f67';
      return `<svg viewBox="0 0 360 80" width="100%" style="max-width:380px;height:auto">
        <text x="20" y="45" fill="${col}" font-family="JetBrains Mono" font-size="16" font-weight="700">Constante ${constVal}</text>
        <path d="M150 40 H280" stroke="${col}" stroke-width="3"/>
        <rect x="280" y="22" width="66" height="36" rx="8" fill="#101614" stroke="${col}" stroke-width="2"/>
        <text x="295" y="45" fill="${col}" font-family="JetBrains Mono" font-size="14" font-weight="700">F = ${constVal}</text>
      </svg>`;
    }

    if (!terms || terms.length === 0) return '';

    // Single literal wire case
    if (terms.length === 1 && terms[0].length === 1) {
      const lit = terms[0][0];
      const col = '#b6f36a';
      return `<svg viewBox="0 0 380 90" width="100%" style="max-width:400px;height:auto">
        <text x="16" y="50" fill="#e8f0ec" font-family="JetBrains Mono" font-size="15" font-weight="700">${FD.escapeHtml(lit.name)}</text>
        <path d="M44 45 H120" stroke="#8ab4ff" stroke-width="2.5"/>
        ${lit.neg
          ? `<polygon points="120,27 120,63 156,45" fill="rgba(182,243,106,0.12)" stroke="${col}" stroke-width="2.2"/>
             <circle cx="162" cy="45" r="5" fill="#0b0f0e" stroke="${col}" stroke-width="2.2"/>
             <path d="M167 45 H275" stroke="${col}" stroke-width="2.5"/>`
          : `<path d="M120 45 H275" stroke="${col}" stroke-width="2.5"/>`
        }
        <rect x="275" y="27" width="84" height="36" rx="8" fill="#101614" stroke="${col}" stroke-width="2"/>
        <text x="290" y="50" fill="${col}" font-family="JetBrains Mono" font-size="14" font-weight="700">F</text>
      </svg>`;
    }

    const rowHeight = 64;
    const termHeights = terms.map(t => Math.max(48, t.length * 22 + 18));
    let yCursor = 24;
    const termY = [];
    termHeights.forEach((h, idx) => {
      termY.push(yCursor + h / 2);
      yCursor += h + 16;
    });
    const totalH = Math.max(140, yCursor + 12);
    const midY = totalH / 2;
    const gateX = 165;
    const finalX = 335;
    const width = 490;

    let svg = `<svg viewBox="0 0 ${width} ${totalH}" width="100%" style="max-width:560px;height:auto">`;

    terms.forEach((lits, ti) => {
      const cy = termY[ti];
      const color = FD.COLORS[ti % FD.COLORS.length];
      const spacing = Math.min(20, 42 / Math.max(1, lits.length));
      const startY = cy - ((lits.length - 1) * spacing) / 2;

      lits.forEach((lit, li) => {
        const ly = startY + li * spacing;
        svg += `<text x="12" y="${ly + 4}" fill="#e8f0ec" font-family="JetBrains Mono" font-size="12" font-weight="700">${FD.escapeHtml(lit.name)}</text>`;
        svg += `<path d="M36 ${ly} H78" stroke="#8ab4ff" stroke-width="1.8"/>`;
        if (lit.neg) {
          svg += `<polygon points="78,${ly - 8} 78,${ly + 8} 96,${ly}" fill="rgba(255,209,102,0.12)" stroke="#ffd166" stroke-width="1.8"/>`;
          svg += `<circle cx="100" cy="${ly}" r="3.2" fill="#0b0f0e" stroke="#ffd166" stroke-width="1.8"/>`;
          svg += `<path d="M103 ${ly} H${gateX}" stroke="#ffd166" stroke-width="1.8"/>`;
        } else {
          svg += `<path d="M78 ${ly} H${gateX}" stroke="#8ab4ff" stroke-width="1.8"/>`;
        }
      });

      let outX = gateX;
      if (lits.length > 1) {
        if (mode === 'SOP') {
          // AND gate
          svg += `<path d="M${gateX} ${cy - 22} V${cy + 22} H${gateX + 22} A22 22 0 0 0 ${gateX + 22} ${cy - 22} Z" fill="rgba(182,243,106,0.1)" stroke="${color}" stroke-width="2.2"/>`;
          outX = gateX + 44;
        } else {
          // OR gate
          svg += `<path d="M${gateX - 4} ${cy - 22} Q${gateX + 10} ${cy} ${gateX - 4} ${cy + 22} Q${gateX + 28} ${cy + 22} ${gateX + 46} ${cy} Q${gateX + 28} ${cy - 22} ${gateX - 4} ${cy - 22} Z" fill="rgba(138,180,255,0.1)" stroke="${color}" stroke-width="2.2"/>`;
          outX = gateX + 46;
        }
      }

      if (terms.length > 1) {
        const targetOffset = ((ti - (terms.length - 1) / 2) / Math.max(1, terms.length)) * 34;
        const elbowX = gateX + 75 + (ti % 2) * 14;
        svg += `<path d="M${outX} ${cy} H${elbowX} V${midY + targetOffset} H${finalX}" fill="none" stroke="${color}" stroke-width="2"/>`;
      } else {
        svg += `<path d="M${outX} ${cy} H410" stroke="#b6f36a" stroke-width="2.4"/>`;
      }
    });

    if (terms.length > 1) {
      if (mode === 'SOP') {
        // Final OR gate
        svg += `<path d="M${finalX - 6} ${midY - 28} Q${finalX + 12} ${midY} ${finalX - 6} ${midY + 28} Q${finalX + 38} ${midY + 28} ${finalX + 60} ${midY} Q${finalX + 38} ${midY - 28} ${finalX - 6} ${midY - 28} Z" fill="rgba(182,243,106,0.15)" stroke="#b6f36a" stroke-width="2.4"/>`;
        svg += `<path d="M${finalX + 60} ${midY} H425" stroke="#b6f36a" stroke-width="2.5"/>`;
      } else {
        // Final AND gate
        svg += `<path d="M${finalX} ${midY - 28} V${midY + 28} H${finalX + 28} A28 28 0 0 0 ${finalX + 28} ${midY - 28} Z" fill="rgba(182,243,106,0.15)" stroke="#b6f36a" stroke-width="2.4"/>`;
        svg += `<path d="M${finalX + 56} ${midY} H425" stroke="#b6f36a" stroke-width="2.5"/>`;
      }
      svg += `<rect x="425" y="${midY - 16}" width="52" height="32" rx="8" fill="#101614" stroke="#b6f36a" stroke-width="2"/>`;
      svg += `<text x="444" y="${midY + 5}" fill="#b6f36a" font-family="JetBrains Mono" font-size="14" font-weight="700">F</text>`;
    } else {
      const cy = termY[0];
      svg += `<rect x="410" y="${cy - 16}" width="52" height="32" rx="8" fill="#101614" stroke="#b6f36a" stroke-width="2"/>`;
      svg += `<text x="429" y="${cy + 5}" fill="#b6f36a" font-family="JetBrains Mono" font-size="14" font-weight="700">F</text>`;
    }

    svg += `</svg>`;
    return svg;
  };
})(window.FDLab);
