/* Tanya ONT – chatbot berbasis aturan, semua angka dihitung langsung dari data */
(function () {
  const { T, byNik, byInet, summary, count, fmt, pct, dstr, esc, title } = TA;
  const $ = id => document.getElementById(id);
  const msgs = $('msgs');
  let wait = null, opened = false;

  $('fabRobo').innerHTML = robo('robo');
  $('chRobo').innerHTML = robo('robo');

  /* ---------- UI ---------- */
  function scroll() { msgs.scrollTop = msgs.scrollHeight; }
  function user(text) { const d = document.createElement('div'); d.className = 'm u'; d.textContent = text; msgs.appendChild(d); scroll(); }
  function bot(html, chips) {
    const ty = document.createElement('div'); ty.className = 'm b'; ty.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>'; msgs.appendChild(ty); scroll();
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380;
    setTimeout(() => {
      ty.innerHTML = html;
      if (chips && chips.length) {
        const c = document.createElement('div'); c.className = 'chips';
        chips.forEach(([label, act]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => (typeof act === 'function' ? act() : ask(act)); c.appendChild(b); });
        msgs.appendChild(c);
      }
      ty.querySelectorAll('[data-m]').forEach(b => b.onclick = () => menuPick(+b.dataset.m));
      const top = ty.offsetTop - 60;
      msgs.scrollTop = ty.offsetHeight > msgs.clientHeight - 80 ? top : msgs.scrollHeight;
    }, delay);
  }
  const home = ['Menu utama', () => menu()];
  const list = (label, l) => [label, () => TAD.openList(label, l)];

  /* ---------- demo examples ---------- */
  const ex = (() => {
    const kor = count(T.filter(t => t.paid === 0), t => t.nik)[0];
    const ms = count(T.filter(t => t.sub === 'MITRA STAR'), t => t.nik)[0];
    const full = [...byNik.entries()].filter(([, l]) => l.length >= 20 && l.every(t => t.cat === 'dibayar')).sort((a, b) => b[1].length - a[1].length)[0];
    const inv = T.find(t => t.cat === 'tidakvalid' && t.notes === 'SN Perangkat New Belum Terdeteksi');
    return { mix: byNik.has('16953989') ? '16953989' : T[0].nik, kor: kor && kor[0], ms: ms && ms[0], full: full && full[0], inet: inv ? inv.inet : T[0].inet };
  })();

  /* ---------- menu ---------- */
  const MENU = ['Cek pembayaran per NIK', 'Cek status no inet', 'Pencapaian & pembayaran per wilayah', 'Wilayah dengan pembayaran terendah', 'Produktivitas teknisi / wilayah', 'Cek RTWH (ONT Old)', 'Apa itu tiket koreksi / aturan bayar?'];
  function menu(first) {
    wait = null;
    bot(`<p>${first ? 'Halo! Aku <b>Robo</b>, asisten info Replacement ONT 👋' : 'Siap, ini menunya ya.'}</p><p><b>Mau tanya apa hari ini?</b></p>
      <div class="menu">${MENU.map((m, i) => `<button type="button" data-m="${i + 1}"><b>${i + 1}.</b>${m}</button>`).join('')}</div>
      <p class="note" style="margin-top:8px">Bisa juga langsung ketik, misalnya <i>"nik ${esc(ex.mix)} knp blm dibayar"</i> atau <i>"pasar kemis udah kebayar brp"</i>.</p>`);
  }
  function menuPick(n) {
    user(MENU[n - 1]);
    if (n === 1) { wait = 'nik'; bot('<p>Oke! Ketik <b>NIK</b>-nya ya 🙂</p>', [['Contoh: ' + ex.mix, ex.mix], ex.kor && ['Contoh kena koreksi', ex.kor], ex.ms && ['Contoh Mitra Star', ex.ms], ex.full && ['Contoh udah cair semua', ex.full]].filter(Boolean)); }
    if (n === 2) { wait = 'inet'; bot('<p>Siap, ketik <b>no inet</b>-nya ya.</p>', [['Contoh: ' + ex.inet, ex.inet]]); }
    if (n === 3) { wait = 'wil'; pickArea(); }
    if (n === 4) { bot('<p>Mau lihat peringkat di level apa?</p>', [['Service area', () => rank('sa')], ['Witel', () => rank('witel')], ['STO', () => rank('sto')], ['Area', () => rank('area')]]); }
    if (n === 5) { wait = 'prod'; bot('<p>Ketik <b>NIK</b> atau <b>nama wilayah</b>. Boleh tambah tanggal, misalnya <i>"16953989 15-30 nov"</i> atau <i>"witel bone 20 nov - 1 des"</i>.</p>', [['Semua wilayah', () => prod(T, 'semua wilayah', null)], ['Contoh NIK ' + ex.mix, ex.mix]]); }
    if (n === 6) { wait = 'rtwh'; bot('<p>Mau cek RTWH punya siapa? Ketik <b>NIK</b> atau <b>nama wilayah</b>.</p>', [['Semua area', () => rtwh(T, 'semua area', null)], ['Contoh NIK ' + ex.mix, ex.mix]]); }
    if (n === 7) rules();
  }
  function pickArea() {
    const areas = [...new Set(T.map(t => t.area))].sort();
    bot('<p>Pilih area, atau ketik nama <b>witel</b>, <b>service area</b>, atau <b>STO</b> (contoh: <i>sto KTM</i>).</p>', [['Nasional', () => { user('Nasional'); insight('nasional', 'Nasional', T); }]].concat(areas.map(a => [title(a), () => { user(title(a)); insight('area', a, T.filter(t => t.area === a)); }])));
  }

  /* ---------- parsing ---------- */
  const norm = s => ' ' + s.toLowerCase().replace(/[^a-z0-9&]+/g, ' ').trim() + ' ';
  const NAMES = [];
  (() => {
    const add = (lvl, name, alias) => NAMES.push({ lvl, name, key: norm(alias || name) });
    new Set(T.map(t => t.area)).forEach(a => { add('area', a); add('area', a, a.replace(/^AREA /, '')); });
    new Set(T.map(t => t.region)).forEach(r => add('region', r));
    new Set(T.map(t => t.witel)).forEach(w => add('witel', w));
    new Set(T.map(t => t.sa)).forEach(s => add('sa', s));
    new Set(T.map(t => t.sto)).forEach(s => add('sto', s));
    add('area', 'AREA JABOTABEK JABAR', 'jabotabek');
  })();
  const STOP = new Set([' kota ', ' batu ', ' pare ', ' ulin ', ' sungai ', ' metro ']);
  function findPlace(text) {
    const s = norm(text);
    const want = /\bsto\b/.test(s) ? 'sto' : /\b(sa|service area)\b/.test(s) ? 'sa' : /\bwitel\b/.test(s) ? 'witel' : /\b(reg|regional|region)\b/.test(s) ? 'region' : null;
    let best = null;
    NAMES.forEach(n => {
      if (!s.includes(n.key)) return;
      if (n.lvl === 'sto' && want !== 'sto') return;
      if (n.key.trim().length < 3 || (STOP.has(n.key) && want !== n.lvl)) return;
      const rankLv = { area: 4, witel: 3, region: 2, sa: 1, sto: 0 }[n.lvl];
      const score = (want === n.lvl ? 1000 : 0) + n.key.length * 10 + rankLv;
      if (!best || score > best.score) best = { ...n, score };
    });
    return best;
  }
  const MON = { nov: 10, des: 11, dec: 11 };
  function findRange(text) {
    const s = text.toLowerCase();
    const toDay = (d, m) => Math.round((new Date(2026, MON[m], +d) - new Date(TA_DATA.meta.base + 'T00:00:00')) / 864e5);
    let m = s.match(/(\d{1,2})\s*(nov|des|dec)?[a-z]*\s*(?:-|–|s\/?d|sampai|hingga|sd)\s*(\d{1,2})\s*(nov|des|dec)/);
    if (m) return [toDay(m[1], m[2] || m[4]), toDay(m[3], m[4])];
    m = s.match(/(?:tanggal|tgl)?\s*\b(\d{1,2})\s*(nov|des|dec)/);
    if (m) { const d = toDay(m[1], m[2]); return [d, d]; }
    return null;
  }
  function placeList(p) { return T.filter(t => t[p.lvl] === p.name); }
  const placeLabel = p => ({ area: '', region: 'Regional ', witel: 'Witel ', sa: 'Service Area ', sto: 'STO ' }[p.lvl] + (p.lvl === 'sto' ? p.name : title(p.name)));

  /* ---------- router ---------- */
  function ask(text) { user(text); route(text); }
  function route(text) {
    const s = text.toLowerCase();
    const nums = (s.match(/\d{5,}/g) || []);
    const inet = nums.find(n => byInet.has(n));
    const nik = nums.find(n => byNik.has(n));
    const isRt = /rtwh|gudang|ont old|balik|kembali|dikembali/.test(s);
    const isProd = /produktiv|per hari|perhari|rata|sehari|kinerja/.test(s);
    const isRank = /terendah|paling rendah|paling dikit|paling sedikit|ranking|peringkat|tertinggal|terburuk/.test(s);
    const range = findRange(s);
    const w = wait; wait = null;

    if (inet) return inetAns(byInet.get(inet));
    if (nik) {
      const l = byNik.get(nik);
      if (isRt || w === 'rtwh') return rtwh(l, 'NIK ' + nik, nik);
      if (isProd || w === 'prod') return prod(l, 'NIK ' + nik, range, nik);
      return nikAns(nik, l);
    }
    if (nums.length) {
      const n = nums[0];
      if (n.length >= 10 || w === 'inet') return bot(`<p>Hmm, no inet <b>${esc(n)}</b> nggak ketemu di data replacement. Coba cek lagi angkanya ya.</p>`, [['Coba contoh', ex.inet], home]);
      return bot(`<p>Hmm, NIK <b>${esc(n)}</b> nggak ketemu di data replacement (periode ${dstr(TA.minDay)} – ${dstr(TA.maxDay)}). Coba cek lagi angkanya ya.</p>`, [['Coba contoh', ex.mix], home]);
    }
    if (isRank) {
      const lvl = /\bsto\b/.test(s) ? 'sto' : /service area|\bsa\b/.test(s) ? 'sa' : /witel/.test(s) ? 'witel' : /\barea\b/.test(s) ? 'area' : 'sa';
      return rank(lvl, true);
    }
    const p = findPlace(s);
    if (p) {
      const l = placeList(p);
      if (isRt || w === 'rtwh') return rtwh(l, placeLabel(p), null);
      if (isProd || w === 'prod') return prod(l, placeLabel(p), range);
      return insight(p.lvl, p.name, l);
    }
    if (isRt || w === 'rtwh') return rtwh(T, 'semua area', null);
    if (isProd) return prod(T, 'semua wilayah', range);
    if (/koreksi|aturan|syarat|valid|kloter|batch|rapel|kenapa.*(ga|gak|nggak|tidak|blm|belum).*bayar/.test(s)) return rules();
    if (/^\s*(halo|hai|hi|hello|pagi|siang|sore|malam|menu|mulai|start|p)\b/.test(s)) return menu(true);
    if (/bayar|cair|pencapaian|capai|nasional|keseluruhan|overall|total/.test(s)) return insight('nasional', 'Nasional', T);
    if (/makasih|terima kasih|thanks|thx|mantap|oke|ok\b|siap/.test(s)) return bot('<p>Sama-sama! Kalau ada yang mau dicek lagi, tinggal ketik ya 🙌</p>', [home]);
    bot('<p>Hmm, aku belum nangkep maksudnya 😅 Coba ketik <b>NIK</b>, <b>no inet</b>, atau nama <b>witel / service area / STO</b> ya. Atau pilih dari menu.</p>', [home]);
  }

  /* ---------- helpers for answers ---------- */
  const li = a => '<ul>' + a.filter(Boolean).map(x => `<li>${x}</li>`).join('') + '</ul>';
  function kloterLines(l) {
    const m = new Map();
    l.forEach(t => { if (!m.has(t.gp)) m.set(t.gp, new Map()); const b = m.get(t.gp); b.set(t.batch, (b.get(t.batch) || 0) + 1); });
    return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([gp, b]) => {
      const n = [...b.values()].reduce((x, y) => x + y, 0);
      const parts = [...b.entries()].map(([k, v]) => (b.size > 1 ? v + ' ' : '') + k).join(', ');
      return `Kloter ${gp}: ${fmt(n)} tiket (${esc(parts)})`;
    });
  }
  function reasonLines(l) {
    return count(l, t => t.reason + '|' + t.valid).map(([k, v]) => { const [r, val] = k.split('|'); return `${fmt(v)} tiket: <b>${esc(r)}</b> (${esc(val)})`; });
  }
  const span = l => { const d = l.map(t => t.day).filter(x => x >= 0); if (!d.length) return '–'; const a = Math.min(...d), b = Math.max(...d); return a === b ? dstr(a) : dstr(a) + ' – ' + dstr(b); };
  const subLabel = s => ({ FREELANCE: 'Freelance', KONTRAK: 'Kontrak', 'MITRA STAR': 'Mitra Star', 'MITRA NON STAR': 'Mitra Non Star', MITRA: 'Mitra' }[s] || title(s));
  const rtNote = () => `<p class="note">Data gudang: ${TA.R.sample ? 'contoh' : 'upload ' + esc(TA.R.by)} · posisi ${dstr(TA.R.posisi)} 2026</p>`;

  /* ---------- 1. NIK ---------- */
  function nikAns(nik, l) {
    const g = c => l.filter(t => t.cat === c);
    const paid = g('dibayar'), wt = g('menunggu'), tv = g('tidakvalid'), kor = g('koreksi'), nf = g('nonfree');
    const subs = count(l, t => t.sub).map(x => subLabel(x[0]));
    const wits = count(l, t => t.witel).map(x => title(x[0]));
    const mit = count(l, t => t.mitra)[0][0];
    let h = `<p>Oke, aku cek NIK <b>${esc(nik)}</b> ya <span class="note">(${esc(subs.join(' / '))} · ${esc(title(mit))} · Witel ${esc(wits[0])}${wits.length > 1 ? ' +' + (wits.length - 1) : ''})</span>.</p>
      <p>Kamu punya <b>${fmt(l.length)} work order</b> dari ${span(l)}:</p>`;
    if (paid.length) h += `<h4>✅ ${fmt(paid.length)} udah dibayar</h4>` + li(kloterLines(paid));
    if (wt.length) h += `<h4>⏳ ${fmt(wt.length)} udah valid, nunggu diajukan</h4><p>Masuk ke kloter berikutnya. Dikerjakan ${span(wt)}.</p>`;
    if (tv.length) h += `<h4>❌ ${fmt(tv.length)} belum bisa dibayar</h4>` + li(reasonLines(tv).concat(tv.every(t => t.status === 'close') ? ['Semuanya berstatus <i>close</i>'] : []));
    if (kor.length) h += `<h4>⚠️ ${fmt(kor.length)} kena tiket koreksi</h4>` + li(count(kor, t => t.gp).sort((a, b) => a[0] - b[0]).map(([gp, v]) => `Kloter ${gp}: ${fmt(v)} tiket dipotong`)) +
      '<p class="note">Tiket koreksi = tiket yang dipakai buat ganti kelebihan bayar sebelumnya. Dulu tercatat freelance, padahal udah terima gaji bulanan, jadi pembayaran yang lebih dipotong dari tiket berikutnya.</p>';
    if (nf.length) h += `<h4>ℹ️ ${fmt(nf.length)} tiket tercatat ${esc([...new Set(nf.map(t => subLabel(t.sub)))].join(' / '))}</h4><p>Tiket ini nggak dibayar dari project ini karena bukan freelance, tapi tetap kehitung di pencapaian.</p>`;
    const snNew = tv.filter(t => /SN Perangkat New/.test(t.notes)).length;
    if (paid.length === l.length) h += '<p><b>Aman, semua udah cair 🎉</b></p>';
    else if (snNew && snNew >= tv.length / 2) h += '<p>💡 Yang bikin belum cair itu <b>SN New</b>. Kalau SN New-nya udah ke-update di sistem, tiketnya bisa jadi layak bayar.</p>';
    else if (nf.length === l.length) h += '<p>💡 Semua tiket NIK ini dikerjakan sebagai non-freelance, jadi memang nggak ada yang dibayar dari project ini.</p>';
    const r = summary(l);
    if (r.snOld) h += `<p class="note">📦 ONT Old: ${fmt(r.sudah)} udah balik ke gudang, ${fmt(r.belum)} belum${r.b7 ? ' (' + fmt(r.b7) + ' lewat 7 hari)' : ''}.</p>`;
    const chips = [];
    if (tv.length) chips.push(list(`Lihat ${tv.length} tiket belum valid`, tv));
    if (wt.length) chips.push(list(`Lihat ${wt.length} tiket menunggu`, wt));
    if (paid.length) chips.push(list(`Lihat ${paid.length} tiket dibayar`, paid));
    if (kor.length) chips.push(list(`Lihat ${kor.length} tiket koreksi`, kor));
    if (nf.length) chips.push(list(`Lihat ${nf.length} tiket non-freelance`, nf));
    chips.push(['Cek RTWH NIK ini', () => { user('RTWH NIK ' + nik); rtwh(l, 'NIK ' + nik, nik); }], ['Produktivitas NIK ini', () => { user('Produktivitas NIK ' + nik); prod(l, 'NIK ' + nik, null, nik); }], home);
    bot(h, chips);
  }

  /* ---------- 2. no inet ---------- */
  function inetAns(t) {
    const st = { dibayar: `✅ <b>Udah dibayar</b> di kloter ${t.gp} (${esc(t.batch)})`, menunggu: '⏳ <b>Udah valid</b>, nunggu diajukan ke kloter berikutnya',
      tidakvalid: `❌ <b>Belum bisa dibayar</b> karena ${esc(t.reason)} (${esc(t.valid)})`, koreksi: `⚠️ <b>Kena tiket koreksi</b> di kloter ${t.gp}, jadi nggak dibayar`,
      nonfree: `ℹ️ Dikerjakan teknisi <b>${esc(subLabel(t.sub))}</b>, jadi nggak dibayar dari project ini${t.vb ? '' : ' (dan belum valid: ' + esc(t.reason) + ')'}` }[t.cat];
    const rt = t.rt === 'sudah' ? `📦 ONT Old udah balik ke gudang tgl ${dstr(t.rtTgl)} (${esc(t.gudang)})${t.giver && t.giver !== t.nik ? ', dikembalikan NIK ' + esc(t.giver) : ''}`
      : t.rt === 'belum' ? `📦 ONT Old <b>belum balik</b> ke gudang, udah ${t.umur} hari` : '📦 SN ONT Old nggak tercatat';
    bot(`<p>No inet <b>${esc(t.inet)}</b>${t.ticket ? ' · tiket ' + esc(t.ticket) : ''}</p>
      <table class="mini"><tr><th>NIK</th><td>${esc(t.nik)} (${esc(subLabel(t.sub))})</td></tr><tr><th>Mitra</th><td>${esc(title(t.mitra))}</td></tr>
      <tr><th>Lokasi</th><td>STO ${esc(t.sto)} · ${esc(title(t.sa))} · Witel ${esc(title(t.witel))}</td></tr><tr><th>Tgl kerja</th><td>${dstr(t.day)} 2026 · ${esc(t.status)}</td></tr>
      <tr><th>Validasi</th><td>${esc(t.valid)}${t.notes ? ' · ' + esc(TA.NOTE[t.notes] || t.notes) : ''}</td></tr><tr><th>SN Old</th><td>${t.snOld.map(esc).join(', ') || '–'}</td></tr><tr><th>SN New</th><td>${t.snNew.map(esc).join(', ') || '–'}</td></tr></table>
      <p>${st}</p><p>${rt}</p>`, [['Cek NIK ' + t.nik, t.nik], ['Cek no inet lain', () => { wait = 'inet'; bot('<p>Ketik no inet-nya ya.</p>'); }], home]);
  }

  /* ---------- 3. insight wilayah ---------- */
  const CHILD = { nasional: 'area', area: 'witel', region: 'witel', witel: 'sa', sa: 'sto' };
  function insight(lvl, name, l) {
    if (!l.length) return bot('<p>Belum ada data buat wilayah itu.</p>', [home]);
    const s = summary(l), lab = lvl === 'nasional' ? 'Nasional' : placeLabel({ lvl, name });
    const comp = count(l, t => t.sub).map(([k, v]) => `${esc(subLabel(k))} ${fmt(v)} (${pct(v, l.length)})`).join(' · ');
    const paidL = l.filter(t => t.paid === 1), wt = l.filter(t => t.cat === 'menunggu'), tv = l.filter(t => !t.vb), kor = l.filter(t => t.paid === 0);
    let h = `<p>Ini rangkuman <b>${esc(lab)}</b> (${span(l)}) ya:</p>
      <h4>📈 Pencapaian (semua teknisi)</h4>${li([`Total <b>${fmt(s.n)}</b> work order (${fmt(s.complete)} complete, ${fmt(s.close)} close)`,
        `Valid 4: <b>${fmt(s.v4)}</b> · Valid 3: <b>${fmt(s.v3)}</b> · Valid 2: ${fmt(s.v2)}${s.v1 ? ' · Valid 1: ' + fmt(s.v1) : ''}`,
        `Valid bayar (Valid 4 + Valid 3 kurang SN Old): <b>${fmt(s.vb)}</b> = <b>${pct(s.vb, s.n)}</b>`, `Komposisi teknisi: ${comp}`])}
      <h4>💰 Pembayaran (freelance)</h4>${s.hak === 0 && !s.kor ? '<p>Nggak ada tiket freelance yang layak bayar di sini, jadi belum ada yang dibayar dari project ini.</p>' : li([`Berhak dibayar: <b>${fmt(s.hak)}</b> tiket`, `Udah dibayar: <b>${fmt(s.paid)}</b> = <b>${pct(s.paid, s.hak)}</b> dari yang berhak`,
        s.paid ? kloterLines(paidL).slice(-4).join('; ') : '', s.tunggu ? `Menunggu diajukan: <b>${fmt(s.tunggu)}</b>` : '', s.kor ? `Kena tiket koreksi: <b>${fmt(s.kor)}</b> (${new Set(kor.map(t => t.nik)).size} NIK)` : ''])}`;
    
    const why = [];
    if (s.nonfree / s.n > 0.5) why.push(`${s.nonfree === s.n ? 'Semua' : 'Sebagian besar'} (<b>${pct(s.nonfree, s.n)}</b>) dikerjakan ${esc(count(l.filter(t => !t.fr), t => subLabel(t.sub)).slice(0, 2).map(x => x[0]).join(' & '))}, jadi dari ${fmt(s.n)} tiket cuma ${fmt(s.fr)} yang bisa dibayar lewat project ini.`);
    if (tv.length / s.n > 0.03) why.push(`<b>${fmt(tv.length)}</b> tiket belum valid, terbanyak karena ${esc(count(tv, t => t.reason)[0][0])} (${fmt(count(tv, t => t.reason)[0][1])}).`);
    if (s.hak && wt.length / s.hak > 0.03) {
      const ch = CHILD[lvl] ? count(wt, t => t[CHILD[lvl]]).slice(0, 3).map(([k, v]) => `${esc(CHILD[lvl] === 'sto' ? k : title(k))} (${v})`).join(', ') : '';
      why.push(`<b>${fmt(wt.length)}</b> tiket layak bayar masih nunggu diajukan (dikerjakan ${span(wt)})${ch ? ', terbanyak di ' + ch : ''}.`);
    }
    if (kor.length) why.push(`${fmt(kor.length)} tiket nggak dibayar karena tiket koreksi.`);
    h += why.length ? `<h4>🔎 Kenapa segitu?</h4>${li(why)}` : '<p>👍 Pembayaran lancar, hampir semua yang berhak udah dibayar.</p>';
    const chips = [];
    const c = CHILD[lvl];
    if (c) {
      const m = new Map(); l.forEach(t => { if (!m.has(t[c])) m.set(t[c], []); m.get(t[c]).push(t); });
      const arr = [...m.entries()].map(([k, x]) => { const q = summary(x); return { k, x, p: q.hak ? q.paid / q.hak : 1, h: q.hak }; }).filter(a => a.x.length >= 5 && a.h > 0).sort((a, b) => a.p - b.p || b.x.length - a.x.length).slice(0, 4);
      if (arr.length > 1) { h += `<p class="note">${{ area: 'Area', witel: 'Witel', sa: 'Service area', sto: 'STO' }[c]} dengan % dibayar paling rendah ada di tombol bawah.</p>`; arr.forEach(a => chips.push([(c === 'sto' ? 'STO ' + a.k : title(a.k)) + ' · ' + pct(a.x.filter(t => t.paid === 1).length, a.h), () => { user(c === 'sto' ? 'sto ' + a.k : title(a.k)); insight(c, a.k, a.x); }])); }
    }
    if (tv.length) chips.push(list(`Lihat ${tv.length} tiket belum valid`, tv));
    if (wt.length) chips.push(list(`Lihat ${wt.length} tiket menunggu`, wt));
    chips.push(['RTWH wilayah ini', () => { user('RTWH ' + lab); rtwh(l, lab, null); }], ['Produktivitas', () => { user('Produktivitas ' + lab); prod(l, lab, null); }], home);
    bot(h, chips);
  }

  /* ---------- 4. ranking ---------- */
  function rank(lvl, silent) {
    const lab = { sa: 'service area', witel: 'witel', sto: 'STO', area: 'area' }[lvl];
    if (!silent) user('Peringkat ' + lab);
    const m = new Map(); T.forEach(t => { if (!m.has(t[lvl])) m.set(t[lvl], []); m.get(t[lvl]).push(t); });
    const arr = [...m.entries()].map(([k, l]) => ({ k, l, s: summary(l) }));
    const pay = arr.filter(a => a.s.hak >= 10).sort((a, b) => a.s.paid / a.s.hak - b.s.paid / b.s.hak).slice(0, 5);
    const ach = arr.filter(a => a.s.n >= 50).sort((a, b) => a.s.paid / a.s.n - b.s.paid / b.s.n).slice(0, 3);
    const nm = a => esc(lvl === 'sto' ? a.k + ' (' + title(a.l[0].witel) + ')' : lvl === 'sa' ? title(a.k) + ' (' + title(a.l[0].witel) + ')' : title(a.k));
    const why = a => a.s.tunggu ? fmt(a.s.tunggu) + ' nunggu diajukan' : a.s.kor ? fmt(a.s.kor) + ' tiket koreksi' : '–';
    let h = `<h4>💰 % dibayar terendah (dari freelance yang berhak)</h4><table class="mini"><tr><th>${esc(title(lab))}</th><th class="num">Berhak</th><th class="num">Dibayar</th><th>Penyebab</th></tr>` +
      pay.map(a => `<tr><td>${nm(a)}</td><td class="num">${fmt(a.s.hak)}</td><td class="num"><b>${pct(a.s.paid, a.s.hak)}</b></td><td>${why(a)}</td></tr>`).join('') + '</table>' +
      `<h4>📈 Dibayar paling kecil dibanding total tiket</h4><table class="mini"><tr><th>${esc(title(lab))}</th><th class="num">Tiket</th><th class="num">Dibayar</th><th>Kenapa</th></tr>` +
      ach.map(a => `<tr><td>${nm(a)}</td><td class="num">${fmt(a.s.n)}</td><td class="num"><b>${pct(a.s.paid, a.s.n)}</b></td><td>${a.s.nonfree / a.s.n > 0.5 ? 'mayoritas ' + esc(subLabel(count(a.l.filter(t => !t.fr), t => t.sub)[0][0])) : a.s.tdk / a.s.n > 0.1 ? 'banyak belum valid' : why(a)}</td></tr>`).join('') + '</table>' +
      '<p class="note">Tabel kedua sering rendah karena pekerjaannya dikerjakan Mitra/Kontrak, bukan karena telat bayar.</p>';
    const chips = pay.slice(0, 3).map(a => [(lvl === 'sto' ? 'STO ' + a.k : title(a.k)), () => { user(lvl === 'sto' ? 'sto ' + a.k : title(a.k)); insight(lvl, a.k, a.l); }]);
    ['sa', 'witel', 'sto'].filter(x => x !== lvl).forEach(x => chips.push(['Level ' + { sa: 'service area', witel: 'witel', sto: 'STO' }[x], () => rank(x)]));
    chips.push(home);
    bot(h, chips);
  }

  /* ---------- 5. produktivitas ---------- */
  function prod(l0, lab, range, nik) {
    const l = range ? l0.filter(t => t.day >= range[0] && t.day <= range[1]) : l0;
    const per = range ? (range[0] === range[1] ? dstr(range[0]) : dstr(range[0]) + ' – ' + dstr(range[1])) : span(l0);
    if (!l.length) return bot(`<p>Nggak ada work order ${esc(lab)} di ${per}.</p>`, [home]);
    const s = summary(l);
    const byDay = count(l, t => t.day).sort((a, b) => a[0] - b[0]);
    const best = byDay.slice().sort((a, b) => b[1] - a[1])[0];
    const wk = new Map(); l.forEach(t => { const d = TA.dayOf(TA.iso(t.day)); const dow = (new Date(TA_DATA.meta.base + 'T00:00:00').getDay() + d) % 7; const st = d - ((dow + 6) % 7); wk.set(st, (wk.get(st) || 0) + 1); });
    const weeks = [...wk.entries()].sort((a, b) => a[0] - b[0]); const mx = Math.max(...weeks.map(w => w[1]));
    let h = `<p>Produktivitas <b>${esc(lab)}</b> (${per}):</p>` + li([`<b>${fmt(s.n)}</b> work order · ${fmt(s.complete)} complete, ${fmt(s.close)} close`,
      `Hari aktif: ${byDay.length} hari · rata-rata <b>${(s.n / byDay.length).toFixed(1).replace('.', ',')}</b> WO/hari`, `Hari tersibuk: ${dstr(best[0])} (${fmt(best[1])} WO)`]);
    h += '<h4>Per minggu</h4><table class="mini">' + weeks.map(([st, n]) => `<tr><td style="width:96px">${dstr(st)} – ${dstr(st + 6)}</td><td><div class="mbar"><span style="width:${Math.max(4, n / mx * 100)}%"></span>${fmt(n)}</div></td></tr>`).join('') + '</table>';
    if (!nik) {
      const tech = count(l, t => t.nik);
      h += `<p>Teknisi aktif: <b>${fmt(tech.length)}</b> · rata-rata ${(s.n / tech.length).toFixed(1).replace('.', ',')} WO per teknisi</p><h4>Top 5 teknisi</h4><table class="mini">` +
        tech.slice(0, 5).map(([k, v], i) => `<tr><td>${i + 1}. ${esc(k)}</td><td>${esc(title(byNik.get(k)[0].witel))}</td><td class="num"><b>${fmt(v)}</b> WO</td></tr>`).join('') + '</table>';
      return bot(h, tech.slice(0, 2).map(([k]) => ['Cek NIK ' + k, k]).concat([home]));
    }
    bot(h, [['Cek pembayaran NIK ini', nik], home]);
  }

  /* ---------- 6. RTWH ---------- */
  function rtwh(l, lab, nik) {
    const s = summary(l);
    if (!s.snOld) return bot(`<p>${esc(lab)} nggak punya SN ONT Old yang tercatat, jadi nggak ada yang perlu dibalikin ke gudang.</p>`, [home]);
    const bel = l.filter(t => t.rt === 'belum').sort((a, b) => b.umur - a.umur);
    let h = `<p>RTWH <b>${esc(lab)}</b>:</p>` + li([`SN Old terdeteksi: <b>${fmt(s.snOld)}</b>`, `Udah balik ke gudang: <b>${fmt(s.sudah)}</b> (${pct(s.sudah, s.snOld)})`,
      `Belum balik: <b>${fmt(s.belum)}</b>${s.belum ? ` → 0–3 hari ${fmt(s.b03)} · 4–7 hari ${fmt(s.b47)} · <b>&gt;7 hari ${fmt(s.b7)}</b>` : ''}`]);
    if (nik) {
      if (bel.length) h += '<h4>Yang paling lama belum balik</h4><table class="mini"><tr><th>No inet</th><th>STO</th><th class="num">Umur</th></tr>' + bel.slice(0, 6).map(t => `<tr><td>${esc(t.inet)}</td><td>${esc(t.sto)}</td><td class="num">${t.umur} hari</td></tr>`).join('') + '</table>';
      const other = l.filter(t => t.rt === 'sudah' && t.giver && t.giver !== nik);
      if (other.length) h += `<p class="note">🔁 ${fmt(other.length)} ONT Old kamu dikembalikan oleh NIK lain (${esc([...new Set(other.map(t => t.giver))].slice(0, 3).join(', '))}). Perlu dicek, siapa pelaksana sebenarnya.</p>`;
      h += bel.length ? '<p>💡 Yuk dibalikin ke gudang biar nggak numpuk ya 🙏</p>' : '<p><b>Mantap, semua ONT Old udah balik 🎉</b></p>';
    } else if (bel.length) {
      h += '<h4>NIK dengan ONT Old belum balik terbanyak</h4><table class="mini">' + count(bel, t => t.nik).slice(0, 5).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(title(byNik.get(k)[0].witel))}</td><td class="num"><b>${fmt(v)}</b></td></tr>`).join('') + '</table>';
    }
    h += rtNote();
    const chips = [];
    if (bel.length) chips.push(list(`Lihat ${bel.length} yang belum balik`, bel));
    if (!nik && bel.length) count(bel, t => t.nik).slice(0, 2).forEach(([k]) => chips.push(['RTWH NIK ' + k, () => { user('RTWH NIK ' + k); rtwh(byNik.get(k), 'NIK ' + k, k); }]));
    if (nik) chips.push(['Cek pembayaran NIK ini', nik]);
    chips.push(home);
    bot(h, chips);
  }

  /* ---------- 7. aturan ---------- */
  function rules() {
    bot(`<h4>💰 Kapan tiket dibayar?</h4>${li(['Teknisinya <b>freelance</b> (nggak terima gaji bulanan). Kontrak, Mitra Star, Mitra Non Star nggak dibayar dari project ini.',
      'Status <b>Valid 4</b>, atau <b>Valid 3 yang kurangnya cuma SN Old</b>.', 'Kalau Valid 3 karena SN New nggak kedeteksi, atau Valid 2 ke bawah → belum bisa dibayar.'])}
      <h4>✔️ Valid itu apa?</h4><p>Angka valid = jumlah komponen yang lolos dari 4: <b>NIK, tiket, SN New, SN Old</b>. Valid 4 artinya semua lolos.</p>
      <h4>📦 Kloter, batch, rapel</h4>${li(['<b>Kloter</b> (group_paid) = putaran pembayaran tempat tiket diproses, misal kloter 27.', '<b>Batch 1</b> = pembayaran normal, <b>Rapel</b> = susulan.', 'Udah diproses belum tentu dibayar: <b>paid 1</b> = dibayar, <b>paid 0</b> = valid tapi nggak dibayar.'])}
      <h4>⚠️ Tiket koreksi</h4><p>Dulu ada teknisi yang lolos sebagai freelance padahal udah terima gaji bulanan, jadi kelebihan dibayar. Kelebihannya dipotong dari tiket berikutnya. Misal kelebihan 10 tiket, minggu ini ngerjain 5 → 5 tiket itu jadi tiket koreksi dan nggak digaji.</p>
      <h4>📈 Pencapaian vs pembayaran</h4><p>Pencapaian dihitung dari <b>semua teknisi</b>. Pembayaran cuma dari <b>freelance yang layak bayar</b>.</p>`, [['Cek NIK saya', () => menuPick(1)], home]);
  }

  /* ---------- wiring ---------- */
  function open() { $('chat').classList.add('on'); $('fab').style.display = 'none'; if (!opened) { opened = true; menu(true); } setTimeout(() => $('chIn').focus(), 50); }
  $('fab').onclick = open;
  $('chClose').onclick = () => { $('chat').classList.remove('on'); $('fab').style.display = ''; };
  $('chHome').onclick = () => menu();
  $('chForm').addEventListener('submit', e => { e.preventDefault(); const v = $('chIn').value.trim(); if (!v) return; $('chIn').value = ''; ask(v); });
  window.TANYA = { open, ask };
})();
