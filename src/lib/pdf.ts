import type { jsPDF } from "jspdf";

export type ImagemCarregada = {
  dataUrl: string;
  tipo: "JPEG" | "PNG";
  larguraOriginal: number;
  alturaOriginal: number;
};

const ALTURA_MAXIMA_IMAGEM = 100; // mm

const MARGEM = 15;
const AZUL: [number, number, number] = [31, 65, 187];
const CINZA: [number, number, number] = [110, 110, 110];
const CINZA_CLARO: [number, number, number] = [238, 240, 245];
const LINHA: [number, number, number] = [215, 218, 225];

const ROTULO_STATUS: Record<string, string> = {
  PENDENTE: "Pendente",
  EM_ANDAMENTO: "Em Andamento",
  RESOLVIDO: "Resolvido",
};

const dataBr = (v?: string | null) => {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const blobParaDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = reject;
    leitor.readAsDataURL(blob);
  });

/** Le as dimensoes reais (em pixels) de uma imagem a partir do data URL. */
function obterDimensoesImagem(
  dataUrl: string,
): Promise<{ largura: number; altura: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({ largura: img.naturalWidth, altura: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

/** Calcula o tamanho no PDF mantendo a proporcao, respeitando largura e altura maximas. */
function calcularDimensoesPdf(
  larguraOriginal: number,
  alturaOriginal: number,
  larguraMaxima: number,
  alturaMaxima: number,
): { largura: number; altura: number } {
  const proporcao = larguraOriginal / alturaOriginal;
  let largura = larguraMaxima;
  let altura = largura / proporcao;

  if (altura > alturaMaxima) {
    altura = alturaMaxima;
    largura = altura * proporcao;
  }

  return { largura, altura };
}

/**
 * Busca uma imagem e devolve base64. Cruzar a API ou os assets do painel
 * funciona porque o backend ja tem CORS liberado e o logo e mesma origem.
 * Qualquer falha devolve null: o PDF sai sem a foto em vez de quebrar.
 */
export async function carregarImagem(
  url: string,
  _token?: string | null,
): Promise<ImagemCarregada | null> {
  try {
    // Com cookies HttpOnly (withCredentials), o access token viaja via cookie
    // e nao precisa mais de header Authorization manual.
    const resp = await fetch(url, { credentials: "include" });
    if (!resp.ok) return null;
    const blob = await resp.blob();
    if (!blob.type.startsWith("image/")) return null;
    const tipo = blob.type.includes("png") ? "PNG" : "JPEG";
    const dataUrl = await blobParaDataUrl(blob);
    const dimensoes = await obterDimensoesImagem(dataUrl);
    if (!dimensoes) return null;
    return {
      dataUrl,
      tipo,
      larguraOriginal: dimensoes.largura,
      alturaOriginal: dimensoes.altura,
    };
  } catch {
    return null;
  }
}

/**
 * Envolve o jsPDF para padronizar cabecalho, quebras de pagina e rodape.
 *
 * A classe e criada a partir de `criarRelatorio`, que carrega a biblioteca
 * por import dinamico. O jspdf e pesado (ele tambem arrasta html2canvas), e
 * a maioria dos acessos so abre o painel, entao ele fica num chunk separado
 * e so baixa quando alguem realmente gera um PDF.
 */
class Relatorio {
  readonly doc: jsPDF;
  private readonly nomeArquivo: string;
  y = MARGEM;

  constructor(doc: jsPDF, titulo: string, cidade: string, nomeArquivo: string) {
    this.doc = doc;
    this.nomeArquivo = nomeArquivo;

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(15);
    this.doc.setTextColor(...AZUL);
    this.doc.text("Eu Amo Eu Cuido", MARGEM, this.y);

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(10);
    this.doc.setTextColor(...CINZA);
    this.doc.text(cidade, MARGEM, this.y + 6);

    this.y += 13;
    this.doc.setDrawColor(...LINHA);
    this.doc.setLineWidth(0.3);
    this.doc.line(MARGEM, this.y, MARGEM + this.larguraUtil, this.y);
    this.y += 8;

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(13);
    this.doc.setTextColor(30, 30, 30);
    this.doc.text(titulo, MARGEM, this.y);
    this.y += 7;
  }

  get larguraUtil() {
    return this.doc.internal.pageSize.getWidth() - MARGEM * 2;
  }

  get limiteVertical() {
    return this.doc.internal.pageSize.getHeight() - 24;
  }

  /** Garante espaco vertical; quebra a pagina se nao couber. */
  garantirEspaco(altura: number) {
    if (this.y + altura > this.limiteVertical) {
      this.doc.addPage();
      this.y = MARGEM;
    }
  }

  textoRotulado(
    rotulo: string,
    valor: string | null | undefined,
    options?: { itas?: boolean },
  ) {
    this.garantirEspaco(7);
    if (rotulo) {
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...CINZA);
      this.doc.text(rotulo.toUpperCase(), MARGEM, this.y);
      this.y += 5;
    }

    this.doc.setFont("helvetica", options?.itas ? "italic" : "normal");
    this.doc.setFontSize(10.5);
    this.doc.setTextColor(35, 35, 35);
    const linhas = this.doc.splitTextToSize(
      valor?.trim() || "Nao informado.",
      this.larguraUtil,
    );
    this.doc.text(linhas, MARGEM, this.y);
    this.y += linhas.length * 5 + 4;
  }

  blocoTitulo(titulo: string) {
    this.garantirEspaco(14);
    this.y += 2;
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(10);
    this.doc.setTextColor(...AZUL);
    this.doc.text(titulo.toUpperCase(), MARGEM, this.y);
    this.y += 2.5;
    this.doc.setDrawColor(...AZUL);
    this.doc.setLineWidth(0.4);
    this.doc.line(MARGEM, this.y, MARGEM + this.larguraUtil, this.y);
    this.y += 6;
  }

  /** Linha divisoria fina, para separar blocos. */
  separador() {
    this.garantirEspaco(8);
    this.doc.setDrawColor(...LINHA);
    this.doc.setLineWidth(0.3);
    this.doc.line(MARGEM, this.y, MARGEM + this.larguraUtil, this.y);
    this.y += 5;
  }

  /** Linha de assinatura, no fim do protocolo. */
  campoAssinatura() {
    const base = this.doc.internal.pageSize.getHeight() - 30;
    this.garantirEspaco(20);
    this.doc.setDrawColor(...LINHA);
    this.doc.setLineWidth(0.3);
    this.doc.line(MARGEM, base - 10, MARGEM + 70, base - 10);
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8);
    this.doc.setTextColor(...CINZA);
    this.doc.text("Assinatura do responsavel", MARGEM, base - 6);
  }

  /** Desenha o rodape em todas as paginas e baixa o arquivo. */
  fechar() {
    const total = this.doc.getNumberOfPages();
    const alturaPagina = this.doc.internal.pageSize.getHeight();
    for (let p = 1; p <= total; p++) {
      this.doc.setPage(p);
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(8);
      this.doc.setTextColor(...CINZA);
      this.doc.text(
        `Emitido em ${new Date().toLocaleString("pt-BR")}`,
        MARGEM,
        alturaPagina - 10,
      );
      this.doc.text(
        `Pagina ${p} de ${total}`,
        MARGEM + this.larguraUtil,
        alturaPagina - 10,
        {
          align: "right",
        },
      );
    }
    this.doc.save(this.nomeArquivo);
  }
}

/** Carrega a biblioteca e ja monta o cabecalho do documento. */
async function criarRelatorio(
  titulo: string,
  cidade: string,
  nomeArquivo: string,
): Promise<Relatorio> {
  const { jsPDF } = await import("jspdf");
  return new Relatorio(
    new jsPDF({ unit: "mm", format: "a4" }),
    titulo,
    cidade,
    nomeArquivo,
  );
}

// ---------------------------------------------------------------------------
// Tipos compartilhados
// ---------------------------------------------------------------------------

export type ChamadoRelatorio = {
  id: number;
  protocolo?: string | null;
  dataCriacao?: string | null;
  status?: string | null;
  categoria?: string | null;
  localizacao?: string | null;
  observacao?: string | null;
  resposta?: string | null;
  urlImagem?: string | null;
  urlImagemResolvida?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  cidadao?: { nome?: string | null; telefone?: string | null } | null;
};

const hojeIso = () => new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// 1) Protocolo / solicitacao unica
// ---------------------------------------------------------------------------

export async function gerarProtocolo(
  chamado: ChamadoRelatorio,
  cidade: string,
  apiUrl: string,
  token?: string | null,
) {
  const r = await criarRelatorio(
    "Protocolo de Solicitacao",
    cidade,
    `protocolo-${chamado.protocolo || chamado.id}.pdf`,
  );

  r.textoRotulado("Protocolo", chamado.protocolo || `#${chamado.id}`);
  r.textoRotulado("Abertura", dataBr(chamado.dataCriacao));
  r.textoRotulado(
    "Situacao",
    ROTULO_STATUS[chamado.status || ""] || chamado.status,
  );
  r.textoRotulado("Setor / Categoria", chamado.categoria);
  r.textoRotulado("Localizacao informada", chamado.localizacao);
  if (chamado.latitude && chamado.longitude) {
    r.textoRotulado("Coordenadas", `${chamado.latitude}, ${chamado.longitude}`);
  }
  r.separador();
  r.textoRotulado("Cidadao", chamado.cidadao?.nome);
  r.textoRotulado("Contato", chamado.cidadao?.telefone);

  r.blocoTitulo("Descricao do cidadao");
  r.textoRotulado("", chamado.observacao, { itas: true });

  if (chamado.resposta?.trim()) {
    r.blocoTitulo("Resposta oficial");
    r.textoRotulado("", chamado.resposta);
  }

  if (chamado.urlImagem) {
    r.blocoTitulo("Registro fotografico");
    // Passa pela API: o bucket S3 pode nao ter CORS, e sem CORS o navegador
    // nao consegue ler os bytes da foto para embutir no PDF.
    const img = await carregarImagem(
      `${apiUrl}/api/solicitacoes/${chamado.id}/imagem-original`,
      token,
    );
    if (img) {
      const dims = calcularDimensoesPdf(
        img.larguraOriginal,
        img.alturaOriginal,
        r.larguraUtil,
        ALTURA_MAXIMA_IMAGEM,
      );
      r.garantirEspaco(dims.altura + 4);
      try {
        const x = MARGEM + (r.larguraUtil - dims.largura) / 2;
        r.doc.addImage(
          img.dataUrl,
          img.tipo,
          x,
          r.y,
          dims.largura,
          dims.altura,
          undefined,
          "FAST",
        );
        r.y += dims.altura + 4;
      } catch {
        r.textoRotulado("Imagem", "Formato nao suportado, foto omitida.");
      }
    } else {
      r.textoRotulado(
        "Imagem",
        "Nao foi possivel incluir a foto neste documento.",
      );
    }
  }

  if (chamado.urlImagemResolvida) {
    r.blocoTitulo("Registro fotografico da resolucao");
    const img = await carregarImagem(
      `${apiUrl}/api/solicitacoes/${chamado.id}/imagem-resolucao`,
      token,
    );
    if (img) {
      const dims = calcularDimensoesPdf(
        img.larguraOriginal,
        img.alturaOriginal,
        r.larguraUtil,
        ALTURA_MAXIMA_IMAGEM,
      );
      r.garantirEspaco(dims.altura + 4);
      try {
        const x = MARGEM + (r.larguraUtil - dims.largura) / 2;
        r.doc.addImage(
          img.dataUrl,
          img.tipo,
          x,
          r.y,
          dims.largura,
          dims.altura,
          undefined,
          "FAST",
        );
        r.y += dims.altura + 4;
      } catch {
        r.textoRotulado("Imagem", "Formato nao suportado, foto omitida.");
      }
    } else {
      r.textoRotulado(
        "Imagem",
        "Nao foi possivel incluir a foto da resolucao neste documento.",
      );
    }
  }

  r.campoAssinatura();
  r.fechar();
}

// ---------------------------------------------------------------------------
// 2) Relatorio de varias solicitacoes
// ---------------------------------------------------------------------------

const COLUNAS_LOTE: {
  titulo: string;
  largura: number;
  chave: (c: ChamadoRelatorio) => string;
}[] = [
  { titulo: "Protocolo", largura: 30, chave: (c) => c.protocolo || `#${c.id}` },
  { titulo: "Abertura", largura: 26, chave: (c) => dataBr(c.dataCriacao) },
  { titulo: "Setor", largura: 38, chave: (c) => c.categoria || "-" },
  {
    titulo: "Situacao",
    largura: 30,
    chave: (c) => ROTULO_STATUS[c.status || ""] || c.status || "-",
  },
  { titulo: "Cidadao", largura: 46, chave: (c) => c.cidadao?.nome || "-" },
];

export async function gerarRelatorioLote(
  itens: ChamadoRelatorio[],
  cidade: string,
  descricaoFiltros: string,
  truncado: boolean,
  incluirImagens = false,
  token?: string | null,
  apiUrl?: string,
) {
  const r = await criarRelatorio(
    "Relatorio de Solicitacoes",
    cidade,
    `relatorio-solicitacoes-${hojeIso()}.pdf`,
  );

  r.textoRotulado("Periodo e filtros", descricaoFiltros);
  r.textoRotulado("Solicitacoes neste documento", String(itens.length));
  if (truncado) {
    r.textoRotulado(
      "Aviso",
      "O resultado foi limitado para proteger o servidor. Refine o periodo para ver todas.",
    );
  }

  if (itens.length === 0) {
    r.textoRotulado(
      "",
      "Nenhuma solicitacao encontrada no periodo e nos filtros selecionados.",
    );
    r.fechar();
    return;
  }

  r.y += 2;
  const desenharCabecalho = () => {
    r.garantirEspaco(12);
    r.doc.setFillColor(...CINZA_CLARO);
    r.doc.rect(MARGEM, r.y, r.larguraUtil, 8, "F");
    r.doc.setFont("helvetica", "bold");
    r.doc.setFontSize(8.5);
    r.doc.setTextColor(60, 60, 60);
    let x = MARGEM + 2;
    for (const col of COLUNAS_LOTE) {
      r.doc.text(col.titulo.toUpperCase(), x, r.y + 5.2);
      x += col.largura;
    }
    r.y += 8;
  };

  desenharCabecalho();

  itens.forEach((item, indice) => {
    r.garantirEspaco(8);
    if (indice % 2 === 1) {
      r.doc.setFillColor(250, 250, 252);
      r.doc.rect(MARGEM, r.y, r.larguraUtil, 7, "F");
    }
    r.doc.setFont("helvetica", "normal");
    r.doc.setFontSize(8.5);
    r.doc.setTextColor(45, 45, 45);
    let x = MARGEM + 2;
    for (const col of COLUNAS_LOTE) {
      const texto =
        r.doc.splitTextToSize(col.chave(item), col.largura - 3)[0] || "";
      r.doc.text(texto, x, r.y + 4.6);
      x += col.largura;
    }
    r.y += 7;
  });

  if (incluirImagens && apiUrl && token) {
    for (const item of itens.slice(0, 50)) {
      r.doc.addPage();
      r.y = MARGEM;
      r.blocoTitulo(`Solicitacao ${item.protocolo || "#" + item.id}`);
      r.textoRotulado("Setor", item.categoria);
      r.textoRotulado(
        "Status",
        ROTULO_STATUS[item.status || ""] || item.status,
      );

      if (item.urlImagem) {
        r.blocoTitulo("Foto do problema");
        const img = await carregarImagem(
          `${apiUrl}/api/solicitacoes/${item.id}/imagem-original`,
          token,
        );
        if (img) {
          const dims = calcularDimensoesPdf(
            img.larguraOriginal,
            img.alturaOriginal,
            r.larguraUtil,
            ALTURA_MAXIMA_IMAGEM,
          );
          r.garantirEspaco(dims.altura + 4);
          try {
            const x = MARGEM + (r.larguraUtil - dims.largura) / 2;
            r.doc.addImage(
              img.dataUrl,
              img.tipo,
              x,
              r.y,
              dims.largura,
              dims.altura,
              undefined,
              "FAST",
            );
            r.y += dims.altura + 8;
          } catch {
            r.textoRotulado("Imagem", "Formato nao suportado, foto omitida.");
          }
        } else {
          r.textoRotulado(
            "Imagem",
            "Nao foi possivel incluir a foto neste documento.",
          );
        }
      }

      if (item.urlImagemResolvida) {
        r.blocoTitulo("Foto da resolucao");
        const img = await carregarImagem(
          `${apiUrl}/api/solicitacoes/${item.id}/imagem-resolucao`,
          token,
        );
        if (img) {
          const dims = calcularDimensoesPdf(
            img.larguraOriginal,
            img.alturaOriginal,
            r.larguraUtil,
            ALTURA_MAXIMA_IMAGEM,
          );
          r.garantirEspaco(dims.altura + 4);
          try {
            const x = MARGEM + (r.larguraUtil - dims.largura) / 2;
            r.doc.addImage(
              img.dataUrl,
              img.tipo,
              x,
              r.y,
              dims.largura,
              dims.altura,
              undefined,
              "FAST",
            );
            r.y += dims.altura + 8;
          } catch {
            r.textoRotulado("Imagem", "Formato nao suportado, foto omitida.");
          }
        } else {
          r.textoRotulado(
            "Imagem",
            "Nao foi possivel incluir a foto da resolucao neste documento.",
          );
        }
      }
    }
  }

  r.fechar();
}

// ---------------------------------------------------------------------------
// 3) Relatorio de metricas
// ---------------------------------------------------------------------------

export type MetricasRelatorio = {
  cidade: string;
  setor: string;
  de: string;
  ate: string;
  total: number;
  pendentes: number;
  emAndamento: number;
  resolvidas: number;
  porSetor?: Array<{
    setor: string;
    total: number;
    pendentes: number;
    emAndamento: number;
    resolvidas: number;
  }>;
};

export async function gerarRelatorioMetricas(m: MetricasRelatorio) {
  const r = await criarRelatorio(
    "Relatorio de Metricas",
    m.cidade,
    `relatorio-metricas-${m.de}_a_${m.ate}.pdf`,
  );

  r.textoRotulado("Periodo", `${m.de} ate ${m.ate}`);
  r.textoRotulado("Escopo", m.setor ? `Setor: ${m.setor}` : "Todos os setores");

  const percent = (n: number) => (m.total ? (n / m.total) * 100 : 0);
  const linhas: { rotulo: string; valor: number; percentual: number }[] = [
    { rotulo: "Total de solicitacoes", valor: m.total, percentual: 100 },
    {
      rotulo: "Pendentes",
      valor: m.pendentes,
      percentual: percent(m.pendentes),
    },
    {
      rotulo: "Em andamento",
      valor: m.emAndamento,
      percentual: percent(m.emAndamento),
    },
    {
      rotulo: "Resolvidas",
      valor: m.resolvidas,
      percentual: percent(m.resolvidas),
    },
  ];

  r.blocoTitulo("Consolidado por situacao");
  r.garantirEspaco(10);
  r.doc.setFillColor(...CINZA_CLARO);
  r.doc.rect(MARGEM, r.y, r.larguraUtil, 8, "F");
  r.doc.setFont("helvetica", "bold");
  r.doc.setFontSize(8.5);
  r.doc.setTextColor(60, 60, 60);
  r.doc.text("SITUACAO", MARGEM + 2, r.y + 5.2);
  r.doc.text("QUANTIDADE", MARGEM + 80, r.y + 5.2);
  r.doc.text("% DO TOTAL", MARGEM + 130, r.y + 5.2);
  r.y += 8;

  const larguraBarra = r.larguraUtil - 20;
  for (const linha of linhas) {
    r.garantirEspaco(12);
    r.doc.setFont("helvetica", "normal");
    r.doc.setFontSize(10);
    r.doc.setTextColor(35, 35, 35);
    r.doc.text(linha.rotulo, MARGEM + 2, r.y + 4.5);
    r.doc.text(String(linha.valor), MARGEM + 80, r.y + 4.5);
    r.doc.text(`${linha.percentual.toFixed(1)}%`, MARGEM + 130, r.y + 4.5);

    r.doc.setFillColor(...CINZA_CLARO);
    r.doc.rect(MARGEM + 2, r.y + 6.6, larguraBarra, 2.4, "F");
    r.doc.setFillColor(...AZUL);
    r.doc.rect(
      MARGEM + 2,
      r.y + 6.6,
      Math.max(0, Math.min(1, linha.percentual / 100)) * larguraBarra,
      2.4,
      "F",
    );

    r.y += 11;
  }

  if (m.porSetor && m.porSetor.length > 0) {
    r.blocoTitulo("Metricas por setor");

    const colunasSetor: {
      titulo: string;
      largura: number;
      chave: (s: {
        setor: string;
        total: number;
        pendentes: number;
        emAndamento: number;
        resolvidas: number;
      }) => string;
    }[] = [
      { titulo: "Setor", largura: 70, chave: (s) => s.setor },
      { titulo: "Total", largura: 20, chave: (s) => String(s.total) },
      { titulo: "Pendentes", largura: 24, chave: (s) => String(s.pendentes) },
      {
        titulo: "Em Andamento",
        largura: 30,
        chave: (s) => String(s.emAndamento),
      },
      { titulo: "Resolvidas", largura: 24, chave: (s) => String(s.resolvidas) },
    ];

    // Cabecalho da tabela
    r.garantirEspaco(12);
    r.doc.setFillColor(...CINZA_CLARO);
    r.doc.rect(MARGEM, r.y, r.larguraUtil, 8, "F");
    r.doc.setFont("helvetica", "bold");
    r.doc.setFontSize(8.5);
    r.doc.setTextColor(60, 60, 60);
    let xCab = MARGEM + 2;
    for (const col of colunasSetor) {
      r.doc.text(col.titulo.toUpperCase(), xCab, r.y + 5.2);
      xCab += col.largura;
    }
    r.y += 8;

    // Linhas da tabela
    for (const linha of m.porSetor) {
      r.garantirEspaco(8);
      r.doc.setFont("helvetica", "normal");
      r.doc.setFontSize(8.5);
      r.doc.setTextColor(45, 45, 45);
      let xLinha = MARGEM + 2;
      for (const col of colunasSetor) {
        const texto =
          r.doc.splitTextToSize(col.chave(linha), col.largura - 3)[0] || "";
        r.doc.text(texto, xLinha, r.y + 4.6);
        xLinha += col.largura;
      }
      r.y += 7;
    }

    // Grafico de barras horizontais com o total por setor
    r.blocoTitulo("Grafico por setor");
    const maxTotal = Math.max(...m.porSetor.map((s) => s.total), 1);
    const larguraBarraMax = r.larguraUtil - 60; // 60mm reservado para o nome do setor

    for (const linha of m.porSetor) {
      r.garantirEspaco(10);
      const nome = linha.setor;
      const proporcao = linha.total / maxTotal;
      const larguraBarra = proporcao * larguraBarraMax;

      // Nome do setor
      r.doc.setFont("helvetica", "normal");
      r.doc.setFontSize(9);
      r.doc.setTextColor(35, 35, 35);
      r.doc.text(nome, MARGEM, r.y + 4);

      // Barra de fundo
      r.doc.setFillColor(...CINZA_CLARO);
      r.doc.rect(MARGEM + 55, r.y, larguraBarraMax, 6, "F");

      // Barra de valor
      r.doc.setFillColor(...AZUL);
      r.doc.rect(MARGEM + 55, r.y, larguraBarra, 6, "F");

      // Valor
      r.doc.setFont("helvetica", "bold");
      r.doc.setTextColor(...AZUL);
      r.doc.text(
        String(linha.total),
        MARGEM + 55 + larguraBarraMax + 2,
        r.y + 4.5,
      );

      r.y += 10;
    }
  }

  r.fechar();
}
