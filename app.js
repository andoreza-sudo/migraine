{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), cp = o => JSON.parse(JSON.stringify(o));
const framed = self !== top; // inside Claude, or her own installed copy
const COL = { mig: 'var(--rose)', body: 'var(--peach)', head: 'var(--plum)', none: 'var(--line)', other: 'var(--dim)' };
let recs = {}, set = { u: 0, name: '', period: 1, aloud: 0, meds: [], own: {}, am: '08:00', pm: '21:00' };
let view = 'check', kind = 'm', date = MJ.logDate(Date.now()), days = 30, demo = false;

/* ---------- storage: this device always, plus the private account copy when inside Claude ---------- */
let db = null, uid = null, dl = null, okLocal = true; const chain = {}, KEY = 'mj1';
const local = () => { try { localStorage.setItem(KEY, JSON.stringify({ recs, set })); okLocal = true; } catch { okLocal = false; } };
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x) { recs = x.recs || {}; set = { ...set, ...x.set }; } } catch {}
const push = (id, o) => { if (!db) return Promise.resolve(); return chain[id] = (chain[id] || Promise.resolve()).then(() => db.doc('data/users/' + uid + '/' + id).set(cp(o))).then(() => stat('Saved.'), () => stat('Saved on this device. The account copy will retry with your next entry.')); };
const saveDay = d => { recs[d].u = Date.now(); local(); stat(okLocal || db ? 'Saved.' : 'Not saved: this browser blocks storage.'); push(d, recs[d]); };
const saveSet = () => { set.u = Date.now(); local(); push('settings', set); };
const stat = s => { $('stat').textContent = s; };
async function cloud() {
  if (!self.claude || !claude.use) return;
  claude.use('downloads').then(x => dl = x).catch(() => {});
  claude.use('dictation').then(d => { if (d) { mic = claudeMic(d); drawCheck(); } }).catch(() => {});
  try {
    const [a, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!a || !u) return; const id = await u.id(); if (!id) return;
    const s = await a.collection('data/users/' + id).get(), up = [], sd = s.docs.find(x => x.id === 'settings'), er = sd && sd.data().er || 0; for (const k in recs) if ((recs[k].u || 0) < er) delete recs[k];
    db = a; uid = id; const seen = {};
    for (const x of s.docs) { const v = cp(x.data()), k = x.id; seen[k] = 1; if (k === 'settings') { if ((v.u || 0) > set.u) set = { ...set, ...v }; else if (set.u > (v.u || 0)) up.push(['settings', set]); } else if (!recs[k] || (v.u || 0) > (recs[k].u || 0)) recs[k] = v; else if ((recs[k].u || 0) > (v.u || 0)) up.push([k, recs[k]]); }
    for (const k in recs) if (!seen[k]) up.push([k, recs[k]]);
    local(); if (!s.metadata.fromCache) up.forEach(x => push(...x)); if (!sess.touched) open(kind); show(view);
  } catch {}
}

/* ---------- microphone ---------- */
let mic = null, live = false;
function claudeMic(d) { let on = {}; d.onPartial(x => on.part && on.part(x.text)); d.onFinal(x => on.fin && on.fin(x.text)); d.onState(x => { if (x.state === 'idle') on.end && on.end(); }); return { start(h) { on = h; return d.start(); }, stop() { return d.stop(); } }; }
const SR = self.SpeechRecognition || self.webkitSpeechRecognition;
if (SR && !framed) mic = { // keeps listening through pauses, and starts again if the phone stops it
  want: false, r: null,
  start(h) {
    this.want = true; let quiet = 0;
    const go = () => { const r = this.r = new SR(); let parts = [], sent = 0; r.lang = navigator.language || 'en-US'; r.interimResults = true; r.continuous = true;
      r.onresult = e => { // Android repeats a growing phrase as if it were new results, so a result that extends the last one replaces it
        parts = []; for (const x of e.results) { const t = x[0].transcript.trim(), last = parts[parts.length - 1]; if (!t) continue; if (last != null && t.toLowerCase().startsWith(last.toLowerCase())) parts[parts.length - 1] = t; else if (last == null || !last.toLowerCase().startsWith(t.toLowerCase())) parts.push(t); }
        while (sent < parts.length - 1) h.fin(parts[sent++]); h.part(parts[parts.length - 1] || '');
      };
      r.onerror = e => { if (/not-allowed|service-not-allowed|audio-capture/.test(e.error)) { this.want = false; h.err(e.error); } else if (e.error === 'network') { this.want = false; h.err('network'); } };
      r.onend = () => { if (parts.length) { quiet = 0; while (sent < parts.length) h.fin(parts[sent++]); } else quiet++; if (this.want && quiet < 2) { try { go(); } catch { this.want = false; h.end(); } } else { this.want = false; h.end(); } };
      r.start(); };
    try { go(); return Promise.resolve(); } catch (e) { this.want = false; return Promise.reject(e); }
  },
  stop() { this.want = false; if (this.r) this.r.stop(); }
};
function setLive(x) { live = x; $('lead').hidden = x || !!$('say').value; $('say').hidden = x; if (x) $('foot').innerHTML = ''; $('disc').classList.toggle('live', x); $('dtxt').textContent = x ? 'Listening. Tap to stop' : mic ? 'Tap and talk' : 'Tap to type'; $('icm').hidden = !mic; $('ick').hidden = !!mic; $('nomic').hidden = !!mic; $('disc').style.fontSize = x ? '13px' : ''; }
function listen() {
  if (!mic) { $('say').focus(); return; }
  sess.miss = 0; const h = { part: t => { $('live').textContent = said = t; pt = pt || setTimeout(() => { pt = 0; if (live) drawList(said); }, 150); }, fin: heard, end: () => { clearTimeout(pt); pt = 0; setLive(false); drawCheck(); read(true); if (!/blocked|internet/.test($('live').textContent)) $('live').textContent = ''; aloud(); }, err: e => { setLive(false); $('live').textContent = e === 'network' ? 'Voice needs an internet connection. You can type instead.' : 'The microphone is blocked. Allow it in the browser settings, or type instead.'; } };
  $('live').textContent = ''; let p; try { p = mic.start(h); } catch (e) { p = Promise.reject(e); } setLive(true);
  Promise.resolve(p).catch(() => { setLive(false); $('live').textContent = "The microphone didn't start. Type here, or use your keyboard's microphone key."; });
}
let spoken = '', said = '', pt = 0;
function aloud() { // hands-free: ask the next question, then listen
  if (!set.aloud || !mic || framed || !self.speechSynthesis || view !== 'check' || !sess.touched) return;
  const q = current(); if (!q || spoken === q.id) return; spoken = q.id;
  const u = new SpeechSynthesisUtterance(ques(q)); u.rate = .95; u.onend = () => { if (view === 'check' && !live) listen(); }; speechSynthesis.speak(u);
}

/* ---------- check-in ---------- */
let sess = {};
const ques = q => typeof q.q === 'string' ? q.q : q.q[kind];
const COMMON = ['nausea', 'dizzy', 'light', 'sound', 'neck', 'tired', 'belly', 'fog'];
const optsOf = q => q.id === 'prev' && kind === 'm' ? [[1, 'Yes'], ['later', 'Not yet'], ['night', 'I take it at night'], [2, "Don't have one"]] : q.id === 'meds' ? MJ.medList(set.meds).map(m => [m[0], m[0]]) : q.t === 'num' ? q.o.map(n => [n, n]) : q.id === 'sym' ? (set.own.sym || []).map(k => [k, k]).concat([...q.o].sort((a, b) => (COMMON.indexOf(a[0]) + 99) % 99 - (COMMON.indexOf(b[0]) + 99) % 99)) : q.t === 'multi' ? q.o.concat((set.own[q.id] || []).map(k => [k, k])) : q.o;
function pickKind() { // night after 5, morning before noon; in between, or while an attack is fresh, "right now"
  const h = new Date().getHours(), t = MJ.logDate(Date.now()), a = recs[t] && recs[t].a; if (h < 4) return 'n';
  if (a && Date.now() - (a.t || 0) < 6 * 36e5 && h < 20) return 'a'; return h < 12 ? 'm' : h < 17 ? 'a' : 'n';
}
function open(k) {
  kind = k; const r = recs[date] && recs[date][k] || {}, { text = '', t, sk = [], fx = [], ...v } = r;
  sess = { base: cp(v), old: text, fx: [...fx], man: {}, skip: Object.fromEntries(sk.map(x => [x, 1])), cur: null, touched: false, warned: {} }; spoken = ''; $('say').value = text; $('red').hidden = true; $('live').textContent = ''; aiNote(''); ticked = {}; drawCheck();
}
const fresh = () => { const s = $('say').value; return s.startsWith(sess.old) ? s.slice(sess.old.length) : s; }; // only read new words, so old fixes stay fixed
function vals(extra) {
  const f = fresh(), ai = sess.ai && f.startsWith(sess.ai.text) ? sess.ai : null, rest = (ai ? f.slice(ai.text.length) : f) + (extra ? '. ' + extra : ''), v = { ...sess.base }, held = k => sess.fx.includes(k) && !(k in sess.man);
  const put = p => { for (const k in p) if (!held(k)) v[k] = Array.isArray(p[k]) && Array.isArray(v[k]) ? [...new Set([...v[k], ...p[k]])] : p[k]; };
  if (ai) { put(ai.v); const own = MJ.parse(ai.text, kind, set.meds, date < MJ.logDate(Date.now()), lastKind()); // where Claude left a blank, keep a plain "none" or "fine" the phone heard, so a tick never disappears
    for (const k of ['sym', 'expo', 'meds', 'skip', 'caf', 'alc', 'move', 'period']) { const x = own[k]; if (v[k] == null && !held(k) && (x === 0 || Array.isArray(x) && !x.length)) v[k] = x; } }
  const p = MJ.parse(rest, kind, set.meds, date < MJ.logDate(Date.now()), lastKind()); put(p);
  const pain = p.pain != null ? p.pain : ai && ai.v.pain;
  if (kind === 'a' && pain != null && sess.base.pain != null && !held('pain')) v.pain = Math.max(pain, sess.base.pain); // easing later must not erase the worst
  for (const q of ['sym', 'expo', 'food']) for (const k of set.own[q] || []) if (!held(q) && MJ.said(rest, k)) v[q] = [...new Set([...(v[q] || []), k])]; // things she added herself, heard by name
  Object.assign(v, sess.man); return v;
}
const dayD = () => recs[date] ? MJ.merge({ ...recs[date], [kind]: undefined }) : null; // what the other check-ins already said
const CARRY = ['kind', 'pain', 'start', 'meds', 'relief', 'pf', 'feel', 'dur', 'skip', 'caf', 'prev', 'ev', 'evs', 'evw', 'limb'];
const lastKind = () => { const y = recs[MJ.addDay(date, -1)], t = dayD(); return t && t.kind && t.kind !== 'none' ? t.kind : y ? MJ.merge(y).kind : null; }; // so "still have it" means something
const full = (v, D) => { const o = { ...v }; if (D && kind === 'n') for (const k of CARRY) if (o[k] == null && D[k] != null && !(k === 'dur' && D.dur === 0) && !(k === 'kind' && D.kind === 'none') && !(k === 'meds' && !D.meds.length)) o[k] = D[k]; return o; }; // night never re-asks what the day already told us
const qs = v => MJ.questions(kind, v, dayD(), set);
const known = (q, v) => v[q.id] != null;
const unsure = v => v.kind == null && !sess.skip.kind && !!(v.pain || v.meds && v.meds.length || v.sym && v.sym.length); // counts as a migraine or not? worth one question
function current() { // no question unless she taps a line, asks for them, or we need the one that matters
  const v = full(vals(), dayD()), L = qs(v), open = sess.cur && MJ.Q.find(q => q.id === sess.cur); if (open) return open;
  if (sess.step || set.aloud && sess.touched) return L.find(q => !known(q, v) && !sess.skip[q.id]);
  return !live && sess.touched && unsure(v) ? L.find(q => q.id === 'kind') : undefined;
}
function keep() { const r = recs[date] = recs[date] || { d: date }; r[kind] = { ...vals(), text: $('say').value.trim(), sk: Object.keys(sess.skip), fx: [...new Set([...sess.fx, ...Object.keys(sess.man)])], t: kind === 'a' ? Date.now() : r[kind] && r[kind].t || Date.now() }; sess.touched = true; saveDay(date); }
let kt, tt; const later = () => { clearTimeout(kt); kt = setTimeout(() => { kt = 0; keep(); }, 500); };
function flush() { if (kt) { clearTimeout(kt); kt = 0; keep(); } }
function heard(t) {
  said = ''; t = t.trim(); if (!t) return; const q = current(), a = q && MJ.answer(t, q, set.meds), s = $('say').value.trim();
  $('say').value = s + (s ? /[.!?]$/.test(s) ? ' ' : '. ' : '') + t; // the full stop keeps one breath from changing the meaning of the next
  if (a !== undefined) { sess.man[q.id] = a; if (sess.cur === q.id) sess.cur = null; }
  sess.miss = !flag(t) && !pass && !Object.keys(vals()).length;
  keep(); drawCheck(); read(false);
}
const alarm = c => { $('red').hidden = false; $('redm').hidden = c; $('redc').hidden = !c; $('redok').textContent = c ? 'Close' : 'A doctor has told me this is my usual migraine'; $('red').scrollIntoView({ block: 'center' }); };
const AURA = ['numb', 'speech', 'vision']; // only these can be waved off, one sign at a time; anything else always warns again
const flag = t => { // this breath, plus anything that only adds up across breaths: "hit my head" ... "I'm on a blood thinner"
  const f = [...new Set([...MJ.redFlag(t, set.meds), ...MJ.redFlag(fresh(), set.meds).filter(x => !sess.warned[x])])].filter(x => !(sess.okd || []).includes(x)); if (f.length) { sess.red = f; f.forEach(x => sess.warned[x] = 1); alarm(f.includes('crisis')); } return f.length; };

