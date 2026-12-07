(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = Loc.esc, rs = Loc.rs, app = $("#app");
  var S = { tab: "agenda", lid: null, form: null, itemForm: null, toastT: null, ver: false };
  var ST = { reservado: ["Reservado", ""], retirado: ["Retirado", "amb"], devolvido: ["Devolvido", "ok"], cancelado: ["Cancelado", "red"] };

  function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(S.toastT); S.toastT = setTimeout(function () { t.hidden = true; }, 3500); }
  function marca(tab) { $$("#abas button").forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
  function ir(tab) { S.tab = tab; S.lid = null; S.form = null; S.itemForm = null; marca(tab); pinta(); window.scrollTo(0, 0); }
  function pinta() {
    $("#negocio").textContent = Loc.D().cfg.nome || "";
    if (S.form) return telaForm(); if (S.itemForm) return telaItemForm(S.itemForm); if (S.lid) return telaLoc(Loc.loc(S.lid));
    ({ agenda: telaAgenda, itens: telaItens, ajustes: telaAjustes })[S.tab]();
  }
  function dataBox(l) { var d = new Date(l.ini + "T12:00:00"), h = l.ini === Loc.hoje(); return '<span class="data' + (h ? " hj" : "") + '" aria-hidden="true"><span>' + ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][d.getDay()] + '</span><b>' + String(d.getDate()).padStart(2, "0") + '</b></span>'; }
  function etiqueta(l) {
    if (l.st === "retirado" && l.fim < Loc.hoje()) return '<span class="tag red">Atrasada</span>';
    if (l.st === "reservado" && l.ini === Loc.hoje()) return '<span class="tag amb">Retira hoje</span>';
    if (l.st === "retirado" && l.fim === Loc.hoje()) return '<span class="tag amb">Devolve hoje</span>';
    var s = ST[l.st]; return '<span class="tag ' + s[1] + '">' + s[0] + '</span>';
  }
  function linhaLoc(l) {
    var n = l.its.reduce(function (a, x) { return a + x.q; }, 0), f = Loc.saldo(l);
    return '<button type="button" class="item" data-ver="' + l.id + '">' + dataBox(l) + '<span class="tx"><b>' + esc(l.cli) + '</b><small>' + n + ' ' + (n === 1 ? "item" : "itens") + ' · até ' + Loc.dataCurta(l.fim) + (f > 0 && l.st !== "cancelado" ? ' · falta ' + rs(f) : '') + '</small></span>' + etiqueta(l) + '</button>';
  }

  /* ---------- Agenda ---------- */
  function telaAgenda() {
    var r = Loc.resumo(), at = Loc.atrasadas(), pr = Loc.proximas(), en = Loc.encerradas();
    app.innerHTML = '<section class="cards"><div class="num"><b>' + r.retiradas + '</b><span>retiradas hoje</span></div><div class="num"><b>' + r.devolucoes + '</b><span>devoluções hoje</span></div><div class="num ' + (r.receber > 0 ? "bad" : "") + '"><b>' + rs(r.receber).replace("R$ ", "R$ ") + '</b><span>a receber</span></div></section>' +
      '<div class="topo2"><h1>Locações</h1><button type="button" class="btn primary" data-novo>Nova locação</button></div>' +
      (at.length ? '<h2 class="sec bad">Devolução atrasada</h2>' + at.map(linhaLoc).join("") : "") +
      (pr.length ? '<h2 class="sec">Próximas</h2>' + pr.map(linhaLoc).join("") : (at.length ? "" : '<div class="vazio"><b>Nenhuma locação em aberto</b><p>Cadastre os itens e registre a primeira locação, ou veja com exemplos.</p><button type="button" class="btn" data-demo>Ver com exemplos</button></div>')) +
      (en.length ? '<h2 class="sec">Encerradas</h2>' + en.slice(0, S.ver ? 99 : 3).map(linhaLoc).join("") + (en.length > 3 && !S.ver ? '<button type="button" class="btn leve block" data-mais>Ver todas (' + en.length + ')</button>' : "") : "");
  }

  /* ---------- Nova locação ---------- */
  function telaForm() {
    var its = Loc.D().itens, h = Loc.hoje();
    if (!its.length) { app.innerHTML = '<div class="bar"><button type="button" class="btn" data-cancel>← Voltar</button></div><div class="vazio"><b>Cadastre os itens primeiro</b><p>Para registrar uma locação, o app precisa saber o que você aluga e quantos tem.</p><button type="button" class="btn primary" data-tab="itens">Ir para Itens</button></div>'; return; }
    app.innerHTML = '<form id="fLoc" novalidate autocomplete="off"><div class="bar"><button type="button" class="btn" data-cancel>← Cancelar</button></div>' +
      '<section class="bloco"><h2>Cliente</h2><label>Nome<input id="l-c" maxlength="80"></label><label>WhatsApp<input id="l-t" inputmode="tel" placeholder="(12) 99999-9999"></label><label>Endereço ou local do evento<input id="l-e" maxlength="120"></label></section>' +
      '<section class="bloco"><h2>Datas</h2><div class="dupla"><label>Retirada<input id="l-i" type="date" value="' + h + '"></label><label>Devolução<input id="l-f" type="date" value="' + Loc.addDias(h, 1) + '"></label></div></section>' +
      '<section class="bloco"><h2>Itens <small id="nd"></small></h2>' + its.map(function (i) { return '<div class="cota"><span class="tx"><b>' + esc(i.nome) + '</b><small>' + rs(i.preco) + ' por diária · <span data-disp="' + i.id + '"></span></small></span><input type="number" min="0" inputmode="numeric" value="0" data-q="' + i.id + '" aria-label="Quantidade de ' + esc(i.nome) + '"></div>'; }).join("") + '</section>' +
      '<section class="bloco"><div class="tot"><span>Total</span><b id="l-tot">R$ 0,00</b></div><label>Sinal recebido (R$)<input id="l-s" inputmode="decimal" placeholder="0,00"></label><label>Observações<textarea id="l-o" rows="2" maxlength="300" placeholder="Horário combinado, montagem, etc."></textarea></label></section>' +
      '<p class="erro" id="erro" role="alert"></p><button class="btn primary block" type="submit">Salvar locação</button></form>';
    atualiza();
  }
  function lerForm() { var ini = $("#l-i").value, fim = $("#l-f").value, its = $$("[data-q]").map(function (e) { return { id: e.dataset.q, q: Math.max(0, parseInt(e.value, 10) || 0) }; }); return { cli: $("#l-c").value, tel: $("#l-t").value, end: $("#l-e").value, obs: $("#l-o").value, ini: ini, fim: fim, its: its, sinal: $("#l-s").value }; }
  function atualiza() {
    var f = lerForm(), ok = Loc.valida(f.ini) && Loc.valida(f.fim) && f.fim >= f.ini;
    $("#nd").textContent = ok ? Loc.dias(f.ini, f.fim) + (Loc.dias(f.ini, f.fim) === 1 ? " diária" : " diárias") : "";
    $$("[data-disp]").forEach(function (s) { if (!ok) { s.textContent = "escolha as datas"; return; } var d = Loc.disp(s.dataset.disp, f.ini, f.fim), q = (f.its.find(function (x) { return x.id === s.dataset.disp; }) || {}).q || 0; s.textContent = d + " livre(s)"; s.className = q > d ? "off" : ""; });
    $("#l-tot").textContent = rs(ok ? Loc.total(f.its.filter(function (x) { return x.q > 0; }), f.ini, f.fim) : 0);
  }
  function salvarLoc() {
    var r = Loc.locAdd(lerForm()), erro = $("#erro");
    if (r.erro) { erro.textContent = r.erro; return; }
    S.form = null; S.lid = r.loc.id; S.tab = "agenda"; marca("agenda"); pinta(); window.scrollTo(0, 0); toast("Locação salva.");
  }

  /* ---------- Locação ---------- */
  function telaLoc(l) {
    if (!l) { S.lid = null; return pinta(); }
    var f = Loc.saldo(l), wc = Loc.linkConfirma(l), wd = Loc.linkDevolucao(l), ativa = Loc.ativa(l);
    app.innerHTML = '<div class="bar"><button type="button" class="btn" data-voltar>← Agenda</button></div>' +
      '<section class="bloco cab"><div class="topo2"><h1>' + esc(l.cli) + '</h1>' + etiqueta(l) + '</div><p>Retirada ' + Loc.dataCurta(l.ini) + ' · devolução ' + Loc.dataCurta(l.fim) + ' · ' + Loc.dias(l.ini, l.fim) + (Loc.dias(l.ini, l.fim) === 1 ? " diária" : " diárias") + '</p>' + (l.tel ? '<p>' + esc(Loc.maskFone(l.tel)) + '</p>' : '') + (l.end ? '<p>' + esc(l.end) + '</p>' : '') + '</section>' +
      '<section class="bloco"><h2>Itens</h2><ul class="its">' + l.its.map(function (x) { return '<li><span class="tx"><b>' + esc(x.n) + '</b><small>' + rs(x.p) + ' por diária</small></span><span class="q">' + x.q + '×</span></li>'; }).join("") + '</ul></section>' +
      '<section class="bloco"><h2>Pagamento</h2><div class="sb"><div><b>' + rs(l.total) + '</b><span>total</span></div><div><b>' + rs(l.pago) + '</b><span>já pago</span></div></div>' +
      (f > 0 && l.st !== "cancelado" ? '<form id="fPg" class="add" autocomplete="off"><input id="pg" inputmode="decimal" placeholder="Valor recebido (falta ' + rs(f) + ')" aria-label="Valor recebido"><button class="btn" type="submit">Receber</button></form>' : '<span class="tag ok">Quitado</span>') + '</section>' +
      (l.obs ? '<section class="bloco"><h2>Observações</h2><p>' + esc(l.obs) + '</p></section>' : '') +
      '<div class="acoes">' + (l.st === "reservado" ? '<button type="button" class="btn primary" data-st="retirado">Marcar como retirado</button>' : '') + (l.st === "retirado" ? '<button type="button" class="btn primary" data-st="devolvido">Marcar como devolvido</button>' : '') +
      (wc && ativa ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(wc) + '">Enviar confirmação no WhatsApp</a>' : '') + (wd && l.st === "retirado" ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(wd) + '">Lembrar devolução no WhatsApp</a>' : '') +
      (ativa ? '<button type="button" class="btn perigo" data-st="cancelado">Cancelar locação</button>' : '') + '<button type="button" class="btn leve perigo" data-excluir>Excluir registro</button></div>';
  }

  /* ---------- Itens ---------- */
  function telaItens() {
    var its = Loc.D().itens, h = Loc.hoje();
    app.innerHTML = '<div class="topo2"><h1>Itens</h1><button type="button" class="btn primary" data-novoi>Novo item</button></div>' +
      (its.length ? its.map(function (i) { var u = Loc.usando(i.id, h, h); return '<button type="button" class="item" data-edi="' + i.id + '"><span class="tx"><b>' + esc(i.nome) + '</b><small>' + rs(i.preco) + ' por diária · ' + i.qtd + ' no total</small></span><span class="tag ' + (u >= i.qtd ? "red" : u ? "amb" : "ok") + '">' + (u ? u + " em uso hoje" : "Livre") + '</span></button>'; }).join("") : '<div class="vazio"><b>Nenhum item cadastrado</b><p>Cadastre o que você aluga: mesas, cadeiras, brinquedos, som.</p><button type="button" class="btn" data-demo>Ver com exemplos</button></div>');
  }
  function telaItemForm(f) {
    var i = f.id ? Loc.item(f.id) : { nome: "", qtd: "", preco: "" };
    app.innerHTML = '<form id="fIt" novalidate autocomplete="off"><div class="bar"><button type="button" class="btn" data-cancel>← Cancelar</button></div><section class="bloco"><h2>' + (f.id ? "Editar item" : "Novo item") + '</h2><label>Nome<input id="i-n" maxlength="50" value="' + esc(i.nome) + '" placeholder="Ex.: Mesa plástica"></label><div class="dupla"><label>Quantidade que você tem<input id="i-q" inputmode="numeric" value="' + esc(i.qtd) + '"></label><label>Preço por diária (R$)<input id="i-p" inputmode="decimal" value="' + (i.preco === "" ? "" : String(i.preco).replace(".", ",")) + '"></label></div></section><p class="erro" id="erro" role="alert"></p><button class="btn primary block" type="submit">Salvar</button>' + (f.id ? '<button type="button" class="btn perigo block" data-deli>Excluir item</button>' : '') + '</form>';
  }

  /* ---------- Ajustes ---------- */
  function telaAjustes() {
    var c = Loc.D().cfg;
    app.innerHTML = '<section class="bloco"><h2>Seus dados</h2><form id="fCfg" autocomplete="off"><label>Nome do negócio<input id="c-n" value="' + esc(c.nome) + '" placeholder="Ex.: Festa & Cia Locações"></label><label>WhatsApp<input id="c-t" inputmode="tel" value="' + esc(Loc.maskFone(c.tel)) + '" placeholder="(12) 99999-9999"></label><button class="btn primary block" type="submit">Salvar</button></form></section>' +
      '<section class="bloco"><h2>Dados</h2><div class="grupo"><button type="button" class="btn" data-demo>Carregar exemplos</button><button type="button" class="btn" data-exp>Baixar cópia</button><label class="btn" tabindex="0">Restaurar cópia<input type="file" id="imp" accept="application/json" hidden></label></div><p class="dica">Os dados ficam só neste aparelho. Baixe uma cópia de vez em quando. O app confere a disponibilidade pelos itens e datas cadastrados; o pagamento é só um registro, ele não cobra nem confirma Pix.</p></section>';
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button, a"); if (!b || b.disabled) return; var d = b.dataset, l = S.lid && Loc.loc(S.lid);
    if (d.tab) return ir(d.tab);
    if (d.novo !== undefined) { S.form = {}; pinta(); return window.scrollTo(0, 0); }
    if (d.cancel !== undefined) { S.form = null; S.itemForm = null; return pinta(); }
    if (d.ver) { S.lid = d.ver; pinta(); return window.scrollTo(0, 0); }
    if (d.voltar !== undefined) { S.lid = null; return pinta(); }
    if (d.mais !== undefined) { S.ver = true; return pinta(); }
    if (d.st) { if (d.st === "cancelado" && !confirm("Cancelar esta locação? Os itens voltam a ficar disponíveis.")) return; Loc.status(S.lid, d.st); pinta(); return toast(d.st === "retirado" ? "Retirada registrada." : d.st === "devolvido" ? "Devolução registrada." : "Locação cancelada."); }
    if (d.excluir !== undefined) { if (confirm("Excluir o registro de " + l.cli + "? Não dá para desfazer.")) { Loc.locDel(S.lid); S.lid = null; pinta(); toast("Registro excluído."); } return; }
    if (d.novoi !== undefined) { S.itemForm = {}; pinta(); return window.scrollTo(0, 0); }
    if (d.edi) { S.itemForm = { id: d.edi }; pinta(); return window.scrollTo(0, 0); }
    if (d.deli !== undefined) { if (!Loc.itemDel(S.itemForm.id)) return toast("Esse item está em uma locação em aberto. Conclua ou cancele antes."); S.itemForm = null; pinta(); return toast("Item excluído."); }
    if (d.demo !== undefined) { Loc.demo(); toast("Exemplos carregados."); S.tab = "agenda"; marca("agenda"); return pinta(); }
    if (d.exp !== undefined) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([Loc.exportar()], { type: "application/json" })); a.download = "locacao-facil-copia.json"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, id = f.id;
    if (id === "fLoc") salvarLoc();
    else if (id === "fPg") { if (Loc.receber(S.lid, $("#pg").value)) { pinta(); toast("Pagamento registrado."); } else { toast("Digite um valor válido."); $("#pg").focus(); } }
    else if (id === "fIt") { var d = { nome: $("#i-n").value, qtd: $("#i-q").value, preco: $("#i-p").value }, ok = S.itemForm.id ? Loc.itemUpd(S.itemForm.id, d) : Loc.itemAdd(d); if (!ok) { $("#erro").textContent = "Informe o nome e uma quantidade maior que zero."; return; } S.itemForm = null; pinta(); toast("Item salvo."); }
    else if (id === "fCfg") { var c = Loc.D().cfg; c.nome = $("#c-n").value.trim(); c.tel = Loc.dig($("#c-t").value); Loc.salvar(); pinta(); toast("Salvo."); }
  });
  document.addEventListener("input", function (e) { var t = e.target; if (t.id === "l-t" || t.id === "c-t") t.value = Loc.maskFone(t.value); if (t.id === "l-i" || t.id === "l-f" || t.dataset.q !== undefined || t.id === "l-s") { if ($("#l-tot")) atualiza(); } });
  document.addEventListener("change", function (e) { var t = e.target; if ((t.id === "l-i" || t.id === "l-f") && $("#l-tot")) { if (t.id === "l-i" && $("#l-f").value < t.value) $("#l-f").value = t.value; atualiza(); } if (t.id === "imp" && t.files[0]) { var r = new FileReader(); r.onload = function () { try { Loc.importar(r.result); toast("Cópia restaurada."); pinta(); } catch (err) { toast("Arquivo inválido."); } }; r.readAsText(t.files[0]); } });
  ir("agenda");
})();
