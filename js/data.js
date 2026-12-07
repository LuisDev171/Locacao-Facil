/* Locação Fácil | dados e regras (salvos no navegador). */
var Loc = (function () {
  var K = "locacao-facil-v1", D, DIA = 86400000;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function novo() { return { cfg: { nome: "", tel: "" }, itens: [], locs: [] }; }
  function carregar() { try { var x = JSON.parse(localStorage.getItem(K)); if (x && x.cfg && Array.isArray(x.itens) && Array.isArray(x.locs)) return x; } catch (e) {} return novo(); }
  function salvar() { try { localStorage.setItem(K, JSON.stringify(D)); return true; } catch (e) { return false; } }
  D = carregar();
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(ts) { var d = new Date(ts); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(Date.now()); }
  function dt(s) { return new Date(s + "T12:00:00"); }
  function addDias(s, n) { return iso(dt(s).getTime() + n * DIA); }
  function dias(a, b) { return Math.round((dt(b) - dt(a)) / DIA) + 1; }
  var SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  function dataCurta(s) { var d = dt(s); return SEM[d.getDay()] + " " + pad(d.getDate()) + "/" + pad(d.getMonth() + 1); }
  function valida(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && iso(dt(s)) === s; }
  function dig(t) { return String(t || "").replace(/\D/g, ""); }
  function maskFone(v) { var d = dig(v).slice(0, 11), o = ""; if (d.length > 0) o = "(" + d.slice(0, 2); if (d.length >= 3) o += ") " + d.slice(2, d.length > 10 ? 7 : 6); var c = d.length > 10 ? 7 : 6; if (d.length > c) o += "-" + d.slice(c); return o; }
  function num(v) { var t = String(v == null ? "" : v).trim(); if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", "."); var n = parseFloat(t); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; }
  function rs(v) { return "R$ " + (Math.round(v * 100) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function item(id) { return D.itens.find(function (i) { return i.id === id; }); }
  function loc(id) { return D.locs.find(function (l) { return l.id === id; }); }
  function ativa(l) { return l.st === "reservado" || l.st === "retirado"; }
  function fimEf(l) { return l.st === "retirado" && l.fim < hoje() ? hoje() : l.fim; }
  function usando(id, ini, fim, ign) { var n = 0; D.locs.forEach(function (l) { if (!ativa(l) || l.id === ign) return; if (l.ini <= fim && ini <= fimEf(l)) l.its.forEach(function (x) { if (x.id === id) n += x.q; }); }); return n; }
  function disp(id, ini, fim, ign) { var i = item(id); return i ? Math.max(0, i.qtd - usando(id, ini, fim, ign)) : 0; }
  function total(its, ini, fim) { var n = valida(ini) && valida(fim) && fim >= ini ? dias(ini, fim) : 1, s = 0; its.forEach(function (x) { var i = item(x.id); if (i) s += x.q * i.preco; }); return Math.round(s * n * 100) / 100; }
  function saldo(l) { return Math.max(0, Math.round((l.total - l.pago) * 100) / 100); }

  function itemAdd(d) { var n = String(d.nome || "").trim(), q = parseInt(d.qtd, 10), p = num(d.preco); if (n.length < 2 || !(q > 0) || q > 9999) return null; var i = { id: uid(), nome: n, qtd: q, preco: p }; D.itens.push(i); salvar(); return i; }
  function itemUpd(id, d) { var i = item(id), n = String(d.nome || "").trim(), q = parseInt(d.qtd, 10); if (!i || n.length < 2 || !(q > 0)) return false; i.nome = n; i.qtd = q; i.preco = num(d.preco); salvar(); return true; }
  function itemEmUso(id) { return D.locs.some(function (l) { return ativa(l) && l.its.some(function (x) { return x.id === id; }); }); }
  function itemDel(id) { if (itemEmUso(id)) return false; D.itens = D.itens.filter(function (i) { return i.id !== id; }); salvar(); return true; }
  function locAdd(d) {
    var cli = String(d.cli || "").trim(), its = (d.its || []).filter(function (x) { return x.q > 0; });
    if (cli.length < 2) return { erro: "Digite o nome do cliente." };
    if (!valida(d.ini) || !valida(d.fim)) return { erro: "Escolha as datas de retirada e devolução." };
    if (d.fim < d.ini) return { erro: "A devolução não pode ser antes da retirada." };
    if (!its.length) return { erro: "Escolha ao menos um item." };
    for (var k = 0; k < its.length; k++) { var x = its[k], i = item(x.id), dp = disp(x.id, d.ini, d.fim); if (!i) return { erro: "Item não encontrado." }; if (x.q > dp) return { erro: dp === 0 ? i.nome + ": nenhum disponível nessas datas." : i.nome + ": só " + dp + " disponível(is) nessas datas." }; }
    var t = total(its, d.ini, d.fim), sinal = num(d.sinal); if (sinal > t) return { erro: "O sinal não pode ser maior que o total (" + rs(t) + ")." };
    var l = { id: uid(), cli: cli, tel: dig(d.tel), end: String(d.end || "").trim(), obs: String(d.obs || "").trim(), ini: d.ini, fim: d.fim, its: its.map(function (x) { return { id: x.id, q: x.q, n: item(x.id).nome, p: item(x.id).preco }; }), total: t, pago: sinal, st: "reservado", ts: Date.now() };
    D.locs.push(l); if (!salvar()) { D.locs.pop(); return { erro: "Não foi possível salvar: o espaço do navegador acabou. Baixe uma cópia em Ajustes." }; } return { loc: l };
  }
  function status(id, st) { var l = loc(id); if (!l) return; l.st = st; if (st === "devolvido" && l.pago < l.total) l.pend = true; salvar(); }
  function receber(id, v) { var l = loc(id), n = num(v); if (!l || !(n > 0)) return false; l.pago = Math.min(l.total, Math.round((l.pago + n) * 100) / 100); salvar(); return true; }
  function locDel(id) { D.locs = D.locs.filter(function (l) { return l.id !== id; }); salvar(); }
  function atrasadas() { return D.locs.filter(function (l) { return l.st === "retirado" && l.fim < hoje(); }); }
  function proximas() { return D.locs.filter(function (l) { return ativa(l) && !(l.st === "retirado" && l.fim < hoje()); }).sort(function (a, b) { return a.ini < b.ini ? -1 : a.ini > b.ini ? 1 : a.fim < b.fim ? -1 : 1; }); }
  function encerradas() { return D.locs.filter(function (l) { return !ativa(l); }).sort(function (a, b) { return b.ts - a.ts; }); }
  function aReceber() { var s = 0; D.locs.forEach(function (l) { if (l.st !== "cancelado") s += saldo(l); }); return Math.round(s * 100) / 100; }
  function resumo() { var h = hoje(); return { retiradas: D.locs.filter(function (l) { return l.st === "reservado" && l.ini === h; }).length, devolucoes: D.locs.filter(function (l) { return l.st === "retirado" && l.fim === h; }).length, atrasadas: atrasadas().length, receber: aReceber() }; }
  function wa(l, t) { var n = dig(l.tel); if (!n) return ""; if (n.length <= 11) n = "55" + n; return "https://wa.me/" + n + "?text=" + encodeURIComponent(t); }
  function itensTxt(l) { return l.its.map(function (x) { return "• " + x.q + "x " + x.n; }).join("\n"); }
  function textoConfirma(l) { return "Olá, " + l.cli.split(" ")[0] + "! Sua reserva está confirmada ✅\n\n" + itensTxt(l) + "\n\nRetirada: " + dataCurta(l.ini) + "\nDevolução: " + dataCurta(l.fim) + (l.end ? "\nLocal: " + l.end : "") + "\n\nTotal: " + rs(l.total) + "\nPago: " + rs(l.pago) + "\nFalta pagar: " + rs(saldo(l)) + "\n\n" + (D.cfg.nome || "Obrigado!"); }
  function textoDevolucao(l) { return "Oi, " + l.cli.split(" ")[0] + "! Passando para lembrar da devolução dos itens (" + dataCurta(l.fim) + "). " + (saldo(l) > 0 ? "Ainda falta " + rs(saldo(l)) + ". " : "") + "Me avisa o horário para combinarmos. " + (D.cfg.nome || ""); }
  function linkConfirma(l) { return wa(l, textoConfirma(l)); }
  function linkDevolucao(l) { return wa(l, textoDevolucao(l)); }
  function demo() {
    D.cfg.nome = D.cfg.nome || "Festa & Cia Locações"; D.cfg.tel = D.cfg.tel || "12992498702";
    var h = hoje(), I = {};
    [["Mesa plástica", 30, 5], ["Cadeira", 120, 1.5], ["Pula-pula", 2, 150], ["Toalha branca", 40, 8], ["Caixa de som", 3, 120], ["Tenda 3x3", 4, 90]].forEach(function (x) { I[x[0]] = itemAdd({ nome: x[0], qtd: x[1], preco: x[2] }); });
    function L(cli, tel, a, b, its, sinal, st, end) { var r = locAdd({ cli: cli, tel: tel, ini: addDias(h, a), fim: addDias(h, b), its: its.map(function (x) { return { id: I[x[0]].id, q: x[1] }; }), sinal: sinal, end: end }); if (r.loc) { r.loc.st = st || "reservado"; } return r.loc; }
    L("Patrícia Lima", "12991110011", -2, -1, [["Mesa plástica", 10], ["Cadeira", 40]], 0, "retirado", "Rua das Acácias, 120");
    L("Marcos Teixeira", "12991110012", 0, 1, [["Pula-pula", 1], ["Caixa de som", 1]], 100, "reservado", "Sítio Boa Vista");
    L("Aline Duarte", "12991110013", 2, 3, [["Mesa plástica", 15], ["Cadeira", 60], ["Toalha branca", 15]], 150, "reservado", "Salão Paroquial");
    L("Carlos Meireles", "12991110014", 5, 5, [["Tenda 3x3", 2], ["Cadeira", 50]], 0, "reservado", "Praça do bairro");
    var o = L("Renata Gomes", "12991110015", -10, -9, [["Mesa plástica", 8], ["Toalha branca", 8]], 0, "devolvido"); if (o) o.pago = o.total;
    salvar();
  }
  return { D: function () { return D; }, salvar: salvar, esc: esc, iso: iso, hoje: hoje, addDias: addDias, dias: dias, dataCurta: dataCurta, valida: valida, dig: dig, maskFone: maskFone, num: num, rs: rs, item: item, loc: loc, ativa: ativa, usando: usando, disp: disp, total: total, saldo: saldo, itemAdd: itemAdd, itemUpd: itemUpd, itemEmUso: itemEmUso, itemDel: itemDel, locAdd: locAdd, status: status, receber: receber, locDel: locDel, atrasadas: atrasadas, proximas: proximas, encerradas: encerradas, aReceber: aReceber, resumo: resumo, textoConfirma: textoConfirma, linkConfirma: linkConfirma, linkDevolucao: linkDevolucao, demo: demo,
    exportar: function () { return JSON.stringify(D); },
    importar: function (t) { var x = JSON.parse(t); if (!x || !x.cfg || !Array.isArray(x.itens) || !Array.isArray(x.locs)) throw new Error("arquivo inválido"); D = x; salvar(); } };
})();