/* ---------- smart reading: Claude, through our own /api/read ---------- */
const PK = 'mj-pass'; let pass = ''; try { pass = !framed && localStorage.getItem(PK) || ''; } catch {}
let busyAI = 0, again = 0, lastAI = 0, rt; const WHY = { passcode: 'The passcode is wrong.', setup: 'The key and passcode are not set up in Vercel yet.', key: 'Claude did not accept the API key.', credit: 'The Claude account is out of credit.', busy: 'Claude is busy. Try again in a minute.', off: 'No connection.' };
async function ask(body, code) {
  const c = new AbortController(), k = setTimeout(() => c.abort(), 25000);
  try { const r = await fetch('api/read', { method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json', 'x-pass': encodeURIComponent(code) }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); return r.ok && j.v ? j : { error: j.error || 'ai' }; } catch { return { error: 'off' }; } finally { clearTimeout(k); }
}
const aiNote = t => { $('aist').textContent = t; };
async function read(final) { // live every 6 seconds at most, then once more, carefully, when she stops
  clearTimeout(rt); if (!pass) return; const text = fresh(); if (text.trim().length < 6) return;
  if (sess.ai && sess.ai.text === text && (sess.ai.final || !final)) return;
  if (busyAI) { again = Math.max(again, final ? 2 : 1); return; }
  const gap = 6000 - (Date.now() - lastAI); if (!final && gap > 0) { rt = setTimeout(() => read(false), gap); return; }
  busyAI = 1; lastAI = Date.now(); const s = sess, d = date, k = kind, whole = $('say').value.trim(); if (final) aiNote('Reading it over…');
  const j = await ask({ kind: k, text, final, back: d < MJ.logDate(Date.now()), own: set.own, meds: set.meds.filter(m => m.cls !== 'p' && m.name).map(m => m.name), prev: set.meds.filter(m => m.cls === 'p' && m.name).map(m => m.name) }, pass);
  busyAI = 0; const more = again; again = 0;
  if (j.error) { if (s === sess) { aiNote(final ? (WHY[j.error] || 'Claude did not answer.') + ' Using the simple reader for now.' : ''); } }
  else {
    if (final) learn(j);
    if (s === sess) {
      if (fresh().startsWith(text)) { sess.ai = { text, v: j.v, final }; keep(); const f = j.urgent.filter(x => !sess.warned[x]); drawCheck(); if (f.length) { sess.red = f; f.forEach(x => sess.warned[x] = 1); alarm(f.includes('crisis')); } }
      aiNote(final ? 'Checked by Claude.' : '');
    } else if (final && recs[d] && recs[d][k] && recs[d][k].text === whole) { // she has moved on: finish that entry quietly, but never touch what she fixed by hand
      const e = recs[d][k], hand = e.fx || []; for (const x in j.v) if (!hand.includes(x)) e[x] = Array.isArray(j.v[x]) && Array.isArray(s.base[x]) ? [...new Set([...s.base[x], ...j.v[x]])] : j.v[x]; saveDay(d); if (view !== 'check') show(view);
    }
  }
  if (more && s === sess) read(more === 2);
}
function learn(j) { // new names become buttons, so they are tracked from now on
  let n = 0; for (const x of j.otherSym) { const t = x[0].toUpperCase() + x.slice(1), hit = MJ.SYM.find(y => y[1].toLowerCase() === t.toLowerCase()), o = (set.own.sym || []).find(y => y.toLowerCase() === t.toLowerCase()); if (t.length > 40) continue; if (!hit && !o) { set.own = { ...set.own, sym: [...(set.own.sym || []), t] }; n++; } j.v.sym = [...new Set([...(j.v.sym || []), hit ? hit[0] : o || t])]; }
  for (const x of j.otherMeds) { const t = x[0].toUpperCase() + x.slice(1), o = set.meds.find(m => m.name.toLowerCase() === t.toLowerCase()); if (o && o.cls === 'p') continue; if (!o) { set.meds.push({ name: t, cls: 's' }); sess.medask = t; n++; } j.v.meds = [...new Set([...(j.v.meds || []), o ? o.name : t])]; }
  if (n) saveSet();
}
const showV = (q, v) => { const x = v[q.id]; if (x === 'other') return v.note && v.note[q.id] || 'Something else'; if (q.t === 'multi') { const o = optsOf(q); return x.length ? x.map(k => (o.find(y => y[0] === k) || [k, k])[1]).join(', ') : 'None'; } if (q.t === 'num') return x + (q.u && !(x === 1 && q.u === ' drinks') ? q.u : q.u ? ' drink' : ''); return (q.o.find(y => y[0] === x) || [x, x])[1]; };
const nice = (d, o) => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x).toLocaleDateString('en-US', o || { weekday: 'long', month: 'short', day: 'numeric' }); };
const pill = (z, v) => `<button class="pill" data-q="${z.id}"><b>${esc(z.s)}</b>${esc(showV(z, v))}</button>`;
const CLS = [['t', 'Triptan, opioid or combination'], ['s', 'Simple painkiller'], ['o', 'Other rescue medicine'], ['p', 'Daily preventive'], ['s', 'Not sure']];
function grow() { const s = $('say'); s.style.height = 'auto'; s.style.height = Math.min(260, s.scrollHeight + 2) + 'px'; }
/* medicines, ticked off by hand */
let medAdd = 0, medSig = '';
const HOW = [['1', 'Every day, once'], ['2', 'Every day, twice'], ['3', 'Every day, 3 times'], ['0', 'Not daily, like a monthly shot'], ['r', 'Only when a migraine hits']], nm = m => m.name + (m.dose ? ' ' + m.dose : '');
const nowT = () => new Date().toTimeString().slice(0, 5);
function medForm() { return `<div class="mf"><input id="mfn" list="mfl" maxlength="60" placeholder="Name, like topiramate" aria-label="Medicine name" autocomplete="off"><datalist id="mfl">${MJ.MEDS.map(m => `<option>${esc(m[0])}</option>`).join('')}</datalist><input id="mfd" maxlength="30" placeholder="Dose, like 50 mg" aria-label="Dose" autocomplete="off"><select id="mfh" aria-label="How often">${HOW.map(h => `<option value="${h[0]}">${h[1]}</option>`).join('')}</select><select id="mfc" aria-label="What kind" hidden>${CLS.filter(c => c[0] !== 'p').map((c, i) => `<option value="${c[0]}" ${c[1] === 'Not sure' ? 'selected' : ''}>${c[1]}</option>`).join('')}</select><div class="row"><button class="b go" data-ma="save">Add it</button><button class="b" data-ma="no">Cancel</button></div></div>`; }
function drawMed(force) {
  if (iOn) return; // the setup screens own the medicine form while they are open
  const el = $('medc'), M = set.meds.filter(m => m.name), g = recs[date] && recs[date].med || {}, day = recs[date] ? MJ.merge(recs[date]) : {}, said = g.prev == null && MJ.daily(M).length ? { 1: 'You said you took it', 0: 'You said you missed it' }[vals().prev != null ? vals().prev : day.prev] : null, sig = JSON.stringify([date, M, g, said, medAdd, set.nomed, date === MJ.logDate(Date.now())]); if (sig === medSig && !force) return; medSig = sig;
  if (!M.length) { el.innerHTML = medAdd ? '<h2>Add a medicine</h2>' + medForm() : set.nomed ? '' : `<h2>Your medicines</h2><p class="sm" style="margin:6px 0 10px">Add them once. After that, just tick them off each day.</p><div class="row"><button class="b go" data-ma="add">Add a medicine</button><button class="b" data-ma="none">I don't take any</button></div>`; return; }
  const row = (m, i, l, k, n) => l ? `<div class="md on"><button class="tk" data-un="${k}" aria-pressed="true"><span class="bx">✓</span><span>${esc(nm({ name: l[0], dose: l[2] }))}${n > 1 ? `<small>Dose ${i + 1} of ${n}</small>` : ''}</span></button><input type="time" data-tm="${k}" value="${l[1] || ''}" aria-label="Time taken"><button class="x" data-un="${k}" aria-label="Remove ${esc(l[0])}">✕</button></div>` : '';
  const L = (g.log || []).map((l, k) => [l, k]), P = M.filter(m => m.cls === 'p' && m.per !== 0), O = M.filter(m => !(m.cls === 'p' && m.per !== 0)), pn = new Set(P.map(m => m.name)); let h = '';
  for (const m of P) { const per = m.per || 1, mine = L.filter(x => x[0][0] === m.name), sk = (g.skip || []).includes(m.name); mine.forEach(([l, k], i) => h += row(m, i, l, k, per));
    if (mine.length < per) h += `<div class="md"><button class="tk" data-tk="${esc(m.name)}" aria-pressed="false"><span class="bx"></span><span>${esc(nm(m))}${per > 1 ? `<small>Dose ${mine.length + 1} of ${per}</small>` : ''}${sk ? '<small>Skipped</small>' : said ? `<small>${said}</small>` : ''}</span></button><button class="sk" data-sk="${esc(m.name)}">${sk ? 'Undo' : 'Skipped'}</button></div>`; }
  L.filter(x => !pn.has(x[0][0])).forEach(([l, k]) => h += row(null, 0, l, k, 1));
  el.innerHTML = `<h2>${date === MJ.logDate(Date.now()) ? "Today's medicine" : 'Medicine that day'}</h2>${h}${O.length ? `<p class="sm" style="margin:14px 0 8px">Took one of these? Tap it each time.</p><div class="row">${O.map(m => `<button class="b" data-tk="${esc(m.name)}">+ ${esc(nm(m))}</button>`).join('')}</div>` : ''}${medAdd ? medForm() : '<button class="lk" data-ma="add" style="margin-top:8px;min-height:44px">Add a medicine</button>'}`;
}
function medSet(f) { const g = recs[date] && recs[date].med || {}, n = { log: (g.log || []).map(l => [...l]), skip: [...(g.skip || [])] }; f(n); const o = MJ.settle(n, set.meds), rc = recs[date] = recs[date] || { d: date }; if (o) rc.med = o; else delete rc.med; if (!rc.m && !rc.a && !rc.n && !rc.med) { const k = date; delete recs[k]; local(); push(k, { d: k, u: Date.now() }); } else saveDay(date); drawCheck(); }
function addMed() { // reads whichever medicine form is open
  const raw = $('mfn').value.trim(), h = $('mfh').value, kn = MJ.knownMed(raw); if (!raw) return false; const p = h !== 'r', name = kn && (kn.cls === 'p') === p ? kn.name : raw, dose = $('mfd').value.trim(), old = set.meds.find(m => m.name.toLowerCase() === name.toLowerCase()), v = { name, dose, cls: p ? 'p' : kn && kn.cls !== 'p' ? kn.cls : $('mfc').value, since: MJ.logDate(Date.now()) }; if (p) v.per = +h; if (old) Object.assign(old, v, { since: old.since }); else set.meds.push(v); saveSet(); return true;
}
$('medc').onclick = e => { const b = e.target.closest('button'), x = b && b.dataset; if (!x) return;
  if (x.tk) { const m = set.meds.find(z => z.name === x.tk); medSet(n => { n.log.push([m.name, nowT(), m.dose || '']); n.skip = n.skip.filter(z => z !== m.name); }); }
  else if (x.un != null) medSet(n => n.log.splice(+x.un, 1));
  else if (x.sk) medSet(n => { n.skip = n.skip.includes(x.sk) ? n.skip.filter(z => z !== x.sk) : [...n.skip, x.sk]; });
  else if (x.ma === 'add') { medAdd = 1; drawMed(1); $('mfn').focus(); } else if (x.ma === 'no') { medAdd = 0; drawMed(1); } else if (x.ma === 'none') { set.nomed = 1; saveSet(); drawMed(1); }
  else if (x.ma === 'save') { if (!addMed()) return $('mfn').focus(); medAdd = 0; drawCheck(); drawMed(1); } };
$('medc').addEventListener('change', e => { const k = e.target.dataset.tm; if (k != null) { if (e.target.value) medSet(n => { n.log[+k][1] = e.target.value; }); return; } if (e.target.id === 'mfh' || e.target.id === 'mfn') $('mfc').hidden = $('mfh').value !== 'r' || !!MJ.knownMed($('mfn').value); });
function drawCheck() {
  const today = MJ.logDate(Date.now()), D0 = dayD(), v = full(vals(), D0), L = qs(v), q = current(), n = set.name ? ', ' + set.name : '', yd = MJ.addDay(today, -1);
  $('sky').className = kind === 'n' ? 'n' : ''; $('dlab').textContent = date === today ? 'Today, ' + nice(date, { month: 'short', day: 'numeric' }) : nice(date); $('dnext').disabled = date >= today; $('dnext').style.opacity = date >= today ? .3 : 1;
  $('hi').textContent = date < today ? { m: nice(date, { weekday: 'long' }) + ' morning', n: 'How was ' + nice(date, { weekday: 'long' }) + '?', a: nice(date, { weekday: 'long' }) + "'s attack" }[kind] : { m: 'Good morning' + n, n: 'How was today' + n + '?', a: 'What is happening' + n + '?' }[kind];
  for (const k of 'mna') { $('k-' + k).className = k === kind ? 'on' : ''; $('k-' + k).setAttribute('aria-pressed', k === kind); }
  $('lead').textContent = date < today ? 'Tell me what you remember, in any order.' : { m: 'Tell me about last night and this morning, in any order.', n: 'Tell me about your day, in any order.', a: 'Just talk. Tell me what you feel.' }[kind]; 
  $('say').placeholder = mic ? 'Or type here' : { m: '"Slept six hours, stiff neck, no headache."', n: '"Dizzy, no headache. Took Advil. Skipped lunch."', a: '"Pain is a seven, light hurts, took Advil."' }[kind]; grow(); $('sec').className = 'w' + (mic ? '' : ' typed');
  $('gap').hidden = !(date === today && recs[yd] === undefined ? Object.keys(recs).some(d => d < yd) : date === today && recs[yd] && !recs[yd].n) || sess.gapok || kind === 'a' || live || sess.touched; $('gapt').textContent = recs[yd] ? "Last night's check-in is missing." : 'Yesterday is missing.';
  setLive(live); $('miss').hidden = !sess.miss || live;
  $('priv').textContent = framed ? 'Private to this Claude account.' : 'Your journal is kept only on this phone.';
  const card = sess.medask || q; $('ask').hidden = !card;
  if (sess.medask) { $('ask').innerHTML = `<h2>What kind of medicine is ${esc(sess.medask)}?</h2><p class="sm" style="margin-bottom:12px">It decides how many days a month are safe. The box or a pharmacist can tell you.</p><div class="row">${CLS.map((c, i) => `<button class="b" data-cls="${i}">${c[1]}</button>`).join('')}</div>`; }
  else if (q) {
    const o = optsOf(q), x = v[q.id], on = y => q.t === 'multi' ? !!(x && x.includes(y[0])) : x === y[0], lim = sess.more === q.id ? 99 : q.id === 'meds' ? Math.max(6, set.meds.length) : q.id === 'sym' ? 8 + (set.own.sym || []).length : 99, sh = o.map((y, i) => [y, i]).filter(([y, i]) => i < lim || on(y)), left = L.filter(z => !known(z, v) && !sess.skip[z.id]).length, was = $('oth'), draft = was && was.dataset.q === q.id ? [was.value, document.activeElement === was] : [x === 'other' && v.note ? v.note[q.id] || '' : '', false], yn = q.o && q.o.length === 2;
    $('ask').innerHTML = `<h2>${esc(ques(q))}</h2><div class="row ${q.t === 'num' ? 'num' : q.o && q.o[0][2] ? 'scale' : ''}">${q.t === 'multi' ? `<button class="b ${x && !x.length ? 'on' : ''}" data-none="1">${sess.sure ? 'Tap again to clear all' : 'None'}</button>` : ''}${sh.map(([y, i]) => `<button class="b ${on(y) ? 'on' : ''}" data-i="${i}" aria-pressed="${on(y)}">${esc(y[1])}${y[2] ? `<small>${esc(y[2])}</small>` : ''}</button>`).join('')}${sh.length < o.length ? '<button class="b" data-more="1">More</button>' : ''}</div>${q.g ? `<ul class="guide">${q.g.map(z => `<li>${esc(z)}</li>`).join('')}</ul>` : ''}${yn ? '' : `<div class="row oth"><input id="oth" data-q="${q.id}" autocomplete="off" maxlength="600" ${q.t === 'num' ? 'inputmode="decimal"' : ''} aria-label="Something else" placeholder="${q.t === 'num' ? 'Another number' : 'Something else'}"><button class="b" data-oth="1">Add</button></div>`}<p id="err" role="alert"></p><div class="row">${q.t === 'multi' ? '<button class="b go" data-done="1">Done</button>' : ''}<button class="lk" data-skip="1">${sess.cur ? 'Close' : 'Skip'}</button>${q.id === 'period' ? '<button class="lk" data-noper="1">Never ask this</button>' : ''}${sess.cur ? known(q, vals()) ? '<button class="lk" data-clear="1">Clear answer</button>' : '' : sess.step ? `<button class="lk" data-fin="1" style="margin-left:auto">That's all (${left} left)</button>` : ''}</div>`;
    if ($('oth')) { $('oth').value = draft[0]; if (draft[1]) $('oth').focus(); }
  }
  drawList();
}
const HINT = { evw: 'chest pain, weakness, numbness', ev: 'minutes, or still there', evs: 'all at once, or slowly', dur: 'hours, or still going', feel: 'one side, throbbing, worse moving', pf: 'pain-free, or did it come back', sleep: 'hours last night', sq: 'badly, OK or well', kind: 'any, and what kind', pain: '0 to 10', start: 'when', sym: 'what you felt', meds: 'what you took', relief: 'did it help', dis: 'did it stop you', stress: 'low, medium or high', skip: 'did you eat', caf: 'how many cups or sodas', alc: 'how many drinks', prev: 'did you take it', water: 'glasses or ounces', move: 'any, even a walk', period: 'yes or no', expo: 'light, smells, weather', food: 'chocolate, cheese, takeout' };
let ticked = {};
function drawList(extra) { // the checklist: ticks itself while she talks
  const v = full(vals(extra), dayD()), L = MJ.Q.filter(z => z.k.includes(kind) && (qs(v).includes(z) || known(z, v) && ['pain', 'start', 'dur', 'feel'].includes(z.id) && v.kind !== 'none')), left = L.filter(z => !known(z, v)), open = left.filter(z => !sess.skip[z.id]), today = MJ.logDate(Date.now());
  const at = MJ.spots($('say').value + (extra ? '. ' + extra : '')).filter(x => x !== 'jaw' && x !== 'neck');
  $('list').innerHTML = L.map(z => { const k = known(z, v), nw = k && !ticked[z.id]; return `<button class="it ${k ? 'yes' : ''} ${nw && live ? 'new' : ''}" data-q="${z.id}"><i aria-hidden="true">${k ? '✓' : ''}</i><span><b>${esc(z.s)}</b>${k ? esc(showV(z, v) + (z.id === 'sym' && at.length ? ' (' + at.join(', ') + ')' : '')) : HINT[z.id]}</span></button>`; }).join('');
  ticked = Object.fromEntries(L.filter(z => known(z, v)).map(z => [z.id, 1]));
  let h = ''; if (!live && !sess.cur && !sess.medask && !sess.step) {
    if (!sess.touched && open.length === L.length) h = '<button class="lk" data-step="1">Rather tap than talk? Ask me one at a time</button>';
    else if (open.length) h = `<h2>${open.length === 1 ? '1 thing' : open.length + ' things'} you didn't mention</h2><div class="row" style="margin-top:12px"><button class="b go" data-fin="1">That's all</button><button class="b" data-step="1">Ask me</button><span class="sm">or tap the circle and keep talking</span></div>`;
    else { const D = MJ.range(recs, today, 30); h = `<h2>${date < today ? 'Thanks for catching up.' : kind === 'n' ? 'All saved. Sleep well.' : kind === 'm' ? 'All saved. Have a gentle day.' : 'All saved. Go and rest.'}</h2><p class="sm">${D.filter(z => z.any).length} of the last 30 days logged, ${D.filter(z => z.att).length} with a migraine.</p>`; }
  }
  $('foot').innerHTML = h;
  { const lg = Object.keys(recs).length, now = !live && sess.touched && date === today, set1 = now && !!set.rem && kind !== 'a', first = Object.keys(recs).sort()[0] || today, ago = n => MJ.addDay(today, -n);
    const ch = now && !sess.nochg && MJ.medChange($('say').value, set.meds), W = set1 && lg >= 7 && (!set.wk || set.wk <= ago(7)) ? weekOf() : null; sess.ch = ch && !(set.log || []).some(e => e.name === ch.name && e.what === ch.what && e.d >= ago(14)) ? ch : null;
    const c = sess.ch ? 'chg' : W && W.now.days >= 4 ? 'wk' : set1 && lg >= 7 && (set.bk || first) <= ago(30) && (!set.bkn || set.bkn <= ago(7)) ? 'bk' : set1 && !set.bgd && lg >= 2 ? 'bg' : set1 && !set.midno && lg >= 14 && (!lastMid() || lastMid().d <= ago(90)) ? 'mid' : '';
    const card = (h, p, y, yl, n, nl) => `<h2>${h}</h2>${p}<div class="row" style="margin-top:12px"><button class="b go" data-o="${y}">${yl}</button>${n ? `<button class="b" data-o="${n}">${nl}</button>` : ''}</div>`, sm = x => `<p class="sm" style="margin-top:6px">${x}</p>`;
    $('once').hidden = !c; if (c) $('once').innerHTML = c === 'chg' ? card(`${WHAT[ch.what]} ${esc(ch.name)}?`, sm('Save the date, so you and your doctor can compare migraines before and after.'), 'chg', 'Save it', 'chgno', 'No') : c === 'wk' ? card('Your week', weekHtml(W), 'wk', 'Got it') : c === 'bk' ? card('Time for a backup', sm('Your journal is only on this phone. Send yourself a copy, by email or to Google Drive, so a lost phone doesn\'t lose it.'), 'bk', 'Save a backup', 'bkno', 'Later')
      : c === 'bg' ? card('A few quick questions, just once', sm('Yes or no answers that help your doctor. The daily check-in won\'t ask them.'), 'bg', 'Answer them', 'bgno', 'Skip') : card('Your 3-month score is due', sm('Five numbers that show how much migraine has cost you. Doctors use this kind of score to see if treatment is working.'), 'mid', 'Do it now', 'midno', 'Don\'t ask again'); }
  if (!set.rem) { $('rem').hidden = live || !sess.touched || date !== today; if (document.activeElement?.type !== 'time') { $('r-am').value = set.am; $('r-pm').value = set.pm; } }
  { const lv = full(vals(), dayD()), w = (lv.evw || []).filter(k => ['chest', 'breath', 'sweat'].includes(k)); $('limbn').hidden = !lv.limb || live; if (w.length && !sess.warned.evw) { sess.warned.evw = 1; sess.red = ['chest']; alarm(false); } }
  drawMed();
}
$('list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (live) { mic.stop(); setLive(false); } sess.cur = b.dataset.q; sess.sure = 0; drawCheck(); $('ask').scrollIntoView({ block: 'center' }); };
$('foot').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.step) { sess.step = 1; sess.skip = {}; } else finish(); drawCheck(); if (b.dataset.step) $('ask').scrollIntoView({ block: 'center' }); };
function finish() { const v = full(vals(), dayD()); for (const z of qs(v)) if (!known(z, v) && !(z.id === 'kind' && unsure(v))) sess.skip[z.id] = 1; sess.step = 0; keep(); }
const err = m => { $('err').textContent = m; $('oth').focus(); };
function other(q) { // an answer none of the buttons cover
  const x = $('oth').value.trim().replace(/\s+/g, ' '); if (!x) return $('oth').focus();
  if (q.t === 'num') { const n = MJ.answer(x, q), mx = { pain: 10, sleep: 20 }[q.id] || 30; if (!(n >= 0 && n <= mx) || !/\d|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve/i.test(x)) return err(`Please use a number from 0 to ${mx}.`); $('oth').value = ''; sess.man[q.id] = n; sess.cur = null; }
  else if (q.t === 'multi') {
    if (!/[a-z\u00c0-\uffff]/i.test(x)) return err('Please use words.');
    $('oth').value = '';
    if (x.length > 40) { const s = $('say').value.trim(); $('say').value = s + (s ? '. ' : '') + x; keep(); drawCheck(); flag(x); $('err') && ($('err').textContent = 'Added to your notes at the top.'); return; } // a story, not a button
    const hit = optsOf(q).find(y => y[1].toLowerCase() === x.toLowerCase()), k = hit ? hit[0] : x[0].toUpperCase() + x.slice(1), v = full(vals(), dayD())[q.id] || [];
    if (!hit) { if (q.id === 'meds') { set.meds.push({ name: k, cls: 's' }); sess.medask = k; } else set.own = { ...set.own, [q.id]: [...(set.own[q.id] || []), k] }; saveSet(); }
    sess.man[q.id] = [...new Set([...v, k])]; sess.cur = q.id;
  } else { $('oth').value = ''; sess.man[q.id] = 'other'; sess.man.note = { ...vals().note, [q.id]: x }; sess.cur = null; }
  keep(); drawCheck(); flag(x);
}
$('ask').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'oth') { e.preventDefault(); const q = current(); if (q) other(q); } });
$('ask').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset, v = full(vals(), dayD());
  if (D.cls) { const m = set.meds.find(z => z.name === sess.medask); if (m) m.cls = CLS[+D.cls][0]; sess.medask = null; saveSet(); return drawCheck(); }
  const q = current(); if (!q) return; const sure = sess.sure; sess.sure = 0;
  if (D.noper) { set.period = 0; saveSet(); return drawCheck(); }
  if (D.oth) return other(q);
  if (D.more) { sess.more = q.id; return drawCheck(); }
  if (D.fin) { finish(); return drawCheck(); }
  if (D.skip) { if (sess.cur) { sess.cur = null; if (!known(q, v)) sess.skip[q.id] = 1; } else sess.skip[q.id] = 1; keep(); return drawCheck(); }
  if (D.clear) { sess.man[q.id] = null; sess.cur = q.id; keep(); return drawCheck(); } // stays open, ready for the right answer
  if (D.done) { if ($('oth').value.trim()) { other(q); if (sess.medask || $('err') && $('err').textContent) return; } if (full(vals(), dayD())[q.id] == null) sess.man[q.id] = []; sess.cur = null; keep(); return drawCheck(); }
  if (D.none) { if ((v[q.id] && v[q.id].length || $('oth').value.trim()) && !sure) { sess.sure = 1; return drawCheck(); } $('oth').value = ''; sess.man[q.id] = []; sess.cur = null; keep(); return drawCheck(); }
  const x = optsOf(q)[+D.i][0]; delete sess.skip[q.id];
  if (q.t === 'multi') { const c = v[q.id] || []; sess.man[q.id] = c.includes(x) ? c.filter(y => y !== x) : [...c, x]; sess.cur = q.id; if (['weak', 'speech'].includes(x) && !c.includes(x) && !(sess.okd || []).includes(x)) { sess.red = [x]; alarm(false); } }
  else if (x === 'later' || x === 'night') { if (v.prev != null) sess.man.prev = null; sess.skip.prev = 1; if (x === 'night') { set.pn = 1; saveSet(); } sess.cur = null; } // tonight asks instead
  else { sess.man[q.id] = x; sess.cur = null; }
  keep(); drawCheck();
};
$('say').oninput = () => { sess.touched = true; sess.miss = 0; clearTimeout(tt); tt = setTimeout(() => read(true), 1800); { const n = MJ.redFlag($('say').value, set.meds).join(); if (n !== sess.seen) { sess.seen = n; flag($('say').value); } } drawCheck(); later(); };
$('disc').onclick = () => { if (live) { mic.stop(); setLive(false); drawCheck(); } else { if (self.speechSynthesis) speechSynthesis.cancel(); spoken = ''; listen(); } };
$('redok').onclick = () => { sess.okd = [...(sess.okd || []), ...(sess.red || []).filter(x => AURA.includes(x))]; $('red').hidden = true; };
const go = (d, k) => { flush(); clearTimeout(tt); if (sess.touched) read(true); if (live) { mic.stop(); setLive(false); } date = d; open(k); };
$('gapy').onclick = () => go(MJ.addDay(MJ.logDate(Date.now()), -1), 'n'); $('gapn').onclick = () => { sess.gapok = 1; drawCheck(); };
$('dprev').onclick = () => go(MJ.addDay(date, -1), kind === 'a' ? 'n' : kind); $('dnext').onclick = () => { if (date < MJ.logDate(Date.now())) go(MJ.addDay(date, 1), kind); };
for (const k of 'mna') $('k-' + k).onclick = () => go(date, k);

