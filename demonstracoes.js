const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const moedaCompacta = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 2 });
const inteiro = new Intl.NumberFormat("pt-BR");
const percentual = new Intl.NumberFormat("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const mes = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

const heroMetricas = document.querySelector("[data-hero-metrics]");
const heroGrafico = document.querySelector("[data-hero-chart]");
if (heroMetricas && heroGrafico && typeof dadosDemonstracoes !== "undefined" && dadosDemonstracoes.vendas && dadosDemonstracoes.vendas["2025"]) {
  const resumo = dadosDemonstracoes.vendas["2025"];
  const serie2025 = Object.entries(dadosDemonstracoes.vendas).filter(([periodo]) => periodo.startsWith("2025-"));
  const pico = serie2025.length ? Math.max(...serie2025.map(([, valores]) => valores[0])) : 0;
  const maximo = Math.max(1, pico);

  heroMetricas.innerHTML = `
    <div><span>Faturamento líquido (2025)</span><strong>${moedaCompacta.format(resumo[0] / 100)}</strong></div>
    <div><span>Pedidos concluídos (2025)</span><strong>${inteiro.format(resumo[1])}</strong></div>
  `;

  const barras = serie2025.map(([periodo, valores]) => {
    const rotulo = mes.format(new Date(periodo + "-01T00:00:00Z")).replace(".", "");
    const altura = Math.max(12, Math.round(100 * valores[0] / maximo));
    const destaque = valores[0] === pico && pico > 0 ? ' class="is-peak"' : "";
    return `<span${destaque} style="--h:${altura}%" title="${rotulo}/2025: ${moeda.format(valores[0] / 100)}"></span>`;
  }).join("");

  heroGrafico.innerHTML = `
    <div class="panel-bars">${barras}</div>
    <div class="panel-axis"><span>Jan</span><span>Mar</span><span>Mai</span><span>Jul</span><span>Set</span><span>Nov</span></div>
  `;
}

for (const painel of document.querySelectorAll("[data-demo]")) {
  const tipo = painel.dataset.demo;
  const dados = typeof dadosDemonstracoes !== "undefined" ? dadosDemonstracoes[tipo] : null;
  if (!dados) continue;

  const cliente = tipo === "clientes";
  const entregas = tipo === "entregas";
  const ano = painel.querySelector("[data-year]");
  const indicador = painel.querySelector("[data-metric]");
  const saida = painel.querySelector("[data-output]");

  const rotulos = entregas
    ? ["Pontualidade (OTD %)", "Entregas realizadas", "Custo de entregas"]
    : ["Faturamento líquido", "Pedidos concluídos", "Compradores"];

  for (const periodo of Object.keys(dados).filter(chave => chave.length === 4).reverse()) {
    ano.add(new Option(periodo, periodo));
  }

  const opcoes = entregas ? rotulos : rotulos.slice(0, cliente ? 3 : 2);
  opcoes.forEach((rotulo, indice) => {
    indicador.add(new Option(rotulo, String(indice)));
  });
  if (cliente) {
    indicador.value = "2";
  }

  function valorMensal(valores, indice) {
    if (entregas) {
      if (indice === 0) return valores[1] ? valores[2] / valores[1] : 0;
      if (indice === 1) return valores[1];
      return valores[0];
    }
    return valores[indice];
  }

  function formatar(valor, indice) {
    if (entregas) {
      if (indice === 0) return percentual.format(valor);
      if (indice === 1) return inteiro.format(valor);
      return moeda.format(valor / 100);
    }
    return indice === 0 ? moeda.format(valor / 100) : inteiro.format(valor);
  }

  function atualizar() {
    const indice = Number(indicador.value);
    const totais = dados[ano.value];
    const serie = Object.entries(dados).filter(([periodo]) => periodo.startsWith(ano.value + "-"));
    const valoresSerie = serie.map(([, valores]) => valorMensal(valores, indice));
    const pico = valoresSerie.length ? Math.max(...valoresSerie) : 0;
    const escala = entregas && indice === 0 ? 1 : Math.max(1, pico);

    const linhas = serie.map(([periodo], pos) => {
      const valor = valoresSerie[pos];
      const rotulo = mes.format(new Date(periodo + "-01T00:00:00Z")).replace(".", "");
      const destaque = valor === pico && pico > 0 ? ' class="is-peak"' : "";
      const largura = Math.min(100, 100 * valor / escala).toFixed(2);
      return `<tr${destaque}><th scope="row">${rotulo}</th><td><div class="demo-track" aria-hidden="true"><div class="demo-bar" style="--tamanho:${largura}%"></div></div></td><td>${formatar(valor, indice)}</td></tr>`;
    }).join("");

    const kpis = entregas
      ? [
          ["Entregas realizadas", inteiro.format(totais[1])],
          ["Pontualidade (OTD)", totais[1] ? percentual.format(totais[2] / totais[1]) : "—"],
          ["Custo médio / entrega", totais[1] ? moeda.format(totais[0] / 100 / totais[1]) : "—"],
        ]
      : [
          [rotulos[0], formatar(totais[0], 0)],
          [rotulos[cliente ? 2 : 1], formatar(totais[cliente ? 2 : 1], cliente ? 2 : 1)],
          ["Ticket médio", totais[1] ? moeda.format(totais[0] / 100 / totais[1]) : "—"],
        ];

    saida.innerHTML = `
      <dl class="demo-kpis">${kpis.map(([rotulo, valor]) => `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>`).join("")}</dl>
      <table class="demo-series">
        <caption>${rotulos[indice]} por mês em ${ano.value}</caption>
        <tbody>${linhas}</tbody>
      </table>`;
  }

  ano.addEventListener("change", atualizar);
  indicador.addEventListener("change", atualizar);
  atualizar();
  painel.hidden = false;
}
