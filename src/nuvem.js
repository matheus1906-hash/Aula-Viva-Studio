(function (AV) {
  "use strict";
  /* Nuvem: guarda na conta tudo o que o professor cria (materiais, slides, vídeos, fontes, conversas,
     agenda, perfil). Ao entrar em outro aparelho ou navegador, tudo aparece como estava.
     Cada "gaveta" do app (chave do AV.LS) vira uma linha em public.dados_usuario, protegida por RLS:
     só a própria pessoa, com a sessão confirmada pelo código do e-mail, lê e grava as suas linhas. */
  if (!AV.STANDALONE) return;
  /* fica só neste aparelho: preferências da tela, estados passageiros e chaves de IA (segredos) */
  const SKIP = new Set(["ui", "vaultmeta", "lockout", "sb", "nuvem", "aicfg", "insertInto", "cfgJump", "animRequest", "deckOpen", "homeTipSeen", "lastDoc", "fichas"]);
  const KEY_RE = /^[A-Za-z0-9:_.-]{1,120}$/;
  const MAX = 7.5 * 1024 * 1024;
  const N = { on: false, uid: "", st: null, timer: null, busy: null, retry: null, warned: new Set(), listeners: new Set(), status: "off", lastSync: 0 };
  AV.Nuvem = N;
  const syncs = (k) => KEY_RE.test(k) && !SKIP.has(k);
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const loadSt = () => { try { return JSON.parse(localStorage.getItem("av:nuvem") || "null"); } catch (e) { return null; } };
  const saveSt = () => { try { localStorage.setItem("av:nuvem", JSON.stringify(N.st)); } catch (e) {} };
  const setStatus = (s) => { N.status = s; N.listeners.forEach((f) => { try { f(s); } catch (e) {} }); };
  N.onStatus = (f) => { N.listeners.add(f); return () => N.listeners.delete(f); };
  const req = (path, o) => AV.Conta.request(path, o);
  const ready = () => N.on && AV.Vault && AV.Vault.dk && !AV.Vault.guest && AV.Conta && AV.Conta.active();

  /* junta duas versões da mesma gaveta quando os dois aparelhos mudaram antes de sincronizar */
  function merge(local, remote) {
    if (Array.isArray(local) && Array.isArray(remote)) {
      const byId = (x) => x && typeof x === "object" && x.id;
      if (local.every((x) => typeof x !== "object") && remote.every((x) => typeof x !== "object")) return [...new Set([...remote, ...local])];
      if (!local.every(byId) || !remote.every(byId)) return local;
      const m = new Map(); remote.forEach((x) => m.set(x.id, x));
      local.forEach((x) => { const r = m.get(x.id); if (!r || (x.updated || 0) >= (r.updated || 0)) m.set(x.id, x); });
      return [...m.values()].sort((a, b) => (b.updated || 0) - (a.updated || 0));
    }
    if (local && remote && typeof local === "object" && typeof remote === "object" && ("updated" in local || "updated" in remote)) return (remote.updated || 0) > (local.updated || 0) ? remote : local;
    return local;
  }

  N.touch = function (k) {
    if (!N.st || !syncs(k)) return;
    const e = N.st.keys[k] || (N.st.keys[k] = { s: "" });
    e.d = (e.d || 0) + 1; saveSt();
    if (!ready()) return;
    clearTimeout(N.timer); N.timer = setTimeout(() => N.push(), 1200);
  };

  N.push = async function () {
    if (!ready()) return;
    if (N.busy) { await N.busy.catch(() => {}); }
    const job = (async () => {
      const dirty = Object.keys(N.st.keys).filter((k) => N.st.keys[k].d);
      if (!dirty.length) return;
      setStatus("salvando");
      for (const k of dirty) {
        const e = N.st.keys[k], ver = e.d, has = AV.Vault.cache.has(k);
        const valor = has ? AV.Vault.peek(k) : null;
        if (has) {
          const size = JSON.stringify(valor).length;
          if (size > MAX) { if (!N.warned.has(k)) { N.warned.add(k); AV.toast && AV.toast(AV.t("Um material está grande demais para guardar na conta (imagens muito pesadas). Ele continua salvo neste aparelho."), 7000); } e.d = 0; continue; }
        }
        const rows = await req("/rest/v1/dados_usuario?on_conflict=dono,chave&select=chave,atualizado_em", { method: "POST", body: [{ chave: k, valor, apagado: !has }], prefer: "resolution=merge-duplicates,return=representation" });
        const row = Array.isArray(rows) ? rows[0] : null;
        if (row) e.s = row.atualizado_em;
        if (e.d === ver) e.d = 0;
        saveSt();
      }
      N.lastSync = Date.now(); setStatus("salvo");
    })();
    N.busy = job;
    try { await job; }
    catch (x) {
      setStatus("pendente");
      clearTimeout(N.retry);
      if (!x.status || x.status >= 500 || x.status === 429) N.retry = setTimeout(() => N.push(), 30e3);
    } finally { if (N.busy === job) N.busy = null; }
  };

  /* traz o que mudou em outros aparelhos desde a última vez */
  N.pull = async function () {
    if (!ready()) return 0;
    let changed = 0, offset = 0;
    const since = N.st.last;
    for (;;) {
      const q = "/rest/v1/dados_usuario?select=chave,valor,apagado,atualizado_em&order=atualizado_em.asc&limit=40&offset=" + offset + (since ? "&atualizado_em=gt." + encodeURIComponent(since) : "");
      const rows = await req(q);
      if (!Array.isArray(rows) || !rows.length) break;
      for (const r of rows) {
        if (!N.st.last || r.atualizado_em > N.st.last) N.st.last = r.atualizado_em;
        const k = r.chave; if (!syncs(k)) continue;
        const e = N.st.keys[k] || (N.st.keys[k] = { s: "" });
        if (e.s === r.atualizado_em) continue;            /* é a própria gravação deste aparelho */
        const remote = r.apagado ? undefined : r.valor;
        if (e.d) {
          /* os dois mudaram: junta; o resultado sobe na próxima gravação */
          const local = AV.Vault.cache.has(k) ? AV.Vault.peek(k) : undefined;
          if (local === undefined) { if (remote !== undefined) { AV.Vault.applyRemote(k, clone(remote)); e.d = 0; changed++; } }
          else if (remote !== undefined) { const m = merge(clone(local), clone(remote)); AV.Vault.applyRemote(k, m); changed++; }
        } else { AV.Vault.applyRemote(k, clone(remote)); changed++; }
        e.s = r.atualizado_em;
      }
      saveSt();
      if (rows.length < 40) break;
      offset += rows.length;
    }
    N.lastSync = Date.now();
    return changed;
  };

  /* depois de abrir os materiais na entrada: liga a sincronização desta conta */
  N.start = async function (uid) {
    if (!uid || !AV.Vault || !AV.Conta || !AV.Conta.active()) return;
    let st = loadSt();
    if (!st || st.uid !== uid || st.vault !== AV.Vault.created()) {
      /* primeira vez desta conta neste aparelho: tudo o que já existe aqui sobe para a conta */
      st = { uid, vault: AV.Vault.created(), last: "", keys: {} };
      AV.Vault.keys().filter(syncs).forEach((k) => (st.keys[k] = { s: "", d: 1 }));
    }
    N.st = st; N.uid = uid; N.on = true; saveSt();
    AV.Vault.onChange = N.touch;
    setStatus("sincronizando");
    try {
      await Promise.race([N.pull(), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 12000))]);
      setStatus("salvo");
    } catch (e) { setStatus("pendente"); }
    N.push();
  };
  N.stop = function () { N.on = false; clearTimeout(N.timer); clearTimeout(N.retry); if (AV.Vault) AV.Vault.onChange = null; setStatus("off"); };

  /* ao voltar para a aba ou reconectar: manda o pendente e traz as mudanças dos outros aparelhos */
  async function wake() {
    if (!ready() || document.visibilityState === "hidden") return;
    if (Date.now() - N.lastSync < 15e3) return;
    try {
      await N.push();
      const changed = await N.pull();
      if (changed) refresh();
    } catch (e) {}
  }
  function refresh() {
    if (AV.Store && AV.Store.docs) {
      AV.Store.docs.clear();
      (AV.LS.get("index", []) || []).forEach((id) => { const d = AV.LS.get("doc:" + id); if (d && d.id) AV.Store.docs.set(id, d); });
      AV.Store.emit();
    }
    /* só redesenha telas de lista; quem está editando não é interrompido */
    const h = (location.hash || "#inicio").slice(1).split("/")[0];
    if (["", "inicio", "materiais", "slides", "animacao", "agenda", "biblioteca", "fontes"].includes(h) && !document.querySelector(".ovl") && AV.route) AV.route();
    AV.toast && AV.toast(AV.t("Materiais atualizados com o que você fez em outro aparelho."), 4000);
  }
  if (typeof addEventListener === "function") {
    addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { if (ready()) N.push(); } else wake(); });
    addEventListener("focus", wake);
    addEventListener("online", () => { if (ready()) N.push().then(wake); });
    setInterval(wake, 120e3);
  }
  N._merge = merge;
})(globalThis.AV = globalThis.AV || {});