/* ---------- trends ---------- */
const CHANCE = 'Some diaries show a pattern by pure chance. Trust it more if it is still here next month, and check with your doctor before changing anything big.';
const src = () => demo ? MJ.demo(MJ.logDate(Date.now()), 120) : recs, D120 = () => MJ.range(src(), MJ.logDate(Date.now()), 120), pct = r => Math.round(r * 100) + '%';
const facs = L => L.map(x => `<div class="f"><div class="t"><h3>${esc(x.name)}</h3><span>${x.level === 2 ? 'Strong pattern' : 'Possible pattern'}</span></div><div class="bar"><u><i style="width:${x.r1 * 100}%"></i></u>${x.a} of ${x.n1} with</div><div class="bar z"><u><i style="width:${x.r0 * 100}%"></i></u>${x.c} of ${x.n0} without</div></div>`).join('');
const whereL = W => W.list.map(x => `${x.name[0].toUpperCase() + x.name.slice(1)}: ${x.a} of ${W.n[0]} migraine days, ${x.b} of ${W.n[1]} clear days`), li0 = W => `<ul>${whereL(W).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const standL = N => N.map(x => `“${x.name}”: around ${x.a} of ${x.n1} migraine starts, ${x.c} of ${x.n0} other times`);
let C = [];
function drawTrend() {
  const D = D120(), lg = D.filter(x => x.any).length, T = MJ.trend(D), R = MJ.rescue(D, set.meds), el = $('trend');
  if (!lg) { el.innerHTML = `<h1>Your graph starts with the first check-in</h1><p style="margin:14px 0">Each day adds a bar. Sleep, stress, meals and medicine line up underneath, so you can see what came before a bad day.</p><div class="row"><button class="b go" data-go="1">Check in</button><button class="b" data-demo="1">See an example</button></div>`; return; }
  const wk = weekOf(src()), W = MJ.where(src(), D), N = MJ.stands(src(), D);
  const real = T.ok && T.p < .1 && Math.abs(T.diff) > 1, h = real ? `Migraine days are going ${T.diff > 0 ? 'up' : 'down'}` : `${T.now.a} migraine day${T.now.a === 1 ? '' : 's'} in the last 30`, busy = MJ.busy(D);
  const all = MJ.triggers(D, set.own), sure = x => x.level && x.up && !(x.wk && x.wk >= x.a / 2), hit = all.filter(sure), hint = all.filter(x => (x.level || x.hint) && x.up && !sure(x)).slice(0, 3), safe = all.filter(x => x.level && !x.up && !x.thin && /^(Exercise|Long sleep|Less caffeine)/.test(x.name)), warn = MJ.warnings(D, set.own).filter(x => x.level && x.up), att = D.filter(x => x.att), sy = {}; att.forEach(x => (x.sym || []).forEach(s => sy[s] = (sy[s] || 0) + 1)); const S = Object.entries(sy).sort((a, b) => b[1] - a[1]).slice(0, 7);
  el.innerHTML = `${demo ? '<div class="demo">Example data, made up to show how it looks. <button data-demo="0" style="text-decoration:underline;font-weight:600">Back to the real journal</button></div>' : ''}
  <h1>${h}</h1><p style="margin:10px 0 14px">${T.now.a} of ${T.now.n} days with an answer about migraine, in the last 30${T.ok ? `, against ${T.was.a} of ${T.was.n} in the 30 before` : ''}.${T.ok && !real && T.diff ? ' A change that size can be ordinary ups and downs.' : ''}</p>
  ${wk.now.days >= 4 ? `<h2>Last 7 days</h2>${weekHtml(wk)}` : ''}
  <div class="row">${[30, 60, 90].map(n => `<button class="b ${n === days ? 'on' : ''}" data-days="${n}">${n} days</button>`).join('')}</div>
  <div class="chart"><svg id="chart" role="img" aria-label="Pain, running migraine count, sleep and possible triggers by day"></svg></div>
  <div class="key"><span><i style="background:${COL.mig}"></i>Migraine</span><span><i style="background:${COL.body}"></i>Body migraine</span><span><i style="background:${COL.head}"></i>Headache only</span><span><i style="border:1px dashed var(--dim)"></i>No pain score given</span></div>
  <p id="tip" style="margin-top:10px">Tap a day to see what happened.</p>
  <h2 style="margin-top:34px">What tends to come before</h2><p class="sm" style="margin-top:6px">How often a migraine started after each thing, and how often it started anyway. Only the first day of each migraine counts, so the numbers are smaller than on the graph.</p>
  ${hit.length ? facs(hit) + `<p class="sm" style="margin-top:12px">${CHANCE}</p>` : `<p style="margin-top:12px">${lg < 30 || att.length < 4 ? `Not enough yet. ${lg} day${lg === 1 ? '' : 's'} logged and ${att.length} with a migraine. Patterns usually need about 30 days, and 90 is better.` : busy ? 'Migraines are too frequent to compare. There are too few clear days to show what comes before them, so this cannot rule anything out. Show your doctor the counts below and on the Doctor page.' : 'Nothing stands out for certain yet. A weaker pattern could still be hiding, so this does not rule anything out.'}</p>`}
  ${hit.some(x => x.wk) || hint.some(x => x.wk) ? '<p class="sm" style="margin-top:12px">Some of these migraines were already there when you woke up, so the pain may have cut your sleep short instead of the other way around.</p>' : ''}${hint.length && !busy ? `<h2 style="margin-top:34px">Worth watching</h2><p class="sm" style="margin:6px 0 10px">Too early to tell. A few more weeks will show if these hold up.</p>${facs(hint)}` : ''}
  ${safe.length ? `<h2 style="margin-top:34px">Fewer migraines after</h2>${facs(safe)}<p class="sm" style="margin-top:12px">${CHANCE}</p>` : ''}
  <details class="more"><summary>More detail</summary>
  <h2 style="margin-top:24px">Early warning signs</h2><p class="sm" style="margin-top:6px">Body signs up to a day before. These are often the migraine starting, not its cause, so ask your doctor if this is the time to take medicine.</p>${warn.length ? facs(warn) : '<p style="margin-top:12px">None found yet.</p>'}
  ${!demo && (set.log || []).length ? `<h2 style="margin-top:34px">Before and after a medicine change</h2><ul>${effLines().map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="sm" style="margin-top:10px">${EFFNOTE}</p>` : ''}
  <h2 style="margin-top:34px">Rescue medicine, last 30 days</h2><div class="row" style="margin:14px 0 10px;align-items:baseline"><span class="big" style="color:${R.near ? 'var(--rose)' : 'inherit'}">${R.any}</span><span>of ${R.lim} days before overuse becomes a worry</span></div>${R.free ? `<p style="margin-bottom:10px">Plus ${R.free} day${R.free === 1 ? '' : 's'} with only medicines that have no set day limit here, such as Nurtec or Ubrelvy. Your doctor may still want to know.</p>` : ''}<div class="bar" style="grid-template-columns:1fr"><u style="height:18px"><i style="width:${Math.min(100, R.any / R.lim * 100)}%"></i></u></div>
  <p class="sm" style="margin-top:10px">${R.over ? '<b style="color:var(--ink)">At or over the line. Call your doctor about this.</b> Medicine overuse can itself make migraines more frequent. Ask before stopping, because some must be stopped slowly.' : R.near ? 'Getting close. Worth a call to your doctor.' : 'The limit is 10 days a month for triptans, opioids and combination pills, and 15 for simple painkillers, when it goes on over 3 months.'}</p>
  ${S.length ? `<h2 style="margin-top:34px">What it does to your body</h2><p class="sm" style="margin:6px 0 10px">Share of migraine days with each symptom.</p>${S.map(([k, n]) => `<div class="bar" style="grid-template-columns:minmax(0,150px) minmax(0,1fr) 42px"><span>${esc(MJ.symL(k))}</span><u><i style="width:${n / att.length * 100}%;background:var(--peach)"></i></u>${pct(n / att.length)}</div>`).join('')}` : ''}
  ${N.length ? `<h2 style="margin-top:34px">Words that stand out</h2><p class="sm" style="margin:6px 0 10px">Things you said on the day a migraine started or the day before, and rarely at other times. A clue, not proof.</p><ul>${standL(N).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  ${W.list.length ? `<h2 style="margin-top:34px">Where you feel it</h2><p class="sm" style="margin:6px 0 10px">Places you named, on ${W.n[0]} migraine day${W.n[0] === 1 ? '' : 's'} and ${W.n[1]} clear day${W.n[1] === 1 ? '' : 's'}.</p>${li0(W)}` : ''}
  </details>${demo ? '' : '<button class="b" data-demo="1" style="margin-top:30px">See an example</button>'}`;
  C = D; ro.disconnect(); ro.observe($('chart')); draw();
}
function draw() {
  const s = $('chart'); if (!s) return; const W = s.clientWidth; if (!W) return; const D = C.slice(-days), n = D.length, off = C.length - n, L = 26, bw = (W - L) / n, X = i => L + i * bw, strips = [['High stress (look at the day before)', x => x.stress === 3], ['Skipped meal (look at the day before)', x => x.skip === 1], ['Rescue medicine', x => x.meds && x.meds.length], ...(D.some(x => x.period === 1) ? [['Period', x => x.period === 1]] : [])];
  let o = '', y = 0; const tx = (x, Y, t, a) => `<text x="${x}" y="${Y}" fill="var(--dim)" font-size="13" ${a ? `text-anchor="${a}"` : ''}>${t}</text>`, H = 356 + strips.length * 36;
  D.forEach((x, i) => { if (x.att) o += `<rect x="${X(i)}" y="22" width="${bw}" height="${H - 46}" fill="${COL[x.kind]}" opacity=".13"/>`; });
  o += tx(0, 14, 'Pain, 0 to 10'); y = 132; for (const g of [5, 10]) o += `<line x1="${L}" x2="${W}" y1="${y - g * 10.5}" y2="${y - g * 10.5}" stroke="var(--line)" stroke-dasharray="2 4"/>` + tx(L - 5, y - g * 10.5 + 4, g, 'end');
  D.forEach((x, i) => { if (x.kind && x.kind !== 'none') { const no = x.pain == null, p = no ? 3 : Math.max(x.pain, .8); o += `<rect ${no ? `fill-opacity="0" stroke="${COL[x.kind]}" stroke-dasharray="2 2"` : ''} x="${X(i) + bw * .12}" y="${y - p * 10.5}" width="${bw * .76}" height="${p * 10.5}" rx="${Math.min(3, bw / 4)}" fill="${COL[x.kind]}"/>`; } }); o += `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--dim)"/>`;
  o += tx(0, 160, 'Migraine days, counted over 2 weeks'); y = 232; const run = D.map((x, i) => { const w = C.slice(Math.max(0, off + i - 13), off + i + 1); return w.filter(z => z.att != null).length >= 10 ? w.filter(z => z.att).length : null; }), mx = Math.max(4, ...run.filter(z => z != null)), ry = v => y - v / mx * 58; let pth = '', pen = 0;
  run.forEach((v, i) => { if (v == null) { pen = 0; return; } pth += (pen ? 'L' : 'M') + (X(i) + bw / 2).toFixed(1) + ' ' + ry(v).toFixed(1); pen = 1; }); o += `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--dim)"/>` + tx(L - 5, ry(mx) + 5, mx, 'end') + tx(L - 5, y + 4, 0, 'end') + (pth ? '' : tx(L + 8, y - 24, 'Starts once 10 of 14 days are logged')) + `<path d="${pth}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/>`;
  o += tx(0, 260, 'Hours of sleep (darker bars: under 6½)'); y = 318; o += tx(L - 5, y - 8 * 5 + 4, 8, 'end') + `<line x1="${L}" x2="${W}" y1="${y - 40}" y2="${y - 40}" stroke="var(--line)" stroke-dasharray="2 4"/>`;
  D.forEach((x, i) => { if (x.sleep != null) o += `<rect x="${X(i) + bw * .12}" y="${y - Math.min(x.sleep, 10) * 5}" width="${bw * .76}" height="${Math.min(x.sleep, 10) * 5}" fill="${x.sleep < 6.5 ? 'var(--plum)' : '#d9bcc4'}"/>`; });
  strips.forEach(([l, f], k) => { const Y = 340 + k * 36; o += tx(0, Y, l); D.forEach((x, i) => { o += `<rect x="${X(i) + bw * .12}" y="${Y + 6}" width="${bw * .76}" height="12" rx="2" fill="${f(x) ? 'var(--ink)' : x.any ? 'var(--pan)' : 'none'}"/>`; }); });
  const f = { month: 'short', day: 'numeric' }; o += tx(L, H - 6, nice(D[0].d, f)) + tx(W, H - 6, nice(D[n - 1].d, f), 'end') + `<line id="cur" y1="22" y2="${H - 24}" stroke="var(--ink)" visibility="hidden"/>`;
  s.setAttribute('height', H); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.innerHTML = o;
  s.onclick = e => { const bx = s.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - bx.left) * W / bx.width - L) / bw))), c = $('cur'); c.setAttribute('x1', X(i) + bw / 2); c.setAttribute('x2', X(i) + bw / 2); c.setAttribute('visibility', 'visible'); $('tip').textContent = nice(D[i].d) + ': ' + sum(D[i]); };
}
const ro = new ResizeObserver(draw);
function sum(x) { if (!x.any) return 'nothing logged.'; const a = []; if (x.kind) a.push(MJ.KIND[x.kind] === 'None' ? 'no migraine' : MJ.KIND[x.kind].toLowerCase() + (x.pain ? ', pain ' + x.pain : '')); if (x.sleep != null) a.push('slept ' + x.sleep + ' h'); if (x.stress === 3) a.push('high stress'); if (x.skip) a.push('skipped a meal'); if (x.period) a.push('period'); if (x.alc) a.push(x.alc + ' alcoholic drink' + (x.alc === 1 ? '' : 's')); if (x.food && x.food.length) a.push('ate ' + x.food.map(k => (MJ.FOOD.find(f => f[0] === k) || [k, k])[1].toLowerCase()).join(', ')); if (x.meds && x.meds.length) a.push('took ' + x.meds.join(', ')); if (x.sym && x.sym.length) a.push(x.sym.map(k => MJ.symL(k).toLowerCase()).join(', ')); if (x.note) a.push(...Object.values(x.note)); return a.join('; ') + '.'; }
$('trend').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.days) days = +d.days; else if (d.demo) { demo = d.demo === '1'; scrollTo(0, 0); } else if (d.go) return show('check'); drawTrend(); };

