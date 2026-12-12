/* Data model shared by the dashboard and Tanya ONT */
(function () {
  const D = window.TA_DATA;
  const BASE = new Date(D.meta.base + 'T00:00:00');
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dic = D.dict;
  const g = (k, i) => (i < 0 ? '' : dic[k][i]);

  const NOTE = {
    'SN Perangkat New Belum Terdeteksi': 'SN New belum kedeteksi',
    'SN Perangkat Old Belum Terdeteksi': 'SN Old belum kedeteksi',
    'SN Perangkat New Belum Terdeteksi, SN Perangkat Old Belum Terdeteksi': 'SN New & SN Old belum kedeteksi',
    'Ticket Kosong': 'tiket kosong (belum tercatat)'
  };

  const T = D.rows.map(r => {
    const t = {
      area: g('area', r[0]), region: g('region', r[1]), witel: g('witel', r[2]), sa: g('service_area', r[3]),
      sto: g('sto', r[4]), ticket: r[5], inet: r[6], nik: r[7], mitra: g('mitra', r[8]), status: g('status', r[9]),
      prio: g('priority', r[10]), snOld: r[11] ? r[11].split('|') : [], snNew: r[12] ? r[12].split('|') : [],
      day: r[13], batch: g('batch', r[14]), sub: g('submission_status', r[15]), gp: r[16], paid: r[17],
      valid: g('status_valid', r[18]), notes: g('invalid_notes', r[19]), subDay: r[20]
    };
    t.vb = t.valid === 'Valid 4' || (t.valid === 'Valid 3' && t.notes === 'SN Perangkat Old Belum Terdeteksi');
    t.fr = t.sub === 'FREELANCE';
    t.hak = t.vb && t.fr;
    t.cat = t.paid === 1 ? 'dibayar' : t.paid === 0 ? 'koreksi' : !t.fr ? 'nonfree' : !t.vb ? 'tidakvalid' : 'menunggu';
    t.reason = t.vb ? '' : (NOTE[t.notes] || t.notes || 'belum valid');
    return t;
  });

  const byNik = new Map(), byInet = new Map();
  T.forEach(t => {
    if (!byNik.has(t.nik)) byNik.set(t.nik, []);
    byNik.get(t.nik).push(t);
    byInet.set(t.inet, t);
  });

  /* ---------- RTWH (gudang) ---------- */
  const KEY = 'ta_rtwh_v1';
  let R = null;
  function loadRtwh() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    if (saved && saved.rows) { R = saved; R.sample = false; }
    else {
      const c = window.TA_RTWH;
      R = { posisi: c.posisi, uploadedAt: c.uploadedAt, by: c.by, file: c.file, sample: true,
        rows: c.rows.map(x => [x[0], x[1], 'Gudang ' + dic.witel[x[2]], x[3]]) };
    }
    applyRtwh();
  }
  function applyRtwh() {
    const m = new Map();
    R.rows.forEach(x => m.set(x[0], x));
    T.forEach(t => {
      t.rt = 'nosn'; t.umur = 0; t.rtTgl = -1; t.gudang = ''; t.giver = '';
      if (!t.snOld.length) return;
      const hits = t.snOld.map(s => m.get(s)).filter(x => x && x[1] <= R.posisi);
      if (hits.length === t.snOld.length) {
        t.rt = 'sudah'; t.rtTgl = Math.max(...hits.map(h => h[1])); t.gudang = hits[0][2]; t.giver = String(hits[0][3] || '');
      } else { t.rt = 'belum'; t.umur = Math.max(0, R.posisi - t.day); }
    });
  }
  function saveRtwh(next) {
    R = next; R.sample = false;
    try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) { /* storage unavailable: keep in memory */ }
    applyRtwh();
    hist(next);
  }
  function resetRtwh() { try { localStorage.removeItem(KEY); } catch (e) {} loadRtwh(); }
  function hist(next) {
    let h = history();
    if (next) h.unshift({ at: next.uploadedAt, by: next.by, file: next.file, n: next.rows.length });
    h = h.slice(0, 8);
    try { localStorage.setItem(KEY + '_hist', JSON.stringify(h)); } catch (e) {}
    return h;
  }
  function history() {
    let h = null;
    try { h = JSON.parse(localStorage.getItem(KEY + '_hist') || 'null'); } catch (e) {}
    return h || [{ at: '2026-12-12T09:10', by: 'Adil', file: 'RTWH_gudang_contoh.xlsx', n: window.TA_RTWH.rows.length },
      { at: '2026-12-05T08:45', by: 'Adil', file: 'RTWH_gudang_05Des.xlsx', n: 11204 },
      { at: '2026-11-28T10:02', by: 'Adil', file: 'RTWH_gudang_28Nov.xlsx', n: 7380 }];
  }
  loadRtwh();

  /* ---------- helpers ---------- */
  const nf = new Intl.NumberFormat('id-ID');
  const fmt = n => nf.format(n);
  const pct = (a, b) => (b ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '–');
  const pct2 = (a, b) => (b ? (a / b * 100).toFixed(2).replace('.', ',') + '%' : '–');
  const toDate = d => new Date(BASE.getTime() + d * 864e5);
  const dstr = d => { if (d < 0) return '–'; const x = toDate(d); return x.getDate() + ' ' + BLN[x.getMonth()]; };
  const iso = d => { const x = toDate(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const dayOf = s => Math.round((new Date(s + 'T00:00:00') - BASE) / 864e5);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = s => String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

  function count(list, f) { const m = new Map(); list.forEach(t => { const k = f(t); m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); }

  /* summary used by both the table and the bot */
  function summary(list) {
    const s = { n: list.length, v4: 0, v3: 0, v2: 0, v1: 0, vb: 0, complete: 0, close: 0, fr: 0, hak: 0, paid: 0, kor: 0, tunggu: 0,
      tdk: 0, nonfree: 0, snOld: 0, sudah: 0, belum: 0, b03: 0, b47: 0, b7: 0 };
    list.forEach(t => {
      if (t.valid === 'Valid 4') s.v4++; else if (t.valid === 'Valid 3') s.v3++; else if (t.valid === 'Valid 2') s.v2++; else s.v1++;
      if (t.vb) s.vb++; else s.tdk++;
      if (t.status === 'complete') s.complete++; else s.close++;
      if (t.fr) s.fr++; else s.nonfree++;
      if (t.hak) s.hak++;
      if (t.paid === 1) s.paid++;
      if (t.paid === 0) s.kor++;
      if (t.hak && t.paid < 0) s.tunggu++;
      if (t.rt !== 'nosn') s.snOld++;
      if (t.rt === 'sudah') s.sudah++;
      if (t.rt === 'belum') { s.belum++; if (t.umur <= 3) s.b03++; else if (t.umur <= 7) s.b47++; else s.b7++; }
    });
    return s;
  }

  const days = T.map(t => t.day).filter(d => d >= 0);
  window.TA = {
    T, byNik, byInet, dic, NOTE, summary, count, fmt, pct, pct2, dstr, iso, dayOf, esc, title,
    minDay: Math.min(...days), maxDay: Math.max(...days),
    get R() { return R; }, saveRtwh, resetRtwh, history, applyRtwh, BLN
  };
})();
