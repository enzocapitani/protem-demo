import type {jsPDF} from 'jspdf';
import {DocumentoRelatorio, textoPdf} from './relatorio-documento';
import type {DocumentoComprovante} from './comprovante';

/**
 * Desenha um relatório em PDF no próprio navegador, sem enviar nada para servidor.
 * A biblioteca (jsPDF) só é carregada quando alguém pede o PDF, num pacote separado.
 * Cores da marca: navy no cabeçalho e nas colunas, azul claro nas linhas alternadas, dourado só no traço.
 */
const NAVY: [number, number, number] = [14, 26, 58];
const AZUL_SUAVE: [number, number, number] = [234, 241, 254];
const BORDA: [number, number, number] = [213, 220, 232];
const TEXTO: [number, number, number] = [31, 41, 55];
const TEXTO_SUAVE: [number, number, number] = [91, 100, 117];
const DOURADO: [number, number, number] = [242, 183, 5];

const MARGEM = 40;
const ALTURA_CABECALHO = 46;

export async function montarPdf(documento: DocumentoRelatorio): Promise<jsPDF> {
  const [{jsPDF: JsPdf}, {default: autoTable}] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const t = textoPdf;

  const pdf = new JsPdf({orientation: 'landscape', unit: 'pt', format: 'a4'});
  pdf.setProperties({
    title: t(`${documento.titulo} - Protem`),
    subject: t(documento.descricao),
    author: 'Protem',
    creator: 'Protem - Plataforma Web de Empréstimos',
  });
  const largura = pdf.internal.pageSize.getWidth();
  const altura = pdf.internal.pageSize.getHeight();

  // Título, para que serve, quando e por quem foi gerado
  let y = ALTURA_CABECALHO + 36;
  pdf.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...NAVY);
  pdf.text(t(documento.titulo), MARGEM, y);
  y += 16;
  pdf.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...TEXTO_SUAVE);
  const descricao = pdf.splitTextToSize(t(documento.descricao), largura - MARGEM * 2) as string[];
  pdf.text(descricao, MARGEM, y);
  y += descricao.length * 12 + 2;
  pdf.text(t(`Gerado em ${documento.geradoEm} por ${documento.geradoPor}`), MARGEM, y);
  y += 14;

  // Filtros usados: sem eles, quem lê o papel não sabe o que ficou de fora
  pdf.setTextColor(...TEXTO).setFontSize(9);
  const filtros = pdf.splitTextToSize(
    t('Filtros: ' + documento.filtros.map(([rotulo, valor]) => `${rotulo}: ${valor}`).join('  |  ')),
    largura - MARGEM * 2,
  ) as string[];
  pdf.text(filtros, MARGEM, y);
  y += filtros.length * 11 + 6;

  // Resumo: uma linha de números
  autoTable(pdf, {
    startY: y,
    margin: {left: MARGEM, right: MARGEM},
    head: [documento.resumo.map(([rotulo]) => t(rotulo))],
    body: [documento.resumo.map(([, valor]) => t(valor))],
    theme: 'plain',
    styles: {font: 'helvetica', fontSize: 9, halign: 'center', textColor: TEXTO, cellPadding: 5},
    headStyles: {fontSize: 8, fontStyle: 'normal', textColor: TEXTO_SUAVE, fillColor: AZUL_SUAVE},
    bodyStyles: {fontStyle: 'bold', fontSize: 13, textColor: NAVY},
  });
  y = (pdf as unknown as {lastAutoTable: {finalY: number}}).lastAutoTable.finalY + 16;

  // Tabela principal; repete o cabeçalho a cada página
  autoTable(pdf, {
    startY: y,
    margin: {top: ALTURA_CABECALHO + 18, left: MARGEM, right: MARGEM, bottom: 36},
    head: [documento.colunas.map(t)],
    body: documento.linhas.length
      ? documento.linhas.map((linha) => linha.map(t))
      : [[{content: 'Nenhum registro com esses filtros.', colSpan: documento.colunas.length, styles: {halign: 'center'}}]],
    theme: 'grid',
    styles: {font: 'helvetica', fontSize: 8.5, cellPadding: 4, textColor: TEXTO, lineColor: BORDA, lineWidth: 0.4, overflow: 'linebreak', valign: 'top'},
    headStyles: {fillColor: NAVY, textColor: 255, fontStyle: 'bold'},
    alternateRowStyles: {fillColor: AZUL_SUAVE},
    rowPageBreak: 'avoid',
  });

  // Cabeçalho com a marca e rodapé com a página, em todas as páginas
  const total = pdf.getNumberOfPages();
  for (let pagina = 1; pagina <= total; pagina++) {
    pdf.setPage(pagina);
    pdf.setFillColor(...NAVY).rect(0, 0, largura, ALTURA_CABECALHO, 'F');
    pdf.setFillColor(...DOURADO).rect(0, ALTURA_CABECALHO, 56, 3, 'F');
    pdf.setFont('helvetica', 'bold').setFontSize(15).setTextColor(255, 255, 255);
    pdf.text('Protem', MARGEM, 29);
    pdf.setFont('helvetica', 'normal').setFontSize(9);
    pdf.text('Plataforma Web de Empréstimos', MARGEM + 58, 29);
    pdf.text(t(documento.titulo), largura - MARGEM, 29, {align: 'right'});

    pdf.setFontSize(8).setTextColor(...TEXTO_SUAVE);
    pdf.text(t(`Protem · gerado em ${documento.geradoEm}`), MARGEM, altura - 18);
    pdf.text(`Página ${pagina} de ${total}`, largura - MARGEM, altura - 18, {align: 'right'});
  }
  return pdf;
}