/* ---------- diary ---------- */
function drawDiary() {
  const s = $('find').value.toLowerCase().trim(), t = MJ.logDate(Date.now()), ks = Object.keys(recs).sort(), n = ks.length ? Math.min(400, Math.round((new Date(t) - new Date(ks[0])) / 864e5) + 1) : 7; let h = '';
  for (let i = 0; i < Math.max(7, n); i++) { const d = MJ.addDay(t, -i), r = recs[d], x = r ? MJ.merge(r) : { any: false }, w = r ? [r.m, r.a, r.n].filter(Boolean).map(z => z.text).filter(Boolean).join(' / ') : ''; if (s && !(sum(x) + ' ' + w).toLowerCase().includes(s)) continue; h += `<button class="day" data-d="${d}"><span>${nice(d, { month: 'short', day: 'numeric' })}<br><span class="sm">${nice(d, { weekday: 'short' })}</span></span><span>${esc(sum(x).replace(/^./, c => c.toUpperCase()))}${w ? `<br><span class="sm">“${esc(w.length > 320 ? w.slice(0, 320) + '…' : w)}”</span>` : ''}</span><i class="dot" style="background:${COL[x.kind] || 'transparent'}"></i></button>`; }
  $('days').innerHTML = h || '<p style="margin-top:16px">No days match.</p>';
}
$('find').oninput = drawDiary; $('days').onclick = e => { const b = e.target.closest('.day'); if (b) { const r = recs[b.dataset.d]; go(b.dataset.d, r && r.m && !r.n ? 'm' : 'n'); show('check'); scrollTo(0, 0); } };

