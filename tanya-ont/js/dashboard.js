/* RTWH Monitoring dashboard */
(function () {
  const { T, summary, count, fmt, pct2, dstr, iso, dayOf, esc, title } = TA;
  const $ = id => document.getElementById(id);
  const F = { from: TA.minDay, to: TA.maxDay, area: '', region: '', witel: '', sa: '', sto: '', rt: '' };
  let page = 0;
  const PER = 25;

  /* ---------- toast + modal ---------- */
  let tt;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => { t.style.display = 'none'; }, 2600); }
  function modal(html, wide) { $('dlg').className = 'dlg' + (wide ? ' wide' : ''); $('dlg').innerHTML = html; $('ov').classList.add('on'); $('dlg').scrollTop = 0; const f = $('dlg').querySelector('input'); (f || $('dlg')).focus({ preventScroll: true }); }
  function close() { $('ov').classList.remove('on'); }
  $('ov').addEventListener('click', e => { if (e.target.id === 'ov' || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.querySelectorAll('nav a[data-x]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast('Menu ini ada di Tactical Pro asli. Di prototype ini yang aktif: RTWH Monitoring dan Tanya ONT.'); }));

  /* ---------- filters ---------- */
  const LV = [['area', 'fArea'], ['region', 'fReg'], ['witel', 'fWitel'], ['sa', 'fSa'], ['sto', 'fSto']];
  function base(upto) {
    return T.filter(t => t.day >= F.from && t.day <= F.to && LV.slice(0, upto).every(([k]) => !F[k] || t[k] === F[k]));
  }
  function fillSelects() {
    LV.forEach(([k, id], i) => {
      const vals = [...new Set(base(i).map(t => t[k]))].sort();
      if (F[k] && !vals.includes(F[k])) F[k] = '';
      $(id).innerHTML = '<option value="">' + (k === 'sa' ? 'Pilih Service Area' : k === 'sto' ? 'Pilih STO' : 'ALL') + '</option>' + vals.map(v => `<option${v === F[k] ? ' selected' : ''}>${esc(v)}</option>`).join('');
    });
  }
  function filtered() {
    const lw = base(5);
    if (!F.rt) return lw;
    return lw.filter(t => F.rt === 'lewat' ? (t.rt === 'belum' && t.umur > 7) : t.rt === F.rt);
  }
  function readFilters() {
    F.from = $('fFrom').value ? dayOf($('fFrom').value) : TA.minDay;
    F.to = $('fTo').value ? dayOf($('fTo').value) : TA.maxDay;
    LV.forEach(([k, id]) => { F[k] = $(id).value; });
    F.rt = $('fRt').value;
  }
  LV.forEach(([k, id], i) => $(id).addEventListener('change', () => { F[k] = $(id).value; LV.slice(i + 1).forEach(([kk]) => { F[kk] = ''; }); fillSelects(); }));
  $('bFilter').addEventListener('click', () => { readFilters(); page = 0; render(); });
  $('bReset').addEventListener('click', () => { Object.assign(F, { from: TA.minDay, to: TA.maxDay, area: '', region: '', witel: '', sa: '', sto: '', rt: '' }); syncInputs(); page = 0; render(); });
  function syncInputs() { $('fFrom').value = iso(F.from); $('fTo').value = iso(F.to); $('fRt').value = F.rt; fillSelects(); }

  /* ---------- upload bar ---------- */
  function upd() {
    const R = TA.R, at = R.uploadedAt.replace('T', ' ').split(' ');
    const d = at[0].split('-');
    $('upd').innerHTML = `Last Uploaded data RTWH: <b>${esc(d[2] + '/' + d[1] + '/' + d[0] + ' ' + (at[1] || ''))}</b> oleh <b>${esc(R.by)}</b> · posisi gudang ${esc(dstr(R.posisi))} 2026 · ${fmt(R.rows.length)} baris
      ${R.sample ? '<span class="pill">Data gudang: contoh</span>' : '<span class="pill ok">Data gudang: hasil upload</span>'}
      <span class="ub"><button class="btn b-l" id="bTpl">⭳ Template RTWH</button><button class="btn" id="bUp">⭱ Upload Data RTWH</button><button class="btn b-p" id="bTg">➤ Kirim ke Telegram</button></span>`;
    $('bTpl').onclick = template; $('bUp').onclick = uploadDlg; $('bTg').onclick = telegram;
  }

  /* ---------- main table ---------- */
  function groupKey() { return F.sto ? 'sto' : F.sa ? 'sto' : F.witel ? 'sa' : (F.region || F.area) ? 'witel' : 'area'; }
  const NEXT = { area: 'area', witel: 'witel', sa: 'sa', sto: 'sto' };
  let groups = [];
  function table(list) {
    const k = groupKey();
    const m = new Map();
    list.forEach(t => { if (!m.has(t[k])) m.set(t[k], []); m.get(t[k]).push(t); });
    groups = [...m.entries()].sort((a, b) => (k === 'area' ? a[0].localeCompare(b[0]) : b[1].length - a[1].length));
    const lab = { area: 'REG', witel: 'WITEL', sa: 'SERVICE AREA', sto: 'STO' }[k];
    const cell = (gi, col, v) => `<a data-g="${gi}" data-c="${col}">${fmt(v)}</a>`;
    const row = (name, s, gi, tot) => `<tr${tot ? ' class="t"' : ''}>
      <td${tot ? ' class="r"' : ''}>${tot ? 'TOTAL' : (k === 'sto' ? esc(name) : `<button data-d="${gi}" title="Lihat rincian">${esc(name)}</button>`)}</td>
      <td${tot ? ' class="g"' : ''}>${cell(gi, 'all', s.n)}</td><td${tot ? ' class="g"' : ''}>${cell(gi, 'sn', s.snOld)}</td>
      <td${tot ? ' class="br"' : ''}>${cell(gi, 'sudah', s.sudah)}</td><td${tot ? ' class="br"' : ''}>${cell(gi, 'belum', s.belum)}</td>
      <td${tot ? ' class="n"' : ''}>${cell(gi, 'b03', s.b03)}</td><td${tot ? ' class="n"' : ''}>${cell(gi, 'b47', s.b47)}</td><td${tot ? ' class="n"' : ''}>${cell(gi, 'b7', s.b7)}</td>
      <td class="${tot ? 'n' : 'pc' + (s.snOld && s.sudah / s.snOld < 0.7 ? ' low' : '')}">${pct2(s.sudah, s.snOld)}</td></tr>`;
    const head = `<tr><th rowspan="3" class="r" style="width:170px">${lab}</th><th colspan="8" class="bl">MONITORING RTWH ONT OLD</th></tr>
      <tr><th colspan="2" class="g">REPLACEMENT</th><th colspan="2" class="br">RTWH</th><th colspan="4" class="n">UMUR BELUM RTWH</th></tr>
      <tr><th class="g">Jml Replace</th><th class="g">SN Old Terdeteksi</th><th class="br">Sudah RTWH</th><th class="br">Belum RTWH</th><th class="n">0–3 Hari</th><th class="n">4–7 Hari</th><th class="n">&gt; 7 Hari</th><th class="n">%</th></tr>`;
    const body = groups.length ? groups.map(([name, l], i) => row(k === 'area' ? name : name, summary(l), i)).join('') + row('', summary(list), -1, true)
      : '<tr><td colspan="9" style="padding:30px;color:var(--mute)">Tidak ada data untuk filter ini.</td></tr>';
    $('tRt').innerHTML = head + body;
    crumb();
  }
  function crumb() {
    const parts = [['Semua area', {}]];
    if (F.area) parts.push([title(F.area), { area: F.area }]);
    if (F.region) parts.push(['Reg ' + title(F.region), { area: F.area, region: F.region }]);
    if (F.witel) parts.push(['Witel ' + title(F.witel), { area: F.area, region: F.region, witel: F.witel }]);
    if (F.sa) parts.push(['SA ' + title(F.sa), { area: F.area, region: F.region, witel: F.witel, sa: F.sa }]);
    if (F.sto) parts.push(['STO ' + F.sto, null]);
    $('crumb').innerHTML = parts.map((p, i) => i === parts.length - 1 ? `<span style="color:var(--ink);font-weight:500">${esc(p[0])}</span>` : `<button data-cr="${i}">${esc(p[0])}</button> ›`).join(' ');
    $('crumb').querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { const p = parts[+b.dataset.cr][1]; ['area', 'region', 'witel', 'sa', 'sto'].forEach(x => { F[x] = p[x] || ''; }); syncInputs(); page = 0; render(); });
  }
  $('tRt').addEventListener('click', e => {
    const d = e.target.closest('[data-d]');
    if (d) {
      const [name, l] = groups[+d.dataset.d];
      const k = groupKey();
      if (k === 'area') F.area = name; else if (k === 'witel') { F.witel = name; F.area = l[0].area; F.region = l[0].region; } else if (k === 'sa') F.sa = name; else F.sto = name;
      syncInputs(); page = 0; render();
      return;
    }
    const a = e.target.closest('[data-c]');
    if (!a) return;
    const gi = +a.dataset.g, c = a.dataset.c;
    const l = gi < 0 ? filtered() : groups[gi][1];
    const nm = gi < 0 ? 'Total' : title(groups[gi][0]);
    const sel = { all: [t => true, 'Jml Replace'], sn: [t => t.rt !== 'nosn', 'SN Old terdeteksi'], sudah: [t => t.rt === 'sudah', 'Sudah RTWH'], belum: [t => t.rt === 'belum', 'Belum RTWH'],
      b03: [t => t.rt === 'belum' && t.umur <= 3, 'Belum RTWH 0–3 hari'], b47: [t => t.rt === 'belum' && t.umur > 3 && t.umur <= 7, 'Belum RTWH 4–7 hari'], b7: [t => t.rt === 'belum' && t.umur > 7, 'Belum RTWH > 7 hari'] }[c];
    openList(sel[1] + ' · ' + nm, l.filter(sel[0]).sort((a, b) => b.umur - a.umur || b.day - a.day));
  });

  /* ---------- ticket rows ---------- */
  const PAY = { dibayar: ['Dibayar', 't-ok'], koreksi: ['Tiket koreksi', 't-no'], nonfree: ['Bukan freelance', 't-mute'], tidakvalid: ['Belum valid', 't-no'], menunggu: ['Menunggu diajukan', 't-wait'] };
  function rtTag(t) {
    if (t.rt === 'sudah') return `<span class="tag t-ok">Sudah · ${esc(dstr(t.rtTgl))}</span><div style="font-size:11px;color:var(--mute)">${esc(t.gudang)}${t.giver && t.giver !== t.nik ? ' · dikembalikan NIK ' + esc(t.giver) : ''}</div>`;
    if (t.rt === 'belum') return `<span class="tag ${t.umur > 7 ? 't-no' : 't-wait'}">Belum · ${t.umur} hari</span>`;
    return '<span class="tag t-mute">SN Old tidak ada</span>';
  }
  function rowsHtml(list) {
    const h = '<thead><tr><th>No inet</th><th>NIK</th><th>STO / Witel</th><th>Tgl kerja</th><th>SN Old</th><th>Status RTWH</th><th>Pembayaran</th></tr></thead>';
    return h + '<tbody>' + list.map(t => `<tr><td data-l="No inet">${esc(t.inet)}<div style="font-size:11px;color:var(--mute)">${esc(t.ticket || '–')}</div></td>
      <td data-l="NIK"><a data-nik="${esc(t.nik)}">${esc(t.nik)}</a><div style="font-size:11px;color:var(--mute)">${esc(title(t.sub))}</div></td>
      <td data-l="STO / Witel">${esc(t.sto)} · ${esc(title(t.witel))}<div style="font-size:11px;color:var(--mute)">${esc(title(t.sa))}</div></td>
      <td data-l="Tgl kerja">${esc(dstr(t.day))}<div style="font-size:11px;color:var(--mute)">${esc(t.status)}</div></td>
      <td data-l="SN Old" style="font-size:12px">${t.snOld.map(esc).join('<br>') || '–'}</td>
      <td data-l="Status RTWH">${rtTag(t)}</td>
      <td data-l="Pembayaran"><span class="tag ${PAY[t.cat][1]}">${PAY[t.cat][0]}</span><div style="font-size:11px;color:var(--mute)">${t.gp > 0 ? 'Kloter ' + t.gp + ' · ' + esc(t.batch) : t.reason ? esc(t.reason) : esc(t.valid)}</div></td></tr>`).join('') + '</tbody>';
  }

  /* detail modal, also used by Tanya ONT */
  function openList(ttl, list) {
    let p = 0;
    const draw = () => {
      const slice = list.slice(p * 50, p * 50 + 50);
      modal(`<h3>${esc(ttl)}</h3><p class="sub">${fmt(list.length)} tiket</p>
        <div class="tw"><table class="lst stack">${rowsHtml(slice)}</table></div>
        <div class="pg"><span>${list.length ? fmt(p * 50 + 1) + '–' + fmt(p * 50 + slice.length) + ' dari ' + fmt(list.length) : 'Tidak ada tiket'}</span>
        <span><button data-p="-1">‹ Sebelumnya</button> <button data-p="1">Berikutnya ›</button> <button class="btn" data-x="1">⭳ Download</button> <button class="btn b-g" data-close>Tutup</button></span></div>`, true);
      $('dlg').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const np = p + +b.dataset.p; if (np >= 0 && np * 50 < list.length) { p = np; draw(); } });
      $('dlg').querySelector('[data-x]').onclick = () => download(list, ttl);
    };
    draw();
  }
  document.addEventListener('click', e => { const a = e.target.closest('a[data-nik]'); if (a && !a.closest('.chat')) { const l = TA.byNik.get(a.dataset.nik) || []; openList('Semua tiket NIK ' + a.dataset.nik, l); } });

  /* ---------- top NIK ---------- */
  function top(list) {
    const m = new Map();
    list.filter(t => t.rt === 'belum').forEach(t => { if (!m.has(t.nik)) m.set(t.nik, []); m.get(t.nik).push(t); });
    const arr = [...m.entries()].map(([nik, l]) => ({ nik, l, n: l.length, b7: l.filter(t => t.umur > 7).length, max: Math.max(...l.map(t => t.umur)) })).sort((a, b) => b.n - a.n || b.max - a.max).slice(0, 10);
    const mx = arr.length ? arr[0].n : 1;
    $('tTop').innerHTML = arr.length ? '<thead><tr><th>#</th><th>NIK</th><th>Witel · mitra</th><th class="num">Belum RTWH</th><th class="num">&gt; 7 hari</th><th class="num">Terlama</th><th></th></tr></thead><tbody>' +
      arr.map((x, i) => `<tr><td data-l="#">${i + 1}</td><td data-l="NIK"><a data-top="${i}">${esc(x.nik)}</a><div style="font-size:11px;color:var(--mute)">${esc(title(x.l[0].sub))}</div></td>
      <td data-l="Witel · mitra">${esc(title(x.l[0].witel))}<div style="font-size:11px;color:var(--mute)">${esc(title(x.l[0].mitra))}</div></td>
      <td class="num" data-l="Belum RTWH"><b>${fmt(x.n)}</b></td><td class="num" data-l="> 7 hari">${fmt(x.b7)}</td><td class="num" data-l="Terlama">${x.max} hari</td>
      <td data-l="" style="width:22%"><div class="bar"><i style="width:${x.n / mx * 100}%"></i></div></td></tr>`).join('') + '</tbody>'
      : '<tbody><tr><td style="padding:24px;color:var(--mute)">Semua ONT Old di filter ini sudah kembali ke gudang.</td></tr></tbody>';
    $('tTop').querySelectorAll('[data-top]').forEach(a => a.onclick = () => { const x = arr[+a.dataset.top]; openList('ONT Old belum RTWH · NIK ' + x.nik, x.l.sort((a, b) => b.umur - a.umur)); });
  }

  /* ---------- ticket list ---------- */
  let cur = [];
  function list(all) {
    const q = $('q').value.trim().toLowerCase(), s = $('qRt').value;
    cur = all.filter(t => (!s || t.rt === s) && (!q || t.nik.includes(q) || t.inet.includes(q) || t.sto.toLowerCase() === q || t.ticket.toLowerCase().includes(q) || t.snOld.some(x => x.toLowerCase().includes(q))));
    cur.sort((a, b) => (b.rt === 'belum') - (a.rt === 'belum') || b.umur - a.umur || b.day - a.day);
    const pages = Math.max(1, Math.ceil(cur.length / PER));
    if (page >= pages) page = pages - 1;
    $('tList').innerHTML = cur.length ? rowsHtml(cur.slice(page * PER, page * PER + PER)) : '<tbody><tr><td style="padding:24px;color:var(--mute)">Tidak ada tiket yang cocok.</td></tr></tbody>';
    $('pg').innerHTML = `<span>Menampilkan ${cur.length ? fmt(page * PER + 1) : 0}–${fmt(Math.min(cur.length, page * PER + PER))} dari ${fmt(cur.length)} tiket</span><span><button id="pPrev">‹ Sebelumnya</button> Hal ${page + 1}/${pages} <button id="pNext">Berikutnya ›</button></span>`;
    $('pPrev').onclick = () => { if (page > 0) { page--; list(filtered()); } };
    $('pNext').onclick = () => { if ((page + 1) * PER < cur.length) { page++; list(filtered()); } };
  }
  let qt;
  $('q').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { page = 0; list(filtered()); }, 200); });
  $('qRt').addEventListener('change', () => { page = 0; list(filtered()); });
  $('bXls').onclick = () => download(cur, 'Daftar tiket RTWH');

  /* ---------- download ---------- */
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function download(l, name) {
    const data = l.map(t => ({ area: t.area, region: t.region, witel: t.witel, service_area: t.sa, sto: t.sto, ticket_id: t.ticket, no_inet: t.inet, nik: t.nik, mitra: t.mitra, submission_status: t.sub,
      status: t.status, tgl_kerja: iso(t.day), status_valid: t.valid, invalid_notes: t.notes, group_paid: t.gp > 0 ? t.gp : '', batch: t.batch, paid: t.paid < 0 ? '' : t.paid,
      sn_perangkat_old: t.snOld.join(' '), status_rtwh: t.rt === 'sudah' ? 'Sudah' : t.rt === 'belum' ? 'Belum' : 'SN Old tidak ada', umur_belum_rtwh: t.rt === 'belum' ? t.umur : '', tgl_terima_gudang: t.rtTgl >= 0 ? iso(t.rtTgl) : '', gudang: t.gudang }));
    const fn = name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');
    if (window.XLSX) {
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'RTWH');
      save(new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/octet-stream' }), fn + '.xlsx');
    } else {
      const keys = Object.keys(data[0] || { kosong: '' });
      const csv = [keys.join(',')].concat(data.map(r => keys.map(k => '"' + String(r[k]).replace(/"/g, '""') + '"').join(','))).join('\n');
      save(new Blob([csv], { type: 'text/csv' }), fn + '.csv');
    }
    toast('File sedang diunduh');
  }

  /* ---------- template + upload ---------- */
  function template() {
    const ex = T.filter(t => t.snOld.length).slice(0, 3);
    const csv = 'sn_perangkat_old,tgl_terima_gudang,gudang,nik_pengembali\n' + ex.map(t => `${t.snOld[0]},${iso(Math.min(t.day + 3, TA.maxDay))},Gudang ${title(t.witel)},${t.nik}`).join('\n') + '\n';
    save(new Blob([csv], { type: 'text/csv' }), 'Template_RTWH.csv');
    toast('Template RTWH diunduh (format CSV, bisa dibuka di Excel)');
  }
  function uploadDlg() {
    const h = TA.history();
    modal(`<h3>Upload Data RTWH</h3><p class="sub">Data penerimaan ONT Old dari gudang. Pakai format dari tombol Template RTWH. Kolom wajib: <b>sn_perangkat_old</b>, <b>tgl_terima_gudang</b>; kolom <b>gudang</b> dan <b>nik_pengembali</b> opsional.</p>
      <div class="f" style="margin-bottom:12px"><label for="upBy">Diupload oleh</label><input id="upBy" value="Adil"></div>
      <label class="drop" id="drop" for="upFile">Tarik file .xlsx / .csv ke sini, atau <u>pilih file</u></label><input type="file" id="upFile" accept=".xlsx,.xls,.csv" class="sr">
      <div id="upRes"></div>
      <div class="row">${TA.R.sample ? '' : '<button class="btn b-g" id="upReset">Pakai data contoh lagi</button>'}<button class="btn b-l" data-close>Batal</button><button class="btn" id="upSave" disabled style="opacity:.5">Simpan &amp; perbarui dashboard</button></div>
      <p style="margin:14px 0 0;font-size:12px;color:var(--mute)">Riwayat: ${h.map(x => esc(x.at.replace('T', ' ').slice(5)) + ' ' + esc(x.by) + ' (' + fmt(x.n) + ' baris)').join(' · ')}</p>
      <p style="margin:6px 0 0;font-size:11px;color:var(--mute)">Prototype: data upload disimpan di browser ini saja. Di sistem asli, data tersimpan di server dan dipakai semua pengguna.</p>`);
    const drop = $('drop');
    ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('hov'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('hov')));
    drop.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]); });
    $('upFile').addEventListener('change', e => { if (e.target.files[0]) readFile(e.target.files[0]); });
    if ($('upReset')) $('upReset').onclick = () => { TA.resetRtwh(); close(); render(); toast('Kembali ke data gudang contoh'); };
  }
  function parseDate(v) {
    if (v instanceof Date && !isNaN(v)) return dayOf(v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0'));
    if (typeof v === 'number' && v > 20000) { const d = new Date(Math.round((v - 25569) * 864e5)); return dayOf(d.toISOString().slice(0, 10)); }
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return dayOf(m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0'));
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
    if (m) return dayOf(m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'));
    return null;
  }
  function csvRows(text) {
    const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
    const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
    const split = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(x => x.trim()); };
    const head = split(lines[0]);
    return lines.slice(1).map(l => { const v = split(l), o = {}; head.forEach((h, i) => { o[h] = v[i]; }); return o; });
  }
  let pending = null;
  function readFile(file) {
    const res = $('upRes');
    res.innerHTML = '<div class="res">Membaca ' + esc(file.name) + '…</div>';
    const rd = new FileReader();
    const isCsv = /\.csv$/i.test(file.name);
    rd.onload = () => {
      let rows;
      try {
        if (isCsv) rows = csvRows(rd.result);
        else {
          if (!window.XLSX) throw new Error('Pembaca Excel belum termuat. Coba lagi sebentar, atau simpan file sebagai CSV.');
          const wb = XLSX.read(rd.result, { type: 'array', cellDates: true });
          rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        }
      } catch (e) { res.innerHTML = '<div class="res err">' + esc(e.message || 'File tidak bisa dibaca.') + '</div>'; return; }
      validate(file.name, rows);
    };
    if (isCsv) rd.readAsText(file); else rd.readAsArrayBuffer(file);
  }
  function validate(name, rows) {
    const res = $('upRes');
    if (!rows.length) { res.innerHTML = '<div class="res err">File kosong.</div>'; return; }
    const keys = Object.keys(rows[0]), low = keys.map(k => k.toLowerCase());
    const find = test => { const i = low.findIndex(test); return i < 0 ? null : keys[i]; };
    const kSn = find(k => k.includes('sn') && k.includes('old')) || find(k => k.includes('sn') || k.includes('serial'));
    const kTg = find(k => k.includes('tgl') || k.includes('tanggal') || k.includes('date'));
    const kGd = find(k => k.includes('gudang') || k.includes('warehouse'));
    const kNk = find(k => k.includes('nik'));
    if (!kSn || !kTg) { res.innerHTML = `<div class="res err">Kolom wajib tidak ditemukan. Butuh kolom <b>sn_perangkat_old</b> dan <b>tgl_terima_gudang</b>. Kolom di file: ${esc(keys.join(', '))}</div>`; return; }
    const known = new Set(); T.forEach(t => t.snOld.forEach(s => known.add(s)));
    const out = [], seen = new Set(); let bad = 0, unk = 0, dup = 0;
    rows.forEach(r => {
      const sn = String(r[kSn] || '').replace(/^ONT\s*:\s*/i, '').trim(); const d = parseDate(r[kTg]);
      if (!sn || d === null) { bad++; return; }
      if (seen.has(sn)) { dup++; return; }
      seen.add(sn); if (!known.has(sn)) unk++;
      out.push([sn, d, kGd ? String(r[kGd] || '') : '', kNk ? String(r[kNk] || '') : '']);
    });
    if (!out.length) { res.innerHTML = '<div class="res err">Tidak ada baris yang bisa dipakai. Cek format tanggal (YYYY-MM-DD atau DD/MM/YYYY).</div>'; return; }
    const posisi = Math.max(...out.map(x => x[1]));
    res.innerHTML = `<div class="res"><b>${esc(name)}</b> · ${fmt(rows.length)} baris<br>
      <span class="okc">✔ ${fmt(out.length - unk)} SN Old cocok dengan tiket replacement</span><br>
      ${unk ? `<span class="warn">⚠ ${fmt(unk)} SN Old tidak ditemukan di data replacement (tetap disimpan)</span><br>` : ''}
      ${dup ? `<span class="warn">⚠ ${fmt(dup)} baris dobel dilewati</span><br>` : ''}
      ${bad ? `<span class="err">✖ ${fmt(bad)} baris dilewati (SN atau tanggal kosong/salah)</span><br>` : ''}
      <span style="color:var(--mute)">Tanggal posisi gudang: ${esc(dstr(posisi))} 2026 (tanggal terima paling akhir)</span></div>`;
    pending = { name, out, posisi };
    const b = $('upSave'); b.disabled = false; b.style.opacity = 1;
    b.onclick = () => {
      const now = new Date(), p2 = n => String(n).padStart(2, '0');
      TA.saveRtwh({ posisi: pending.posisi, uploadedAt: `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}T${p2(now.getHours())}:${p2(now.getMinutes())}`, by: $('upBy').value.trim() || 'Adil', file: pending.name, rows: pending.out });
      close(); render(); toast('Data RTWH tersimpan. Dashboard dan Tanya ONT sudah pakai data baru.');
    };
  }

  /* ---------- telegram ---------- */
  function telegram() {
    const l = filtered(), s = summary(l);
    const scope = [F.area, F.witel && 'Witel ' + F.witel, F.sa && 'SA ' + F.sa, F.sto && 'STO ' + F.sto].filter(Boolean).map(title).join(' › ') || 'Nasional';
    const m = new Map(); l.filter(t => t.rt === 'belum').forEach(t => m.set(t.nik, (m.get(t.nik) || 0) + 1));
    const tops = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const txt = `📦 *Update RTWH ONT Old*\n${scope} · posisi ${dstr(TA.R.posisi)} 2026\n\nSN Old terdeteksi: ${fmt(s.snOld)}\nSudah RTWH: ${fmt(s.sudah)} (${pct2(s.sudah, s.snOld)})\nBelum RTWH: ${fmt(s.belum)}\n  • 0–3 hari: ${fmt(s.b03)}\n  • 4–7 hari: ${fmt(s.b47)}\n  • >7 hari: ${fmt(s.b7)} ⚠️\n\nNIK belum RTWH terbanyak:\n${tops.map((x, i) => `${i + 1}. ${x[0]} – ${x[1]} ONT`).join('\n') || '-'}\n\nCek detail: menu RTWH Monitoring / Tanya ONT`;
    modal(`<h3>Kirim ke Telegram</h3><p class="sub">Pratinjau pesan untuk grup Telegram area. Di prototype ini pesan tidak benar-benar terkirim; salin teksnya kalau mau dicoba.</p><pre class="tg">${esc(txt)}</pre>
      <div class="row"><button class="btn b-l" data-close>Tutup</button><button class="btn b-p" id="tgCopy">Salin pesan</button></div>`);
    $('tgCopy').onclick = () => { navigator.clipboard.writeText(txt).then(() => toast('Pesan disalin'), () => toast('Tidak bisa menyalin otomatis. Blok teksnya lalu salin manual.')); };
  }

  /* ---------- card buttons ---------- */
  $('bPrev').onclick = () => $('cList').scrollIntoView({ behavior: 'smooth' });
  $('bPrev2').onclick = () => $('cTop').scrollIntoView({ behavior: 'smooth' });
  $('bColl').onclick = () => { const b = $('rtBody'); b.hidden = !b.hidden; $('bColl').textContent = b.hidden ? '›' : '⌄'; };
  $('bRef').onclick = () => { render(); toast('Data dimuat ulang'); };
  $('bTop').onclick = () => { ['area', 'region', 'witel', 'sa', 'sto'].forEach(x => { F[x] = ''; }); syncInputs(); render(); };

  function render() {
    const l = filtered();
    upd(); table(l); top(l); list(l);
    $('foot').textContent = `Prototype Tactical Pro · data replacement: ${TA.T.length.toLocaleString('id-ID')} tiket (${dstr(TA.minDay)} – ${dstr(TA.maxDay)} 2026, file ${window.TA_DATA.meta.source}) · data gudang: ${TA.R.sample ? 'contoh' : 'upload ' + TA.R.by}`;
  }
  syncInputs();
  render();
  window.TAD = { openList, toast, render };
})();