/** Gera o PDF e o baixa com o nome sugerido. */
export async function baixarPdf(documento: DocumentoRelatorio): Promise<void> {
  const pdf = await montarPdf(documento);
  pdf.save(documento.arquivo);
}

const VERDE: [number, number, number] = [22, 101, 52];
const AMBAR: [number, number, number] = [133, 77, 14];
const AMBAR_SUAVE: [number, number, number] = [254, 243, 199];

/** Largura do comprovante: estreito como um recibo (≈ 106 mm). A altura acompanha o conteúdo. */
const LARGURA_RECIBO = 300;
const MARGEM_RECIBO = 24;

/**
 * Comprovante de retirada ou de devolução no formato de comprovante de Pix: uma tira estreita,
 * com a confirmação no topo, o item em destaque, os detalhes e o código de autenticação com QR.
 * Desenha duas vezes: a primeira, numa página alta, só para medir; a segunda, na altura certa.
 */
export async function montarPdfComprovante(documento: DocumentoComprovante): Promise<jsPDF> {
  const [{jsPDF: JsPdf}, QRCode] = await Promise.all([import('jspdf'), import('qrcode')]);
  // O QR vira quadradinhos vetoriais: nítido em qualquer impressão e sem depender de canvas
  const qr = QRCode.create(documento.qr, {errorCorrectionLevel: 'M'}).modules;

  const rascunho = new JsPdf({orientation: 'portrait', unit: 'pt', format: [LARGURA_RECIBO, 3000]});
  const altura = desenharComprovante(rascunho, documento, qr);

  const pdf = new JsPdf({orientation: 'portrait', unit: 'pt', format: [LARGURA_RECIBO, altura]});
  pdf.setProperties({
    title: textoPdf(`${documento.titulo} ${documento.codigo} - Protem`),
    author: 'Protem',
    creator: 'Protem - Plataforma Web de Empréstimos',
  });
  desenharComprovante(pdf, documento, qr);
  return pdf;
}