/* ---------- doctor report ---------- */
let plain = '';
const calWord = c => [c.k === 'h' ? 'headache' + (c.p != null ? ', worst pain ' + c.p : '') : c.k === 'b' ? 'called migraine, no headache' : '', c.m ? 'rescue medicine' : '', c.per ? 'period' : '', c.miss ? 'daily medicine not taken' : '', c.fl ? 'see the box at the top' : ''].filter(Boolean).join(', ');
const DEFS = ['Headache day: a day with any headache, whether or not it was called a migraine.', 'Called migraine, no headache: the patient called it a migraine, or a body migraine, and had no head pain.', 'Attack: bad days in a row count as one.', 'Rescue medicine: anything taken to stop an attack.'];
function calHtml(C) { const lead = new Date(C[0].d + 'T12:00').getDay(), W = []; for (let i = 0; i < lead; i++) W.push('<i></i>'); C.forEach((c, i) => W.push(`<div class="cd c-${c.k || 'x'}" title="${esc(calWord(c))}"><span>${i === 0 || c.d.endsWith('-01') ? md(c.d) : +c.d.slice(8)}</span><b>${c.k === 'h' ? c.p ?? 'H' : c.k === 'b' ? 'M' : c.k === 'c' ? '·' : ''}</b><small>${[c.m ? 'R' : '', c.per ? 'P' : '', c.miss ? 'x' : '', c.fl ? '!' : ''].join(' ').trim()}</small></div>`)); return `<div class="cal">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<em>${x}</em>`).join('')}${W.join('')}</div><p class="sm" style="margin-top:8px">Number: headache, with the worst pain out of 10 (H if not scored). M: called migraine, no headache. Dot: clear. Dashed: no answer that day. R: rescue medicine. P: period. x: daily medicine not taken. !: see the box at the top.</p>`; }
function drawRep() {
  const el = $('rep'), today = MJ.logDate(Date.now()), R = MJ.report(recs, set, today); if (!R) { el.innerHTML = '<h1>Doctor report</h1><p style="margin-top:12px">After the first check-in, this page turns the journal into a summary to take to an appointment.</p>'; return; }
  const hide = set.hide || [], ql = set.q || { on: [], own: '' }, picked = [...R.q.filter(x => ql.on.includes(x[0])).map(x => x[1]), ...ql.own.split('\n').map(x => x.trim()).filter(Boolean)], S = R.S.filter(s => !hide.includes(s.id)), out = R.S.filter(s => hide.includes(s.id)), long = d => nice(d, { month: 'short', day: 'numeric', year: 'numeric' });
  const ul = s => s.list && s.list.length ? `<ul>${s.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '', body = s => s.rows ? table(s) + ul(s) : s.list ? ul(s) : s.cal ? calHtml(s.cal) : '', table = s => `<table>${s.head[0] || s.head.length > 2 ? `<tr>${s.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>` : ''}${s.rows.map(w => `<tr>${w.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  const sec = s => `<div class="rs${s.strong ? ' top' : ''}" id="r-${s.id}"><h2>${esc(s.title)}<button class="np lo" data-hide="${s.id}" aria-label="Leave out: ${esc(s.title)}">Leave out</button></h2>${body(s)}${s.note ? `<p class="sm nt">${esc(s.note)}</p>` : ''}</div>`;
  const limb = R.S.find(s => s.id === 'top') && R.q.some(x => x[0] === 'limb'), qs = picked.length ? `<div class="rs"><h2>Questions from the patient</h2><ul>${picked.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '', first = S.filter(s => ['top', 'sum'].includes(s.id)), rest = S.filter(s => !['top', 'sum'].includes(s.id));
  const sub = `${long(R.from)} to ${long(R.to)}. ${R.logged} of ${R.n} days answered.`, made = 'Made from a phone journal. The patient talks or types morning and night, and software sorts the words into answers, so some things may be missed or misheard. It is not a medical record.';
  el.innerHTML = `<div class="np"><h1>For your doctor</h1><p style="margin:10px 0">Everything below is what your doctor sees. Printed and copied versions say the same thing. Leave out anything you don't want to share.</p>${limb ? '<p class="call"><b>You mentioned pain, numbness or weakness in one arm, leg or side of your face.</b> Tell your doctor about it now, not at the next visit. If it is sudden, or comes with chest pain, a drooping face or trouble speaking, call 911.</p>' : ''}<div class="row" style="margin-top:14px"><button class="b go" id="copy">Copy as text</button>${framed ? '' : '<button class="b" id="print">Print or save PDF</button>'}<span class="sm" id="cmsg" aria-live="polite"></span></div><p class="sm" style="margin-top:10px">${framed ? 'Paste the text into a message on your doctor\'s patient website.' : 'Easiest: save the PDF and attach it to a message on your doctor\'s patient website, or print it and bring it. You can also copy the text and paste it into a message.'}</p>
  <div id="myq"><h2>Your questions</h2><p class="sm" style="margin:6px 0">Tick what you want to ask, or write your own. Only these go on the report.</p>${R.q.map(([k, t]) => `<label class="ck"><input type="checkbox" data-q="${k}" ${ql.on.includes(k) ? 'checked' : ''}> ${esc(t)}</label>`).join('')}<textarea id="qown" rows="2" maxlength="500" placeholder="My own question" aria-label="My own questions, one per line">${esc(ql.own)}</textarea></div>${midHtml()}<hr></div>
  <h1 class="rt">Headache diary${R.name ? ': ' + esc(R.name) : ''}</h1><p class="sm">${sub} Patient-reported.</p><p class="po">Full name ______________________________ &nbsp; Date of birth ________________</p>${(l => l.length ? `<p class="po">${l.join(', ')}: ____________________________________</p>` : '')([['oth', 'Other medicines'], ['hrt', 'heart or stroke history'], ['plan', 'pregnancy plans']].filter(x => (set.bg || {})[x[0]] == null || set.bg[x[0]] === '').map(x => x[1]))}
  ${first.map(sec).join('')}${qs}${rest.map(sec).join('')}<div class="rs"><h2>How to read this</h2><p class="sm">${esc(made)} ${DEFS.map(esc).join(' ')}</p></div>
  ${out.length ? `<div class="np"><h2>Left out</h2><div class="row" style="margin-top:8px">${out.map(s => `<button class="b" data-back="${s.id}">Put back: ${esc(s.title)}</button>`).join('')}</div></div>` : ''}`;
  const tx = s => ['', s.title.toUpperCase(), ...(s.list && !s.rows ? s.list.map(x => '- ' + x) : s.cal ? [...s.cal.filter(c => calWord(c)).map(c => `- ${md(c.d)}: ${calWord(c)}`), ...(s.cal.some(c => !c.k) ? [`No answer about headache or migraine: ${s.cal.filter(c => !c.k).map(c => md(c.d)).join(', ')}`] : []), 'All other days: no headache or migraine.'] : s.rows.map(w => s.head.length === 2 ? `- ${w[0]}: ${w[1]}` : s.id === 'med' && s.head[0] === 'Day' ? `- ${w[0]}: ${w[1]}. Result: ${w[2]}` : s.id === 'med' ? `- ${w[0]}, ${w[1]} day${w[1] === '1' ? '' : 's'}: ${w[2]}` : `- ${w[0]}: ${w.slice(1).map((c, i) => `${c} (${s.head[i + 1].toLowerCase()})`).join(', ')}`)), ...(s.rows && s.list ? s.list.map(x => '- ' + x) : []), ...(s.note ? [s.note] : [])];
  plain = [`HEADACHE DIARY${R.name ? ': ' + R.name.toUpperCase() : ''}`, `${sub} Patient-reported.`, ...first.flatMap(tx), ...(picked.length ? ['', 'QUESTIONS FROM THE PATIENT', ...picked.map(x => '- ' + x)] : []), ...rest.flatMap(tx), '', 'HOW TO READ THIS', made, ...DEFS].join('\n');
  $('copy').onclick = () => navigator.clipboard.writeText(plain).then(() => $('cmsg').textContent = 'Copied', () => $('cmsg').textContent = "Couldn't copy here."); if ($('print')) $('print').onclick = () => print();
  $('qown').onchange = e => { set.q = { ...ql, own: e.target.value }; saveSet(); drawRep(); };
}
$('rep').addEventListener('change', e => { const k = e.target.dataset.q; if (!k) return; const q = set.q || { on: [], own: '' }; set.q = { ...q, on: e.target.checked ? [...q.on, k] : q.on.filter(x => x !== k) }; saveSet(); drawRep(); });
$('rep').addEventListener('click', e => { const d = e.target.dataset; if (d.hide) set.hide = [...(set.hide || []), d.hide]; else if (d.back) set.hide = (set.hide || []).filter(x => x !== d.back); else return; saveSet(); drawRep(); });

/* ---------- asked once, and every 3 months ---------- */
const lastMid = () => (set.mid || [])[0], midSum = a => a.reduce((x, y) => x + y, 0);
$('once').onclick = async e => { const o = e.target.dataset.o; if (!o) return; const t = MJ.logDate(Date.now()), hide = () => { saveSet(); $('once').hidden = true; };
  if (o === 'chg') { const c = sess.ch; if (!set.meds.some(m => m.name === c.name)) set.meds.push({ name: c.name, cls: 'p' }); addLog({ d: t, ...c }); hide(); } else if (o === 'chgno') { sess.nochg = 1; hide(); } else if (o === 'wk') { set.wk = t; hide(); } else if (o === 'bkno') { set.bkn = t; hide(); } else if (o === 'bk') { if (await backup()) $('once').innerHTML = `<p>${bkMsg}</p>`; }
  else if (o === 'bgno') { set.bgd = 1; hide(); } else if (o === 'midno') { set.midno = 1; hide(); } else if (o === 'bg') { $('once').hidden = true; intro(set.istep || 1); } else { midOpen = 1; show('rep'); $('mid').scrollIntoView(); } };
/* medicine changes */
const WHAT = { start: 'Started', stop: 'Stopped', dose: 'Changed dose of', side: 'Side effect from' }, md = d => nice(d, { month: 'short', day: 'numeric' });
function addLog(e) { set.log = [e, ...(set.log || [])].sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 60); saveSet(); }
const logLine = e => `${md(e.d)}: ${WHAT[e.what].toLowerCase()} ${e.name}${e.note ? ', ' + e.note : ''}`;
function effLines() { const today = MJ.logDate(Date.now()), E = MJ.medEffect(recs, set.log, today); return (set.log || []).slice(0, 12).map(e => { const x = E.find(z => z.d === e.d && z.name === e.name && z.what === e.what); return logLine(e) + (!x ? '' : x.ok ? `. Migraine days per 30 days: ${x.b.r.toFixed(1)} before, ${x.a.r.toFixed(1)} after (${x.b.n} and ${x.a.n} days logged)` : `. Not enough days to compare yet (${x.b.n} before, ${x.a.n} after, 14 needed on each side)`); }); }
const EFFNOTE = 'Preventive medicines often need 2 to 3 months to show their effect, and migraines go up and down on their own. A difference here is a clue, not proof.';
function drawLog() { const M = set.meds.filter(m => m.name), L = set.log || []; $('mlog').innerHTML = `<h2>Medicine changes</h2><p class="sm">Log it when a medicine starts, stops, changes dose or causes a side effect. The Doctor page then compares before and after.</p>${L.map((e, i) => `<div class="lg"><span>${esc(logLine(e))}</span><button data-lx="${i}" aria-label="Remove">✕</button></div>`).join('')}${M.length ? `<div class="row" style="margin-top:12px"><select id="lw" aria-label="What changed" style="flex:1 1 150px">${Object.entries({ start: 'Started', stop: 'Stopped', dose: 'Changed dose', side: 'Side effect' }).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><select id="ln" aria-label="Medicine" style="flex:1 1 150px">${M.map(m => `<option>${esc(m.name)}</option>`).join('')}</select><input id="ld" type="date" aria-label="Date" style="flex:1 1 150px" max="${MJ.logDate(Date.now())}" value="${MJ.logDate(Date.now())}"><input id="lt" aria-label="Details" style="flex:1 1 150px" maxlength="120" placeholder="50 to 100 mg, or tingling"></div><button class="b go" id="ladd" style="margin-top:10px">Add change</button>` : '<p style="margin-top:10px">Add the medicine above first.</p>'}`; }
$('mlog').onclick = e => { const x = e.target.closest('button'); if (!x) return; if (x.dataset.lx) { set.log.splice(+x.dataset.lx, 1); saveSet(); drawLog(); } else if (x.id === 'ladd') { if (!$('ld').value) return $('ld').focus(); addLog({ d: $('ld').value, name: $('ln').value, what: $('lw').value, note: $('lt').value.trim() }); drawLog(); } };
/* the week in short */
const weekOf = R => MJ.week(MJ.range(R || recs, MJ.logDate(Date.now()), 30), set.own);
function weekHtml(W) { const n = W.now, w = W.was, d = x => `${x} migraine day${x === 1 ? '' : 's'}`, L = [n.n ? `${d(n.a)}${w.n >= 4 ? `, ${w.a} the week before` : ''}.${n.n < 7 ? ` (${n.n} of 7 days answered${w.n >= 4 && w.n < 7 ? `, ${w.n} the week before` : ''})` : ''}` : 'No answers about migraine this week.'];
  if (W.same.length) L.push(`${W.starts === 2 ? 'Both migraines' : `All ${W.starts} migraines`} had this in common: ${W.same.map(x => x.toLowerCase()).join(', and ')}. That can still be chance.`);
  if (n.sleep != null) L.push(`About ${n.sleep.toFixed(1)} hours of sleep a night${w.sleep != null ? `, ${w.sleep.toFixed(1)} the week before` : ''}.`);
  if (n.meds) L.push(`Rescue medicine on ${n.meds} day${n.meds === 1 ? '' : 's'}.`);
  return `<ul style="padding-left:20px;margin:8px 0">${L.map(x => `<li style="margin:6px 0">${esc(x)}</li>`).join('')}</ul>`; }
/* backups leave the phone when the phone can share a file */
let bkMsg = '';
async function backup() { const day = MJ.logDate(Date.now()), data = JSON.stringify({ app: 'migraine-journal', recs, set }, null, 1), n = 'migraine-journal-backup-' + day; let ok = false;
  try { const f = new File([data], n + '.txt', { type: 'text/plain' }); if (!framed && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Migraine journal backup' }); ok = true; bkMsg = 'Backup sent. Keep the file. Restore a backup in Settings reads it.'; } } catch (e) { if (e.name === 'AbortError') { say('Backup cancelled.'); return false; } }
  if (!ok) { ok = await file(n + '.json', data, 'application/json'); bkMsg = 'Backup saved to this phone. Copy it to email or Google Drive too, so a lost phone does not lose it.'; }
  if (ok) { set.bk = day; saveSet(); say(bkMsg); } return ok; }
function drawBg() { const b = set.bg || {}; $('bg').innerHTML = '<h2>Your background</h2><p class="sm">Asked once, for the Doctor page. Change it if something changes.</p><button class="b" data-again="1" style="margin-top:10px">Go through setup again</button>' + MJ.BG.map(([k, q, h]) => `<div class="bgq"><b>${esc(q)}</b>${h ? `<br><span class="sm">${esc(h)}</span>` : ''}<div class="row">${[[1, 'Yes'], [0, 'No'], [2, 'Not sure']].map(([n, l]) => `<button class="b ${b[k] === n ? 'on' : ''}" aria-pressed="${b[k] === n}" data-k="${k}" data-n="${n}">${l}</button>`).join('')}</div>${k === 'chg' && b.chg === 1 ? `<input id="chgt" maxlength="160" placeholder="What changed, and when?" aria-label="What changed, and when" style="width:100%;margin-top:10px" value="${esc(b.chgt || '')}">` : ''}${k === 'est' && b.est === 1 ? '<p class="sm" style="margin-top:8px"><b style="color:var(--ink)">Tell your doctor if you ever see zigzags, flashing lights or blind spots, or go numb, before a migraine.</b> Estrogen with that kind of migraine can raise the risk of stroke. Don\'t stop it on your own. Ask first.</p>' : ''}</div>`).join('') + MJ.BGT.map(([k, l, p, n]) => `<label>${l}<${n > 100 ? 'textarea rows="2"' : 'input'} data-bt="${k}" maxlength="${n}" placeholder="${p}" style="width:100%;margin-top:6px"${n > 100 ? `>${esc(b[k] || '')}</textarea>` : ` value="${esc(b[k] || '')}">`}</label>`).join(''); }
$('bg').addEventListener('change', e => { const t = e.target.dataset.bt; if (t) { set.bg = { ...set.bg, [t]: e.target.value.trim() }; saveSet(); } if (e.target.id === 'chgt') { set.bg = { ...set.bg, chgt: e.target.value.trim() }; saveSet(); } });
$('bg').onclick = e => { const d = e.target.closest('button')?.dataset; if (d && d.again) return intro(1); if (!d || !d.k) return; set.bg = { ...set.bg, [d.k]: +d.n }; if (MJ.BG.every(x => set.bg[x[0]] != null)) set.bgd = 1; saveSet(); drawBg(); };
let midOpen = 0;
function midHtml() { const m = lastMid(); return `<div id="mid" class="np"><h2>3-month score</h2>${midOpen ? `<p class="sm" style="margin:6px 0">In the last 3 months, because of migraine or headache, on how many days did this happen? A good guess is fine.</p>${MJ.MID.map((q, i) => `<label class="midq"><span>${q}</span><input id="mi${i}" type="number" inputmode="numeric" min="0" max="92" placeholder="0"></label>`).join('')}<div class="row" style="margin-top:14px"><button class="b go" data-mid="save">Save score</button><button class="b" data-mid="no">Cancel</button></div>` : `<p style="margin:8px 0 12px">${m ? `About ${midSum(m.a)} days lost or cut in half, answered ${md(m.d)}.` : 'Five numbers that show how much migraine has cost you.'}</p><button class="b" data-mid="open">${m ? 'Do it again' : 'Fill it in'}</button>`}</div>`; }
$('rep').addEventListener('click', e => { const m = e.target.dataset.mid; if (!m) return; if (m === 'save') { const a = MJ.MID.map((_, i) => Math.max(0, Math.min(92, Math.round(+$('mi' + i).value) || 0))), d = MJ.logDate(Date.now()); set.mid = [{ d, a }, ...(set.mid || []).filter(x => x.d !== d)].slice(0, 12); saveSet(); } midOpen = m === 'open' ? 1 : 0; drawRep(); $('mid').scrollIntoView({ block: 'center' }); });

/* ---------- first-time setup: a short interview, once. Every answer saves as it is given ---------- */
const IS = ['hello', 'you', 'meds', 'past', 'head', 'heart', 'other', 'rem'];
let iOn = 0, iAdd = 0;
const bgOf = k => MJ.BG.find(x => x[0] === k), btOf = k => MJ.BGT.find(x => x[0] === k);
const iYN = k => { const [, q, h] = bgOf(k), v = (set.bg || {})[k]; return `<div class="bgq"><b>${esc(q)}</b>${h ? `<br><span class="sm">${esc(h)}</span>` : ''}<div class="row">${[[1, 'Yes'], [0, 'No'], [2, 'Not sure']].map(([n, l]) => `<button class="b ${v === n ? 'on' : ''}" aria-pressed="${v === n}" data-ik="${k}" data-n="${n}">${l}</button>`).join('')}</div>${k === 'chg' && v === 1 ? `<input data-it="chgt" maxlength="160" placeholder="What changed, and when?" aria-label="What changed, and when" value="${esc(set.bg.chgt || '')}" style="width:100%;margin-top:10px">` : ''}${k === 'est' && v === 1 ? '<p class="sm" style="margin-top:8px">If you ever see zigzags, flashing lights or blind spots before a migraine, tell your doctor. Don\'t stop it on your own.</p>' : ''}</div>`; };
const iTx = k => { const [, l, p, n] = btOf(k), v = esc((set.bg || {})[k] || ''); return `<label class="il">${esc(l)}${n > 100 ? `<textarea rows="2" data-it="${k}" maxlength="${n}" placeholder="${esc(p)}">${v}</textarea>` : `<input data-it="${k}" maxlength="${n}" placeholder="${esc(p)}" value="${v}" ${k === 'age' ? 'inputmode="numeric"' : ''} autocomplete="off">`}</label>`; };
function drawIntro() {
  const n = Math.min(set.istep || 0, IS.length - 1), id = IS[n], M = set.meds.filter(m => m.name), B = {
    hello: ['Let\'s set up your journal', `<p>A few questions, once, about 3 minutes. After that, a check-in takes about a minute.</p><p style="margin-top:12px">Your answers help your doctor see the whole picture. Skip anything you like. You can change it all in Settings.</p><p class="call"><b>This journal is not a doctor.</b> For the worst headache of your life, sudden weakness or numbness, a drooping face, trouble speaking or chest pain, call 911.</p><button class="lk" data-in="r" style="margin-top:8px">I have a backup from another phone</button>`],
    you: ['About you', `<label class="il">First name<input id="iname" maxlength="40" value="${esc(set.name)}" autocomplete="off"></label>${iTx('age')}<div class="bgq"><b>Do you get a period?</b><br><span class="sm">Migraines often follow it, so the journal can watch for that.</span><div class="row">${[[1, 'Yes'], [0, 'No']].map(([v, l]) => `<button class="b ${set.iper != null && set.period === v ? 'on' : ''}" aria-pressed="${set.iper != null && set.period === v}" data-iper="${v}">${l}</button>`).join('')}</div></div>`],
    meds: ['Your medicines', `<p class="sm">Daily ones and the ones you take when a migraine hits. Each day you just tick them off.</p>${M.map(m => `<div class="lg"><span>${esc(nm(m))}<br><span class="sm">${esc(m.cls === 'p' ? HOW.find(h => h[0] === String(m.per == null ? 1 : m.per))[1] : HOW[4][1])}</span></span><button data-idel="${esc(m.name)}" aria-label="Remove ${esc(m.name)}">✕</button></div>`).join('')}${iAdd ? medForm() : `<button class="b" data-ma="add" style="margin-top:14px">${M.length ? 'Add another' : 'Add a medicine'}</button>`}`],
    past: ['Your migraine history', iTx('beg') + iTx('bef') + iTx('tried')],
    head: ['Your headaches', ['chg', 'pos', 'cgh'].map(iYN).join('')],
    heart: ['Your health', '<p class="sm">Some migraine medicines aren\'t safe with some of these.</p>' + ['hrt', 'risk', 'fam', 'ill', ...(set.iper != null && !set.period ? ['est'] : ['est', 'plan', 'prg'])].map(iYN).join('')],
    other: ['Anything else', iTx('oth') + iTx('cond') + iTx('bp')],
    rem: ['Daily reminders', '<p>Your phone\'s calendar can alert you every morning and night.</p><div class="row" style="margin-top:14px"><label class="sm" style="flex:1 1 130px">Morning<input style="width:100%" type="time" data-ir="am" value="' + set.am + '"></label><label class="sm" style="flex:1 1 130px">Night<input style="width:100%" type="time" data-ir="pm" value="' + set.pm + '"></label></div><button class="b" id="irem" style="margin-top:14px">Add to calendar</button><p class="sm" id="irm" aria-live="polite" style="margin-top:10px"></p>'] }[id];
  $('intro').innerHTML = `<div class="w"><div class="ih">${n ? `<button class="lk" data-in="-1">Back</button><span class="sm">${n} of ${IS.length - 1}</span>` : '<span></span><span></span>'}<button class="lk" data-in="x">${n ? 'Finish later' : 'Skip for now'}</button></div>${n ? `<div class="ip"><i style="width:${n / (IS.length - 1) * 100}%"></i></div>` : ''}<h1 tabindex="-1">${B[0]}</h1><div class="ib">${B[1]}</div><div class="row" style="margin-top:26px"><button class="b go" data-in="1">${id === 'hello' ? 'Start' : id === 'rem' ? 'Done' : 'Next'}</button></div></div>`;
}
function intro(step) { iOn = 1; iAdd = 0; medAdd = 0; medSig = ''; $('medc').innerHTML = ''; if (step != null) set.istep = step; $('intro').hidden = false; document.body.style.overflow = 'hidden'; drawIntro(); $('intro').scrollTop = 0; }
function introEnd(done) { iOn = 0; set.intro = 1; if (done) { set.istep = 0; set.bgd = 1; set.rem = 1; if (!set.meds.some(m => m.name)) set.nomed = 1; } saveSet(); $('intro').hidden = true; $('intro').innerHTML = ''; document.body.style.overflow = ''; show('check'); drawCheck(); drawMed(1); }
$('intro').onclick = async e => { const b = e.target.closest('button'), x = b && b.dataset; if (!x) return;
  if (x.in === 'x') return introEnd(false); if (x.in === 'r') { introEnd(false); show('set'); $('resf').click(); return; }
  if (x.in) { if (iAdd && $('mfn').value.trim()) addMed(); iAdd = 0; const k = (set.istep || 0) + +x.in; if (k >= IS.length) return introEnd(true); set.istep = k; saveSet(); drawIntro(); $('intro').scrollTop = 0; $('intro').querySelector('h1').focus(); return; }
  const y = $('intro').scrollTop;
  if (x.ik) set.bg = { ...set.bg, [x.ik]: +x.n }; else if (x.iper) { set.period = +x.iper; set.iper = 1; } else if (x.idel) set.meds = set.meds.filter(m => m.name !== x.idel); else if (x.ma === 'add') iAdd = 1; else if (x.ma === 'no') iAdd = 0; else if (x.ma === 'save') { if (!addMed()) return $('mfn').focus(); iAdd = 0; } else if (b.id === 'irem') { if (await remind()) $('irm').textContent = REMOK; return; } else return;
  saveSet(); drawIntro(); $('intro').scrollTop = y; if (x.ma === 'add') $('mfn').focus(); };
$('intro').addEventListener('input', e => { const k = e.target.dataset.it; if (k) { set.bg = { ...set.bg, [k]: e.target.value.trim() }; saveSet(); } else if (e.target.id === 'iname') { set.name = e.target.value.trim(); saveSet(); } });
$('intro').addEventListener('change', e => { const k = e.target.dataset.ir; if (k && e.target.value) { set[k] = e.target.value; saveSet(); } else if (e.target.id === 'mfh' || e.target.id === 'mfn') $('mfc').hidden = $('mfh').value !== 'r' || !!MJ.knownMed($('mfn').value); });

/* ---------- settings ---------- */
async function ready() { if (framed || pass) return; try { const j = await (await fetch('api/read', { cache: 'no-store' })).json(); if (!pass && !$('aim').textContent) $('aim').textContent = j.ready ? 'Ready. Enter the passcode to turn it on.' : 'Not ready yet. Whoever runs this site still has to add the Claude key and a passcode.'; } catch {} }
const CL = CLS.slice(0, 4), say = s => $('smsg').textContent = s;
function drawSet() {
  drawLog(); drawBg(); ready();
  $('s-name').value = set.name; $('s-period').checked = !!set.period; $('s-pill').checked = !set.pn; $('s-aloud').checked = !!set.aloud; $('s-am').value = set.am; $('s-pm').value = set.pm; $('l-aloud').hidden = framed || !SR || !self.speechSynthesis; $('wx').hidden = framed || !navigator.geolocation; $('wxb').textContent = set.loc ? 'Turn off' : 'Turn on'; $('smart').hidden = framed; $('aib').textContent = pass ? 'Turn off' : 'Turn on'; $('aip').hidden = !!pass; $('aip').value = '';
  $('medrows').innerHTML = set.meds.map((m, i) => `<div class="mr"><input id="mn${i}" data-i="${i}" value="${esc(m.name)}" placeholder="Name" aria-label="Medicine name"><select id="mc${i}" data-i="${i}" aria-label="Type">${CL.map(c => `<option value="${c[0]}" ${c[0] === m.cls ? 'selected' : ''}>${c[1]}</option>`).join('')}</select><button data-x="${i}" aria-label="Remove">✕</button></div><div class="mrx"><input data-ds="${i}" value="${esc(m.dose || '')}" maxlength="30" placeholder="Dose, like 50 mg" aria-label="Dose">${m.cls === 'p' ? `<select data-pr="${i}" aria-label="How often">${HOW.slice(0, 4).map(h => `<option value="${h[0]}" ${+h[0] === (m.per == null ? 1 : m.per) ? 'selected' : ''}>${h[1]}</option>`).join('')}</select>` : ''}</div>`).join('');
  const O = ['sym', 'expo', 'food'].flatMap(q => (set.own[q] || []).map(k => [q, k])); $('ownbox').hidden = !O.length; $('ownrows').innerHTML = O.map(([q, k]) => `<button class="b" data-q="${q}" data-k="${esc(k)}">${esc(k)} ✕</button>`).join('');
  $('where').textContent = framed ? (db ? 'The journal is kept on this device and in a private space in this Claude account.' : 'The journal is kept in this browser only right now. Save a backup now and then.') : 'The saved journal stays on this phone, so save a backup each month. While you talk, the browser may send your voice to its maker (Google or Apple) to turn it into text.';
}
$('s-name').onchange = e => { set.name = e.target.value.trim(); saveSet(); }; $('s-pill').onchange = e => { set.pn = +!e.target.checked; saveSet(); }; for (const k of ['period', 'aloud']) $('s-' + k).onchange = e => { set[k] = +e.target.checked; saveSet(); }; for (const k of ['am', 'pm']) $('s-' + k).onchange = e => { set[k] = e.target.value || set[k]; saveSet(); };
$('aib').onclick = async () => {
  if (pass) { pass = ''; try { localStorage.removeItem(PK); } catch {} drawSet(); $('aim').textContent = 'Off. Using the simple reader on this phone.'; return; }
  const c = $('aip').value.trim(); if (!c) return $('aip').focus(); $('aim').textContent = 'Checking…'; $('aib').disabled = true;
  const j = await ask({ kind: 'm', text: 'I slept seven hours', final: false }, c); $('aib').disabled = false;
  if (j.error) { $('aim').textContent = WHY[j.error] || 'Claude did not answer. Try again in a minute.'; return; }
  pass = c; try { localStorage.setItem(PK, c); } catch {} drawSet(); $('aim').textContent = 'On. Claude now reads each check-in.';
};
$('ownrows').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { q, k } = b.dataset; set.own = { ...set.own, [q]: set.own[q].filter(z => z !== k) }; saveSet(); drawSet(); };
$('medadd').onclick = () => { set.meds.push({ name: '', cls: 't' }); drawSet(); $('mn' + (set.meds.length - 1)).focus(); };
$('medrows').oninput = e => { if (e.target.dataset.i == null) return; const m = set.meds[+e.target.dataset.i]; if (e.target.tagName === 'SELECT') m.cls = e.target.value; else m.name = e.target.value.slice(0, 60); saveSet(); };
$('medrows').addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') e.target.dataset.was = e.target.value; });
$('medrows').addEventListener('change', e => { const x = e.target.dataset; if (x.ds != null) { const m = set.meds[+x.ds], was = m.dose || '', now = e.target.value.trim(); if (was === now) return; m.dose = now; if (m.cls === 'p' && was && now && m.name) addLog({ d: MJ.logDate(Date.now()), name: m.name, what: 'dose', note: `${was} to ${now}` }); saveSet(); drawLog(); } else if (x.pr != null) { set.meds[+x.pr].per = +e.target.value; saveSet(); } else if (e.target.tagName === 'SELECT') drawSet(); });
$('medrows').addEventListener('change', e => { const a = e.target.dataset.was, b = e.target.value.trim(); if (e.target.dataset.i == null || !a || !b || a === b) return; for (const d in recs) { const g = recs[d].med; if (!g) continue; let hit = 0; g.log.forEach(l => { if (l[0] === a) { l[0] = b; hit = 1; } }); g.skip = g.skip.map(z => z === a ? (hit = 1, b) : z); if (hit) { recs[d].med = MJ.settle(g, set.meds); saveDay(d); } } });
$('medrows').addEventListener('change', e => { const a = e.target.dataset.was, b = e.target.value.trim(); if (e.target.tagName !== 'INPUT' || !a || !b || a === b) return; for (const d in recs) { let hit = 0; for (const k of 'mna') { const z = recs[d][k]; if (z && z.meds && z.meds.includes(a)) { z.meds = [...new Set(z.meds.map(m => m === a ? b : m))]; hit = 1; } } if (hit) saveDay(d); } e.target.dataset.was = b; }); // a rename follows through to past days
$('medrows').onclick = e => { const x = e.target.dataset.x; if (x != null) { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Remove?'; return; } set.meds.splice(+x, 1); saveSet(); drawSet(); } };
async function file(filename, data, type) { try { if (framed) { if (!dl) return say("Saving files isn't available here."); await dl.save({ filename, data: new Blob([data], { type }) }); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } say('Saved ' + filename + '.'); return true; } catch { say('The file was not saved.'); } }
const REMOK = 'Now open the calendar page or file that appeared, and tap Add. If two alerts are already there, delete the old ones.';
async function remind() { // the site hands over a real calendar file, which phones open straight into the calendar
  const d = MJ.ymd(new Date()).replace(/-/g, ''); set.rem = 1; saveSet();
  if (!framed) { const a = document.createElement('a'); a.href = `api/remind?am=${set.am}&pm=${set.pm}&d=${d}`; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); return true; }
  const t = x => x.replace(':', '') + '00', ev = (id, h, s) => ['BEGIN:VEVENT', `UID:mj-${id}@migraine-journal`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${d}T${t(h)}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:' + s, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + s, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  return file('journal-reminders.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Migraine journal//EN', ...ev('am', set.am, 'Morning journal: how did you sleep?'), ...ev('pm', set.pm, 'Night journal: how was today?'), 'END:VCALENDAR', ''].join('\r\n'), 'text/calendar');
}
$('ics').onclick = async () => { if (await remind()) say(REMOK); };
for (const k of ['am', 'pm']) $('r-' + k).onchange = e => { set[k] = e.target.value || set[k]; e.target.value = set[k]; saveSet(); };
$('remy').onclick = async () => { if (await remind()) $('rem').innerHTML = `<p>${REMOK}</p>`; else $('rem').hidden = true; }; $('remn').onclick = () => { set.rem = 1; saveSet(); $('rem').hidden = true; };
$('bak').onclick = backup;
$('csv').onclick = () => { const K = ['d', 'kind', 'pain', 'start', 'dur', 'feel', 'pf', 'sleep', 'sq', 'stress', 'skip', 'water', 'caf', 'alc', 'move', 'period', 'prev', 'dis', 'relief', 'drop', 'sym', 'meds', 'expo', 'food', 'log'], H = ['Date', 'Migraine', 'Pain 0-10', 'Started', 'Lasted 0 going, 1 under 1h, 2 1-4h, 3 4-24h, 4 1-3 days, 5 over 3 days', 'Head pain feels', 'Free at 2h 0 no, 1 yes, 2 came back', 'Sleep hours', 'Sleep quality 1-3', 'Stress 1-3', 'Skipped meal', 'Water 1-3', 'Caffeine drinks', 'Alcohol drinks', 'Exercise', 'Period', 'Daily medicine taken', 'Disability 0-3', 'Relief 0-3', 'Pressure drop hPa', 'Symptoms', 'Rescue medicine', 'Around you', 'Food', 'Medicines ticked off', 'Other answers', 'Own words'], c = x => { x = x == null ? '' : Array.isArray(x) ? x.join('; ') : String(x); if (/^[=+\-@]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }; file('migraine-journal.csv', '\ufeff' + [H.map(c).join(','), ...Object.keys(recs).sort().map(d => { const x = MJ.merge(recs[d]), r = recs[d]; return [...K.map(k => c(x[k])), c(Object.values(x.note || {})), c([r.m, r.a, r.n].filter(z => z && z.text).map(z => z.text).join(' | '))].join(','); })].join('\r\n'), 'text/csv'); };
$('res').onclick = () => $('resf').click(); $('resf').onchange = async e => { try { const x = JSON.parse(await e.target.files[0].text()); if (x.app !== 'migraine-journal') throw 0; let n = 0; for (const d in x.recs) if (/^\d{4}-\d\d-\d\d$/.test(d) && (!recs[d] || (x.recs[d].u || 0) > (recs[d].u || 0))) { recs[d] = { ...x.recs[d], u: Date.now() }; push(d, recs[d]); n++; } if (x.set) { const S = x.set, own = { ...set.own }; for (const q in S.own || {}) own[q] = [...new Set([...(own[q] || []), ...S.own[q]])]; set = { ...((S.u || 0) > set.u ? { ...set, ...S, er: set.er } : set), name: set.name || S.name || '', meds: set.meds.concat((S.meds || []).filter(m => !set.meds.some(z => z.name === m.name))), own }; saveSet(); } local(); open(kind); drawSet(); say(`Restored ${n} day${n === 1 ? '' : 's'}.`); } catch { say("That file isn't a journal backup."); } e.target.value = ''; };
let arm = 0; $('del').onclick = async () => { if (Date.now() - arm > 6000) { arm = Date.now(); $('del').textContent = 'Tap again to erase every entry'; setTimeout(() => $('del').textContent = 'Erase everything', 6000); return; } arm = 0; const ids = Object.keys(recs); recs = {}; set = { ...set, name: '', meds: [], own: {}, loc: null, bg: {}, bgd: 0, intro: 0, istep: 0, iper: null, mid: [], midno: 0, log: [], nomed: 0, hide: [], q: { on: [], own: '' }, wk: 0, bk: 0, bkn: 0, u: Date.now(), er: Date.now() }; pass = ''; try { localStorage.removeItem(PK); } catch {} local(); let bad = 0; if (db) for (const id of ids) try { await (chain[id] || 0); await db.doc('data/users/' + uid + '/' + id).delete(); } catch { bad++; } push('settings', set); open(kind); drawSet(); say(bad ? `Erased here, but ${bad} account copies could not be erased. Try again.` : 'Everything is erased.'); };

/* ---------- air pressure, only in her own installed copy ---------- */
async function weather() {
  if (framed || !set.loc) return; try {
    const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${set.loc[0]}&longitude=${set.loc[1]}&hourly=pressure_msl&past_days=14&forecast_days=1&timezone=auto`)).json(), by = {}; j.hourly.time.forEach((t, i) => { const p = j.hourly.pressure_msl[i]; if (p != null) (by[t.slice(0, 10)] = by[t.slice(0, 10)] || []).push(p); });
    const av = d => by[d] && by[d].reduce((a, b) => a + b) / by[d].length, td = MJ.ymd(new Date()); let c = 0; for (const d in by) if (d <= td && recs[d] && av(MJ.addDay(d, -1))) { const w = { mean: +av(d).toFixed(1), drop: +(av(MJ.addDay(d, -1)) - av(d)).toFixed(1) }; if (!recs[d].w || recs[d].w.drop !== w.drop) { recs[d].w = w; c++; } } if (c) local(); return true;
  } catch { return false; }
}
$('wxb').onclick = () => { if (set.loc) { set.loc = null; saveSet(); drawSet(); return; } navigator.geolocation.getCurrentPosition(async p => { set.loc = [+p.coords.latitude.toFixed(1), +p.coords.longitude.toFixed(1)]; saveSet(); drawSet(); say(await weather() ? 'Air pressure is on.' : "Turned on, but the weather service didn't answer. It will retry."); }, () => say('Location was not allowed, so this stays off.')); };

