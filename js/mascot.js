/* Robo WiFi – maskot Tanya ONT (opsi 6) */
(function () {
  let n = 0;
  window.robo = function (cls, viewBox) {
    const k = 'rb' + (++n);
    const R = '#e4202e', RD = '#b3121c', INK = '#1d2433';
    return `<svg class="${cls || ''}" viewBox="${viewBox || '-6 -6 212 236'}" aria-hidden="true">
<defs><linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4b55"/><stop offset="1" stop-color="#d0141f"/></linearGradient>
<linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f1f3f7"/></linearGradient></defs>
<ellipse cx="100" cy="222" rx="50" ry="7" fill="#000" opacity=".1"/>
<rect x="72" y="164" width="56" height="30" rx="12" fill="url(#${k}b)" stroke="${RD}" stroke-width="3"/>
<circle cx="100" cy="204" r="15" fill="${INK}"/><circle cx="100" cy="204" r="6" fill="#9aa3b2"/>
<g class="rb-wifi"><path d="M80 34 Q100 16 120 34" stroke="${R}" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M87 42 Q100 31 113 42" stroke="${R}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="100" cy="48" r="5" fill="${R}"/>
<path d="M68 26 Q100 -2 132 26" stroke="${R}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/></g>
<rect x="30" y="54" width="140" height="112" rx="34" fill="${RD}"/>
<rect x="30" y="48" width="140" height="112" rx="34" fill="url(#${k}b)" stroke="${RD}" stroke-width="3"/>
<path d="M54 58 Q100 46 146 58" stroke="#fff" stroke-opacity=".45" stroke-width="7" fill="none" stroke-linecap="round"/>
<rect x="48" y="68" width="104" height="66" rx="22" fill="url(#${k}s)" stroke="${RD}" stroke-width="3"/>
<path d="M58 80 Q66 74 78 74" stroke="#fff" stroke-opacity=".9" stroke-width="4" fill="none" stroke-linecap="round"/>
<g class="rb-eyes"><circle cx="80" cy="100" r="15" fill="${INK}"/><circle cx="120" cy="100" r="15" fill="${INK}"/>
<circle cx="86" cy="94" r="6" fill="#fff"/><circle cx="126" cy="94" r="6" fill="#fff"/><circle cx="76" cy="106" r="2.5" fill="#fff"/><circle cx="116" cy="106" r="2.5" fill="#fff"/></g>
<path d="M88 118 Q94 124 100 118 Q106 124 112 118" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
<ellipse cx="64" cy="116" rx="7" ry="4.5" fill="#ff8fa0" opacity=".85"/><ellipse cx="136" cy="116" rx="7" ry="4.5" fill="#ff8fa0" opacity=".85"/>
<circle cx="84" cy="148" r="4" fill="#5df08a"/><circle cx="96" cy="148" r="4" fill="#5df08a"/><circle cx="108" cy="148" r="4" fill="#ffcc1a"/><circle cx="120" cy="148" r="4" fill="#fff" opacity=".7"/>
<path d="M32 118 Q14 130 20 154" stroke="${R}" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="20" cy="156" r="9" fill="#fff" stroke="${RD}" stroke-width="2.5"/>
<path d="M168 118 Q186 130 180 154" stroke="${R}" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="180" cy="156" r="9" fill="#fff" stroke="${RD}" stroke-width="2.5"/>
</svg>`;
  };
})();