/** Desenha o comprovante e devolve a altura usada. */
function desenharComprovante(pdf: jsPDF, documento: DocumentoComprovante, qr: {size: number; get(l: number, c: number): number}): number {
  const t = textoPdf;
  const largura = LARGURA_RECIBO;
  const centro = largura / 2;
  const util = largura - MARGEM_RECIBO * 2;
  const esquerda = MARGEM_RECIBO;
  const direita = largura - MARGEM_RECIBO;

  // Faixa da marca
  pdf.setFillColor(...NAVY).rect(0, 0, largura, 38, 'F');
  pdf.setFillColor(...DOURADO).rect(0, 38, 40, 3, 'F');
  pdf.setFont('helvetica', 'bold').setFontSize(13).setTextColor(255, 255, 255);
  pdf.text('Protem', esquerda, 24);
  pdf.setFont('helvetica', 'normal').setFontSize(8);
  pdf.text('Comprovante', direita, 24, {align: 'right'});

  // Confirmação: círculo verde com o "certo"
  let y = 76;
  pdf.setFillColor(...VERDE).circle(centro, y, 17, 'F');
  pdf.setDrawColor(255, 255, 255).setLineWidth(2.6);
  pdf.lines([[5, 5], [10, -11]], centro - 8, y + 0.5, [1, 1], 'S', false);
  y += 38;
  pdf.setFont('helvetica', 'bold').setFontSize(16).setTextColor(...NAVY);
  pdf.text(t(documento.titulo), centro, y, {align: 'center'});
  y += 15;
  pdf.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(...TEXTO_SUAVE);
  pdf.text(t(documento.quando), centro, y, {align: 'center'});
  y += 14;

  if (documento.alerta) {
    pdf.setFont('helvetica', 'bold').setFontSize(8.5);
    const linhas = pdf.splitTextToSize(t(documento.alerta), util - 20) as string[];
    const alturaAlerta = linhas.length * 11 + 10;
    pdf.setFillColor(...AMBAR_SUAVE).roundedRect(esquerda, y, util, alturaAlerta, 4, 4, 'F');
    pdf.setTextColor(...AMBAR);
    pdf.text(linhas, centro, y + 14, {align: 'center'});
    y += alturaAlerta + 6;
  }

  const divisoria = () => {
    y += 10;
    pdf.setDrawColor(...BORDA).setLineWidth(0.8).setLineDashPattern([3, 3], 0);
    pdf.line(esquerda, y, direita, y);
    pdf.setLineDashPattern([], 0);
    y += 18;
  };
  divisoria();

  // Item em destaque
  pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...TEXTO_SUAVE);
  pdf.text('ITEM', esquerda, y);
  y += 15;
  pdf.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...TEXTO);
  const nome = pdf.splitTextToSize(t(documento.item.nome), util) as string[];
  pdf.text(nome, esquerda, y);
  y += nome.length * 15;
  pdf.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...TEXTO_SUAVE);
  pdf.text(t(`Patrimônio ${documento.item.patrimonio} · ${documento.item.categoria}`), esquerda, y);
  y += 6;

  // Seções: rótulo à esquerda, valor à direita
  for (const secao of documento.secoes) {
    y += 20;
    pdf.setFont('helvetica', 'bold').setFontSize(8).setTextColor(...TEXTO_SUAVE);
    pdf.text(t(secao.titulo.toUpperCase()), esquerda, y);
    y += 4;
    for (const [rotulo, valor] of secao.linhas) {
      pdf.setFont('helvetica', 'bold').setFontSize(9.5);
      const linhas = pdf.splitTextToSize(t(valor), util * 0.6) as string[];
      y += 14;
      pdf.setFont('helvetica', 'normal').setTextColor(...TEXTO_SUAVE);
      pdf.text(t(rotulo), esquerda, y);
      pdf.setFont('helvetica', 'bold').setTextColor(...TEXTO);
      pdf.text(linhas, direita, y, {align: 'right'});
      y += (linhas.length - 1) * 12;
    }
  }
  divisoria();

  // Observação
  pdf.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...TEXTO);
  const observacao = pdf.splitTextToSize(t(documento.observacao), util) as string[];
  pdf.text(observacao, esquerda, y);
  y += (observacao.length - 1) * 11;
  divisoria();

  // Autenticação: QR e código
  const lado = 96;
  const modulo = lado / qr.size;
  const xQr = centro - lado / 2;
  pdf.setFillColor(...NAVY);
  for (let linha = 0; linha < qr.size; linha++) {
    for (let coluna = 0; coluna < qr.size; coluna++) {
      // Um pouco maior que o módulo, para não sobrar fresta branca entre os quadradinhos
      if (qr.get(linha, coluna)) pdf.rect(xQr + coluna * modulo, y + linha * modulo, modulo + 0.15, modulo + 0.15, 'F');
    }
  }
  y += lado + 18;
  pdf.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...TEXTO_SUAVE);
  pdf.text(t('Código de autenticação'), centro, y, {align: 'center'});
  y += 16;
  pdf.setFont('courier', 'bold').setFontSize(14).setTextColor(...NAVY);
  pdf.text(documento.codigo, centro, y, {align: 'center'});
  y += 16;
  pdf.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...TEXTO_SUAVE);
  const dica = pdf.splitTextToSize(
    t('O responsável pelo acervo confere este comprovante em Validar comprovante, digitando o código ou lendo o QR.'),
    util,
  ) as string[];
  pdf.text(dica, centro, y, {align: 'center'});
  y += dica.length * 9.5 + 10;

  pdf.setFontSize(7.5).setTextColor(...TEXTO_SUAVE);
  pdf.text(t(`Emitido em ${documento.geradoEm}`), centro, y, {align: 'center'});
  return y + 22;
}

export async function baixarComprovante(documento: DocumentoComprovante): Promise<void> {
  const pdf = await montarPdfComprovante(documento);
  pdf.save(documento.arquivo);
}