/* ---------- start ---------- */
const TABS = [['check', 'Check in'], ['trend', 'Trends'], ['diary', 'Diary'], ['rep', 'Doctor'], ['set', 'Settings']];
$('nav').innerHTML = TABS.map(t => `<button id="t-${t[0]}">${t[1]}</button>`).join(''); for (const [t] of TABS) $('t-' + t).onclick = () => { if (view === 'check') { flush(); clearTimeout(tt); if (live) { mic.stop(); setLive(false); } if (sess.touched) read(true); } if (view === 'check' && t !== 'check') open(kind); else if (view !== 'check' && t === 'check') open(kind); if (t !== 'trend') demo = false; show(t); scrollTo(0, 0); };
function show(t) { view = t; for (const [x] of TABS) { $('v-' + x).hidden = x !== t; $('t-' + x).className = x === t ? 'on' : ''; $('t-' + x).setAttribute('aria-current', x === t ? 'page' : 'false'); } ({ check: drawCheck, trend: drawTrend, diary: drawDiary, rep: drawRep, set: drawSet })[t](); }
addEventListener('pagehide', flush); let hid = 0, seen = MJ.logDate(Date.now());
document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); return flush(); } const t = MJ.logDate(Date.now()); if (view === 'check' && !live && date === seen && (t !== seen || pickKind() !== kind) && Date.now() - hid > 18e5) { date = t; open(pickKind()); } seen = t; weather(); });
open(pickKind()); show('check'); { const c = cloud(), first = () => { if (!set.intro && !iOn && (set.istep > 0 || !Object.keys(recs).length && !set.meds.length)) intro(); }; framed ? Promise.race([c, new Promise(z => setTimeout(z, 2500))]).then(first, first) : first(); } weather();
if (!framed && 'serviceWorker' in navigator && /^http/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.json'; document.head.append(l); const ic = document.createElement('link'); ic.rel = 'icon'; ic.href = 'icon2-192.png'; document.head.append(ic); const ap = document.createElement('link'); ap.rel = 'apple-touch-icon'; ap.href = 'icon2-192.png'; document.head.append(ap); const at = document.createElement('meta'); at.name = 'apple-mobile-web-app-title'; at.content = 'Journal'; document.head.append(at); navigator.serviceWorker.register('sw.js').catch(() => {}); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
}
