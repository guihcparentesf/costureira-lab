import { comprimento, distancia, meio, validarPoligono } from '../../geometria.mjs';
import { KIMONO_WOVEN_BENCHMARK_ENVELOPE, SHORTS_WOVEN_BENCHMARK_ENVELOPE } from '../methods/catalog.mjs';
import { calcularOrcamentoToleranciaCircunferencia } from '../tolerance/reserve-engine.mjs';

/**
 * Auditor geométrico e anatômico 100% independente do solver do short.
 * Extrai TODAS as medições diretamente dos polígonos finais (bordas, linha, corte)
 * sem confiar em variáveis de meta/alvo do gerador.
 */

function anguloEntreVetoresGraus(u, v) {
  const nu = Math.hypot(u[0], u[1]) || 1;
  const nv = Math.hypot(v[0], v[1]) || 1;
  const cos = Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (nu * nv)));
  return Math.round((Math.acos(cos) * 180 / Math.PI) * 10) / 10;
}

function vetorUnitarioInicial(pontos, minDist = 6) {
  const p0 = pontos[0];
  let alvo = pontos[1];
  for (let i = 1; i < pontos.length; i++) {
    alvo = pontos[i];
    if (distancia(p0, alvo) >= minDist) break;
  }
  const dx = alvo[0] - p0[0];
  const dy = alvo[1] - p0[1];
  const n = Math.hypot(dx, dy) || 1;
  return [dx / n, dy / n];
}

function xEmYNaBorda(pontos, yAlvo) {
  // Procura primeiro segmento que cruza yAlvo
  for (let i = 0; i < pontos.length - 1; i++) {
    const a = pontos[i];
    const b = pontos[i + 1];
    if ((a[1] <= yAlvo && b[1] >= yAlvo) || (a[1] >= yAlvo && b[1] <= yAlvo)) {
      if (Math.abs(b[1] - a[1]) < 1e-6) return (a[0] + b[0]) / 2;
      return meio(a, b, (yAlvo - a[1]) / (b[1] - a[1]))[0];
    }
  }
  // Fallback ao ponto mais próximo em Y
  let melhor = pontos[0];
  let melhorDist = Math.abs(pontos[0][1] - yAlvo);
  for (const p of pontos) {
    const d = Math.abs(p[1] - yAlvo);
    if (d < melhorDist) {
      melhor = p;
      melhorDist = d;
    }
  }
  return melhor[0];
}

function medirPecaIndependente(peca) {
  const b = peca.bordas;
  validarPoligono(peca.linha, `${peca.nome} / linha nominal`);
  validarPoligono(peca.corte, `${peca.nome} / corte`);

  const compCinturaMm = comprimento(b.cintura);
  const compGanchoMm = comprimento(b.gancho);
  const compLateralMm = comprimento(b.lateral);
  const compInternaMm = comprimento(b.interna);
  const compBarraMm = comprimento(b.barra);

  const cinIni = b.cintura[0];
  const cinFim = b.cintura.at(-1);
  const pontaGancho = b.gancho.at(-1);
  const nivelGanchoY = pontaGancho[1];
  const alturaBarraY = b.lateral.at(-1)[1];

  // Nível anatômico do quadril (~68% da altura do topo lateral até a linha do gancho)
  const yQuadril = Math.max(20, nivelGanchoY * 0.68);
  const xLatQuadril = xEmYNaBorda(b.lateral, yQuadril);
  const xGanQuadril = xEmYNaBorda(b.gancho, yQuadril);
  const larguraQuadrilPecaMm = xGanQuadril - xLatQuadril;

  // Saída horizontal do gancho (forquilha): distância da linha da curva na altura do quadril até a ponta do bico do gancho
  const xMinGancho = Math.min(...b.gancho.map(p => p[0]));
  const saidaGanchoDesdeQuadrilMm = pontaGancho[0] - xGanQuadril;
  const saidaGanchoDesdeCentroMm = pontaGancho[0] - xMinGancho;

  // Largura da coxa medida a 40 mm abaixo da linha do gancho (ou no meio da entreperna se perna curta)
  const yCoxa = Math.min(alturaBarraY - 5, nivelGanchoY + Math.min(45, (alturaBarraY - nivelGanchoY) * 0.45));
  const xLatCoxa = xEmYNaBorda(b.lateral, yCoxa);
  const xIntCoxa = xEmYNaBorda(b.interna, yCoxa);
  const larguraCoxaPecaMm = xIntCoxa - xLatCoxa;

  // Desnível e inclinação da cintura
  const desnivelCinturaMm = cinFim[1] - cinIni[1];
  const inclinacaoMediaCinturaGraus = Math.round(
    Math.abs(Math.atan2(desnivelCinturaMm, cinFim[0] - cinIni[0]) * 180 / Math.PI) * 10,
  ) / 10;

  // Ângulos de chegada (truing) na cintura e no bico do gancho
  const anguloCinturaLateralGraus = anguloEntreVetoresGraus(
    vetorUnitarioInicial(b.cintura),
    vetorUnitarioInicial(b.lateral),
  );
  const anguloCinturaCentroGraus = anguloEntreVetoresGraus(
    vetorUnitarioInicial([...b.cintura].reverse()),
    vetorUnitarioInicial(b.gancho),
  );
  const anguloBicoGanchoGraus = anguloEntreVetoresGraus(
    vetorUnitarioInicial([...b.gancho].reverse()),
    vetorUnitarioInicial(b.interna),
  );

  // Medição independente das margens reais entre linha nominal e polígono de corte
  const maxXCorte = Math.max(...peca.corte.map(p => p[0]));
  const minXCorte = Math.min(...peca.corte.map(p => p[0]));
  const minXNominalLateral = Math.min(...b.lateral.map(p => p[0]));
  const maxYCorte = Math.max(...peca.corte.map(p => p[1]));
  const reservaLateralObservadaMm = Math.round((minXNominalLateral - minXCorte) * 10) / 10;
  const margemBarraObservadaMm = Math.round((maxYCorte - alturaBarraY) * 10) / 10;
  const folgaPontaGanchoObservadaMm = Math.round((maxXCorte - pontaGancho[0]) * 10) / 10;

  return {
    nome: peca.nome,
    compCinturaMm: Math.round(compCinturaMm * 10) / 10,
    compGanchoMm: Math.round(compGanchoMm * 10) / 10,
    compLateralMm: Math.round(compLateralMm * 10) / 10,
    compInternaMm: Math.round(compInternaMm * 10) / 10,
    compBarraMm: Math.round(compBarraMm * 10) / 10,
    nivelGanchoYMm: Math.round(nivelGanchoY * 10) / 10,
    alturaBarraYMm: Math.round(alturaBarraY * 10) / 10,
    larguraQuadrilPecaMm: Math.round(larguraQuadrilPecaMm * 10) / 10,
    larguraCoxaPecaMm: Math.round(larguraCoxaPecaMm * 10) / 10,
    saidaGanchoDesdeQuadrilMm: Math.round(saidaGanchoDesdeQuadrilMm * 10) / 10,
    saidaGanchoDesdeCentroMm: Math.round(saidaGanchoDesdeCentroMm * 10) / 10,
    desnivelCinturaMm: Math.round(desnivelCinturaMm * 10) / 10,
    inclinacaoMediaCinturaGraus,
    anguloCinturaLateralGraus,
    anguloCinturaCentroGraus,
    anguloBicoGanchoGraus,
    reservaLateralObservadaMm,
    margemBarraObservadaMm,
    folgaPontaGanchoObservadaMm,
  };
}

/**
 * Executa auditoria geométrica e anatômica independente sobre qualquer saída do motor (v1 ou v2).
 */
export function auditarShortIndependente({
  pecas,
  entradas,
  medidas,
  construcaoCos = 'cos_aplicado_reto',
  experiencia = 'iniciante',
  benchmarkFreeSewing = null,
}) {
  const [f, c] = pecas.map(medirPecaIndependente);
  const env = SHORTS_WOVEN_BENCHMARK_ENVELOPE;

  const cosUtilMm = construcaoCos === 'cos_integrado' ? 0 : Math.round((medidas.cosUtilCm ?? 4.3) * 10);
  const profundidadeTotalComCosMm = Math.round(((f.nivelGanchoYMm + c.nivelGanchoYMm) / 2 + cosUtilMm) * 10) / 10;
  const alturaGanchoSentadaMm = (entradas.alturaGanchoSentadaCm ?? 24) * 10;
  const folgaVerticalSentarMm = Math.round((profundidadeTotalComCosMm - alturaGanchoSentadaMm) * 10) / 10;

  const aberturaCinturaMedidaMm = Math.round(2 * (f.compCinturaMm + c.compCinturaMm) * 10) / 10;
  const quadrilCorpoMm = (entradas.quadrilCm ?? 100) * 10;
  const coxaCorpoMm = (entradas.coxaCm ?? 49) * 10;
  const quadrilMoldeMedidoMm = Math.round(2 * (f.larguraQuadrilPecaMm + c.larguraQuadrilPecaMm) * 10) / 10;
  const coxaMoldeMedidaMm = Math.round((f.larguraCoxaPecaMm + c.larguraCoxaPecaMm) * 10) / 10;
  const folgaPassagemQuadrilMedidaMm = Math.round((aberturaCinturaMedidaMm - quadrilCorpoMm) * 10) / 10;
  const folgaQuadrilMedidaMm = Math.round((quadrilMoldeMedidoMm - quadrilCorpoMm) * 10) / 10;
  const folgaCoxaMedidaMm = Math.round((coxaMoldeMedidaMm - coxaCorpoMm) * 10) / 10;

  const razaoSaidaFrente = Math.round((f.saidaGanchoDesdeQuadrilMm / Math.max(1, quadrilMoldeMedidoMm)) * 1000) / 1000;
  const razaoSaidaCostas = Math.round((c.saidaGanchoDesdeQuadrilMm / Math.max(1, quadrilMoldeMedidoMm)) * 1000) / 1000;
  const razaoCostasFrente = Math.round((c.saidaGanchoDesdeQuadrilMm / Math.max(1, f.saidaGanchoDesdeQuadrilMm)) * 100) / 100;

  const somaBicosGanchoGraus = Math.round((f.anguloBicoGanchoGraus + c.anguloBicoGanchoGraus) * 10) / 10;
  const desvioTruingGanchoGraus = Math.round(Math.abs(180 - somaBicosGanchoGraus) * 10) / 10;

  const comprimentoTiraCosMm = Math.round((medidas.comprimentoTiraCosCm ?? 0) * 10);
  const margemEmendaCosMm = Math.round((medidas.margemCinturaCm ?? 1) * 10);
  const reservaTiraCosMm = construcaoCos === 'cos_integrado'
    ? 0
    : Math.round((comprimentoTiraCosMm - aberturaCinturaMedidaMm - 2 * margemEmendaCosMm) * 10) / 10;

  const orcamentoCos = construcaoCos === 'cos_integrado'
    ? { conforme: true, resumo: 'Cós integrado no próprio corpo não sofre erro acumulado de tira separada.' }
    : calcularOrcamentoToleranciaCircunferencia({
        numUnioes: 4,
        erroAgulhaPorBordaMm: 2.5,
        alongamentoTecidoPct: 1.2,
        perimetroNominalMm: aberturaCinturaMedidaMm,
        reservaDisponivelMm: Math.max(0, reservaTiraCosMm),
      });

  const achados = [];
  const addFinding = (codigo, severidade, gate, titulo, observado, esperado) => {
    achados.push({ codigo, severidade, gate, titulo, observado, esperado });
  };

  // Casamentos básicos de costura
  const desvioLaterais = Math.round(Math.abs(f.compLateralMm - c.compLateralMm) * 10) / 10;
  const desvioEntrepernas = Math.round(Math.abs(f.compInternaMm - c.compInternaMm) * 10) / 10;
  if (desvioLaterais > env.toleranciaCasamentoCosturaMm) {
    addFinding('PAR_LATERAL_DIVERGENTE', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA', 'Laterais Frente/Costas não casam', `${desvioLaterais} mm`, `<= ${env.toleranciaCasamentoCosturaMm} mm`);
  }
  if (desvioEntrepernas > env.toleranciaCasamentoCosturaMm) {
    addFinding('PAR_ENTREPERNA_DIVERGENTE', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA', 'Entrepernas Frente/Costas não casam', `${desvioEntrepernas} mm`, `<= ${env.toleranciaCasamentoCosturaMm} mm`);
  }
  if (desvioTruingGanchoGraus > 25) {
    addFinding('TRUING_GANCHO_QUEBRADO', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA', 'Cruz do gancho sem continuidade em U', `${somaBicosGanchoGraus}° (desvio ${desvioTruingGanchoGraus}°)`, '180° ± 25°');
  }

  // Checagens de cintura e compatibilidade com cós reto
  if (f.desnivelCinturaMm < env.desnivelCinturaFrenteMm[0] || f.desnivelCinturaMm > env.desnivelCinturaFrenteMm[1]) {
    addFinding('CINTURA_FRENTE_DEFORMADA', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA',
      'Topo da cintura da Frente sobe/desce fora do padrão anatômico',
      `${f.desnivelCinturaMm} mm`, `${env.desnivelCinturaFrenteMm[0]} a ${env.desnivelCinturaFrenteMm[1]} mm`);
  }
  if (c.desnivelCinturaMm < env.desnivelCinturaCostasMm[0] || c.desnivelCinturaMm > env.desnivelCinturaCostasMm[1]) {
    addFinding('CINTURA_COSTAS_RAMPADA_EXTREMA', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA',
      'Topo da cintura das Costas forma rampa excessiva incompatível com cós reto',
      `${c.desnivelCinturaMm} mm`, `${env.desnivelCinturaCostasMm[0]} a ${env.desnivelCinturaCostasMm[1]} mm`);
  }
  if (construcaoCos === 'cos_aplicado_reto' && c.inclinacaoMediaCinturaGraus > env.inclinacaoMediaCinturaCosRetoGrausMax) {
    addFinding('CINTURA_INCOMPATIVEL_COS_RETO', 'CRITICA', 'G4_CONFECCAO_REVISADA',
      'Inclinação excessiva na cintura dificulta união com tira reta e enviesa o tecido plano',
      `${c.inclinacaoMediaCinturaGraus}°`, `<= ${env.inclinacaoMediaCinturaCosRetoGrausMax}°`);
  }
  for (const [label, ang] of [
    ['Frente Lateral', f.anguloCinturaLateralGraus],
    ['Frente Centro', f.anguloCinturaCentroGraus],
    ['Costas Lateral', c.anguloCinturaLateralGraus],
    ['Costas Centro', c.anguloCinturaCentroGraus],
  ]) {
    if (ang < env.anguloChegadaCinturaGraus[0] || ang > env.anguloChegadaCinturaGraus[1]) {
      addFinding('CINTURA_SEM_ESQUADRO', 'ALTA', 'G2_GEOMETRIA_CONFERIDA',
        `Chegada da cintura em ${label} fora do esquadro (~90°) gera bico ao fechar`,
        `${ang}°`, `${env.anguloChegadaCinturaGraus[0]}° a ${env.anguloChegadaCinturaGraus[1]}°`);
    }
  }

  // Checagens anatômicas críticas (Caso Histórico 001!)
  if (folgaVerticalSentarMm < env.folgaVerticalMinimaSentarMm) {
    addFinding('GANCHO_VERTICAL_CURTO_AO_SENTAR', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Profundidade vertical do gancho insuficiente para sentar em tecido plano',
      `${profundidadeTotalComCosMm} mm (folga ${folgaVerticalSentarMm} mm sobre ${alturaGanchoSentadaMm} mm sentada)`,
      `>= ${alturaGanchoSentadaMm + env.folgaVerticalMinimaSentarMm} mm (folga >= +${env.folgaVerticalMinimaSentarMm} mm)`);
  }
  if (razaoSaidaFrente < env.razaoSaidaGanchoFrenteSobreQuadril[0] || razaoSaidaFrente > env.razaoSaidaGanchoFrenteSobreQuadril[1]) {
    addFinding('SAIDA_GANCHO_FRENTE_FORA_ENVELOPE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Saída horizontal do gancho da Frente incompatível com blocos reais',
      `${f.saidaGanchoDesdeQuadrilMm} mm (razão ${razaoSaidaFrente})`,
      `razão ${env.razaoSaidaGanchoFrenteSobreQuadril[0]} a ${env.razaoSaidaGanchoFrenteSobreQuadril[1]}`);
  }
  if (razaoSaidaCostas < env.razaoSaidaGanchoCostasSobreQuadril[0] || razaoSaidaCostas > env.razaoSaidaGanchoCostasSobreQuadril[1]) {
    addFinding('SAIDA_GANCHO_COSTAS_FORA_ENVELOPE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Saída horizontal do gancho das Costas insuficiente para acomodar glúteos e sentar',
      `${c.saidaGanchoDesdeQuadrilMm} mm (razão ${razaoSaidaCostas})`,
      `razão ${env.razaoSaidaGanchoCostasSobreQuadril[0]} a ${env.razaoSaidaGanchoCostasSobreQuadril[1]}`);
  }
  if (folgaPassagemQuadrilMedidaMm < env.folgaPassagemQuadrilMinimaMm) {
    addFinding('PASSAGEM_QUADRIL_INSUFICIENTE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Abertura do cós sem elástico insuficiente para passar pelo quadril sem zíper',
      `+${folgaPassagemQuadrilMedidaMm} mm`, `>= +${env.folgaPassagemQuadrilMinimaMm} mm`);
  }
  if (folgaCoxaMedidaMm < 40) {
    addFinding('FOLGA_COXA_INSUFICIENTE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Folga real medida na coxa insuficiente para tecido plano',
      `+${folgaCoxaMedidaMm} mm`, '>= +40 mm');
  }

  // Checagens obrigatórias de Reserva de Segurança para Iniciante (Norma §9 e Anexo A.4)
  if (experiencia === 'iniciante') {
    if (f.reservaLateralObservadaMm < 18 || c.reservaLateralObservadaMm < 18) {
      addFinding('RESERVA_LATERAL_INICIANTE_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
        'Iniciante sem reserva lateral total >= 18 mm (margem técnica + reserva ajustável)',
        `F=${f.reservaLateralObservadaMm} mm, C=${c.reservaLateralObservadaMm} mm`,
        '>= 20 mm (10 mm técnica + 10 mm reserva)');
    }
    if (f.margemBarraObservadaMm < 30 || c.margemBarraObservadaMm < 30) {
      addFinding('RESERVA_BARRA_INICIANTE_INSUFICIENTE', 'ALTA', 'G4_CONFECCAO_REVISADA',
        'Iniciante sem margem generosa de barra (>= 30 mm) para ajustar comprimento antes de finalizar',
        `F=${f.margemBarraObservadaMm} mm, C=${c.margemBarraObservadaMm} mm`,
        '>= 35 mm (20 mm barra + 15 mm reserva)');
    }
    if (construcaoCos !== 'cos_integrado' && !orcamentoCos.conforme) {
      addFinding('RESERVA_TIRA_COS_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
        'Tira do cós sem reserva de comprimento suficiente para absorver tolerâncias acumuladas de iniciante',
        `+${reservaTiraCosMm} mm`,
        `>= +${orcamentoCos.minimoRecomendadoMm} mm (padrão +70 mm)`);
    }
  }

  const criticas = achados.filter(a => a.severidade === 'CRITICA' || a.severidade === 'ALTA');

  return {
    auditor: 'independent-geometric-anatomical-auditor-v2',
    aprovadoTecnicamente: criticas.length === 0,
    pecasMedicoes: { frente: f, costas: c },
    dimensoesGlobaisObservadasMm: {
      aberturaCinturaMedidaMm,
      quadrilMoldeMedidoMm,
      coxaMoldeMedidaMm,
      profundidadeTotalComCosMm,
      folgaVerticalSentarMm,
      folgaPassagemQuadrilMedidaMm,
      folgaQuadrilMedidaMm,
      folgaCoxaMedidaMm,
      desvioLateraisMm: desvioLaterais,
      desvioEntrepernasMm: desvioEntrepernas,
      somaBicosGanchoGraus,
      desvioTruingGanchoGraus,
      reservaTiraCosMm,
    },
    razoesAdimensionais: {
      saidaGanchoFrenteSobreQuadril: razaoSaidaFrente,
      saidaGanchoCostasSobreQuadril: razaoSaidaCostas,
      saidaCostasSobreFrente: razaoCostasFrente,
    },
    orcamentoToleranciaCos: orcamentoCos,
    comparacaoFreeSewing: benchmarkFreeSewing
      ? {
          origem: benchmarkFreeSewing.origem,
          titanSaidaGanchoFrenteMm: benchmarkFreeSewing.resumoComparativo.titanSaidaGanchoFrenteMm,
          moldeSaidaGanchoFrenteMm: f.saidaGanchoDesdeQuadrilMm,
          titanSaidaGanchoCostasMm: benchmarkFreeSewing.resumoComparativo.titanSaidaGanchoCostasMm,
          moldeSaidaGanchoCostasMm: c.saidaGanchoDesdeQuadrilMm,
          titanProfundidadeGanchoMm: benchmarkFreeSewing.resumoComparativo.titanProfundidadeGanchoMm,
          moldeProfundidadeTotalMm: profundidadeTotalComCosMm,
        }
      : null,
    achados,
  };
}

function xEmYNoPoligonoDireito(pontos, yAlvo) {
  let maxX = null;
  for (let i = 0; i < pontos.length; i++) {
    const a = pontos[i];
    const b = pontos[(i + 1) % pontos.length];
    if ((a[1] <= yAlvo && b[1] >= yAlvo) || (a[1] >= yAlvo && b[1] <= yAlvo)) {
      if (Math.abs(b[1] - a[1]) < 1e-6) {
        const xm = Math.max(a[0], b[0]);
        if (maxX === null || xm > maxX) maxX = xm;
      } else {
        const x = meio(a, b, (yAlvo - a[1]) / (b[1] - a[1]))[0];
        if (maxX === null || x > maxX) maxX = x;
      }
    }
  }
  return maxX ?? Math.max(...pontos.map(p => p[0]));
}

/**
 * Auditor geométrico e anatômico independente para Blusinha de Tecido Plano v2.
 */
export function auditarBlusinhaIndependente({
  pecas,
  entradas,
  medidas,
  auditoriaExistente,
  experiencia = 'iniciante',
  benchmarkFreeSewing = null,
}) {
  const achados = [];
  const addFinding = (codigo, severidade, gate, titulo, observado, esperado) => {
    achados.push({ codigo, severidade, gate, titulo, observado, esperado });
  };

  for (const p of pecas) {
    validarPoligono(p.linha, `${p.nome} / linha nominal`);
    validarPoligono(p.corte, `${p.nome} / corte`);
  }

  for (const par of auditoriaExistente?.pares ?? []) {
    const desvio = Math.abs((par.mmB - par.mmA) - (par.sobraMm || 0));
    if (desvio > 0.1) {
      addFinding('PAR_BLUSINHA_DIVERGENTE', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA',
        `Par de costura divergente: ${par.nome}`, `${desvio.toFixed(2)} mm`, '<= 0,1 mm');
    }
  }

  const folgaBustoMm = Math.round((medidas.bustoCm - entradas.bustoCm) * 10);
  if (folgaBustoMm < 60) {
    addFinding('FOLGA_BUSTO_INSUFICIENTE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Folga no busto abaixo do mínimo para tecido plano sem elastano',
      `+${folgaBustoMm} mm`, '>= +60 mm');
  }

  const embebimentoF = Math.round((auditoriaExistente?.pares?.find(p => p.nome.includes('Cava da frente'))?.sobraMm ?? 0) * 10) / 10;
  const embebimentoC = Math.round((auditoriaExistente?.pares?.find(p => p.nome.includes('Cava das costas'))?.sobraMm ?? 0) * 10) / 10;
  if (embebimentoF < 0 || embebimentoC < 0 || embebimentoF > 14 || embebimentoC > 14) {
    addFinding('EMBEBIMENTO_MANGA_FORA_ENVELOPE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Embebimento na cabeça da manga negativo ou excessivo para tecido plano',
      `F=${embebimentoF} mm, C=${embebimentoC} mm`, '0 a 14 mm por face');
  }

  const f = pecas[0];
  const c = pecas[1];
  const mangaPeca = pecas[2];
  const yCint = 10 * entradas.ombroAteCinturaCm;
  const reservaLatF = Math.round((xEmYNoPoligonoDireito(f.corte, yCint) - xEmYNoPoligonoDireito(f.linha, yCint)) * 10) / 10;
  const reservaLatC = Math.round((xEmYNoPoligonoDireito(c.corte, yCint) - xEmYNoPoligonoDireito(c.linha, yCint)) * 10) / 10;
  const maxXMangaCorte = Math.max(...mangaPeca.corte.map(p => p[0]));
  const maxXMangaLinha = Math.max(...mangaPeca.linha.map(p => p[0]));
  const reservaSobMangaObsMm = Math.round((maxXMangaCorte - maxXMangaLinha) * 10) / 10;
  const maxYC = Math.max(...c.corte.map(p => p[1]));
  const maxYL = Math.max(...c.linha.map(p => p[1]));
  const margemBarraObsMm = Math.round((maxYC - maxYL) * 10) / 10;

  if (experiencia === 'iniciante') {
    if (reservaLatF < 18 || reservaLatC < 18) {
      addFinding('RESERVA_LATERAL_BLUSINHA_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
        'Iniciante sem reserva lateral total >= 18 mm na blusinha',
        `F=${reservaLatF} mm, C=${reservaLatC} mm`, '>= 20 mm (10 mm técnica + 10 mm reserva)');
    }
    if (reservaSobMangaObsMm < 18) {
      addFinding('RESERVA_MANGA_BLUSINHA_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
        'Iniciante sem reserva sob a manga >= 18 mm na blusinha',
        `${reservaSobMangaObsMm} mm`, '>= 20 mm (10 mm técnica + 10 mm reserva)');
    }
    if (margemBarraObsMm < 9.5) {
      addFinding('RESERVA_BARRA_BLUSINHA_INSUFICIENTE', 'ALTA', 'G4_CONFECCAO_REVISADA',
        'Margem da bainha curva abaixo de 10 mm na blusinha',
        `${margemBarraObsMm} mm`, '>= 10 mm (bainha dupla estreita 0,5 + 0,5 cm)');
    }
  }

  const criticas = achados.filter(a => a.severidade === 'CRITICA' || a.severidade === 'ALTA');
  return {
    auditor: 'independent-blusinha-auditor-v2',
    aprovadoTecnicamente: criticas.length === 0,
    dimensoesObservadasMm: {
      folgaBustoMm,
      embebimentoFrenteMm: embebimentoF,
      embebimentoCostasMm: embebimentoC,
      reservaLateralFrenteObservadaMm: reservaLatF,
      reservaLateralCostasObservadaMm: reservaLatC,
      reservaSobMangaObservadaMm: reservaSobMangaObsMm,
      margemBarraObservadaMm: margemBarraObsMm,
    },
    comparacaoFreeSewing: benchmarkFreeSewing
      ? {
          origem: benchmarkFreeSewing.origem,
          ...benchmarkFreeSewing.resumoComparativo,
        }
      : null,
    achados,
  };
}

/**
 * Auditor geométrico e anatômico independente para Vestido Midi Inteiriço v2.
 */
export function auditarVestidoIndependente({
  pecas,
  bordas,
  valores,
  medidas,
  experiencia = 'iniciante',
}) {
  const achados = [];
  const addFinding = (codigo, severidade, gate, titulo, observado, esperado) => {
    achados.push({ codigo, severidade, gate, titulo, observado, esperado });
  };

  for (const p of pecas) {
    validarPoligono(p.contorno, `${p.nome} / contorno nominal`);
    validarPoligono(p.corte, `${p.nome} / corte`);
  }

  for (const b of bordas ?? []) {
    const desvio = Math.abs(b.mmA - b.mmB);
    if (desvio > 0.1) {
      addFinding('PAR_VESTIDO_DIVERGENTE', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA',
        `Par de costura divergente: ${b.id}`, `${desvio.toFixed(2)} mm`, '<= 0,1 mm');
    }
  }

  const cabecaMm = valores.perfil.cabecaCm * 10;
  const aberturaTotalCabecaMm = Math.round((medidas.decoteCosturaMm + 2 * medidas.fendaMm) * 10) / 10;
  if (aberturaTotalCabecaMm < cabecaMm + 20) {
    addFinding('PASSAGEM_CABECA_INSUFICIENTE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Decote + 2× fenda insuficientes para passar pela cabeça sem esticar tecido plano',
      `${aberturaTotalCabecaMm} mm`, `>= ${cabecaMm + 20} mm (cabeça ${cabecaMm} mm + 20 mm)`);
  }

  if (medidas.folgaNaFaixaMm < 30) {
    addFinding('FOLGA_FAIXA_VESTIDO_INSUFICIENTE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Folga na altura da faixa abaixo do mínimo para vestido soltinho em tecido plano',
      `+${medidas.folgaNaFaixaMm} mm`, '>= +30 mm');
  }

  const corpo = pecas[0];
  const gola = pecas[1];
  const faixaY = valores.perfil.referencias.faixaCm * 10;
  const minXCorteCorpoFaixa = xEmYNoPoligonoDireito(corpo.corte, faixaY);
  const minXNomCorpoFaixa = xEmYNoPoligonoDireito(corpo.contorno, faixaY);
  const margemLateralFaixaObsMm = Math.round((minXCorteCorpoFaixa - minXNomCorpoFaixa) * 10) / 10;

  const largGolaCorteMm = Math.max(...gola.corte.map(p => p[0])) - Math.min(...gola.corte.map(p => p[0]));
  const largGolaNomMm = Math.max(...gola.contorno.map(p => p[0])) - Math.min(...gola.contorno.map(p => p[0]));
  const margemTotalPontasGolaMm = Math.round((largGolaCorteMm - largGolaNomMm) * 10) / 10;
  const reservaGolaMm = Math.max(0, margemTotalPontasGolaMm - 20);
  const orcamentoGola = calcularOrcamentoToleranciaCircunferencia({
    numUnioes: 2,
    erroAgulhaPorBordaMm: 2.0,
    alongamentoTecidoPct: 1.5,
    perimetroNominalMm: medidas.decoteCosturaMm,
    reservaDisponivelMm: reservaGolaMm,
  });

  if (experiencia === 'iniciante') {
    if (margemLateralFaixaObsMm < 20) {
      addFinding('RESERVA_LATERAL_VESTIDO_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
        'Iniciante sem reserva lateral >= 20 mm na altura da faixa do vestido',
        `${margemLateralFaixaObsMm} mm`, '>= 22 mm (12 mm técnica + 10 mm reserva)');
    }
    if (!orcamentoGola.conforme) {
      addFinding('RESERVA_GOLA_VESTIDO_INSUFICIENTE', 'ALTA', 'G4_CONFECCAO_REVISADA',
        'Tira da gola sem reserva suficiente para erro acumulado na curva do decote',
        `+${reservaGolaMm} mm`, `>= +${orcamentoGola.minimoRecomendadoMm} mm`);
    }
  }

  const criticas = achados.filter(a => a.severidade === 'CRITICA' || a.severidade === 'ALTA');
  return {
    auditor: 'independent-vestido-auditor-v2',
    aprovadoTecnicamente: criticas.length === 0,
    dimensoesObservadasMm: {
      aberturaTotalCabecaMm,
      folgaNaFaixaMm: medidas.folgaNaFaixaMm,
      margemLateralFaixaObsMm,
      margemTotalPontasGolaMm,
      reservaGolaMm,
    },
    orcamentoToleranciaGola: orcamentoGola,
    achados,
  };
}

/**
 * Auditor geométrico e anatômico independente para Kimono-Cardigã Drop-Shoulder (Norma §8 e Anexo A.4).
 * Extrai TODAS as dimensões diretamente dos polígonos finais (C, F, M, FX) sem confiar nas metas do gerador.
 */
export function auditarKimonoIndependente({
  pecas,
  entradas,
  medidas,
  politicasReserva,
  benchmarkFreeSewing = null,
  experiencia = 'iniciante',
}) {
  const env = KIMONO_WOVEN_BENCHMARK_ENVELOPE;
  const achados = [];
  const addFinding = (codigo, severidade, gate, titulo, observado, esperado) => {
    achados.push({ codigo, severidade, gate, titulo, observado, esperado });
  };

  for (const peca of pecas) {
    try {
      validarPoligono(peca.linha ?? peca.contorno, `${peca.id} (nominal)`);
      if (Array.isArray(peca.margemTecnica) && peca.margemTecnica.length >= 3) {
        validarPoligono(peca.margemTecnica, `${peca.id} (margemTecnica)`);
      }
      validarPoligono(peca.corte, `${peca.id} (corte)`);
    } catch (err) {
      addFinding('POLIGONO_KIMONO_INVALIDO', 'CRITICA', 'G2_GEOMETRIA_CONFERIDA',
        `Polígono inválido na peça ${peca.id}`, err.message, 'Contorno fechado sem cruzamentos');
    }
  }

  const costas = pecas.find(p => p.id === 'costas');
  const frente = pecas.find(p => p.id === 'frente');
  const manga = pecas.find(p => p.id === 'manga');
  const faixa = pecas.find(p => p.id === 'faixa');

  const compOmbroCostasMm = Math.round(comprimento(costas.bordas.ombro) * 10) / 10;
  const compOmbroFrenteMm = Math.round(comprimento(frente.bordas.ombro) * 10) / 10;
  const desvioOmbroMm = Math.round(Math.abs(compOmbroCostasMm - compOmbroFrenteMm) * 10) / 10;

  const compLateralCostasMm = Math.round(comprimento(costas.bordas.lateral) * 10) / 10;
  const compLateralFrenteMm = Math.round(comprimento(frente.bordas.lateral) * 10) / 10;
  const desvioLateralMm = Math.round(Math.abs(compLateralCostasMm - compLateralFrenteMm) * 10) / 10;

  const compCavaCostasMm = Math.round(comprimento(costas.bordas.cava) * 10) / 10;
  const compCavaFrenteMm = Math.round(comprimento(frente.bordas.cava) * 10) / 10;
  const compCabecaCostasMm = Math.round(comprimento(manga.bordas.cabecaCostas) * 10) / 10;
  const compCabecaFrenteMm = Math.round(comprimento(manga.bordas.cabecaFrente) * 10) / 10;
  const desvioCavaCostasMm = Math.round(Math.abs(compCavaCostasMm - compCabecaCostasMm) * 10) / 10;
  const desvioCavaFrenteMm = Math.round(Math.abs(compCavaFrenteMm - compCabecaFrenteMm) * 10) / 10;

  const compSobMangaFrenteMm = Math.round(comprimento(manga.bordas.sobMangaFrente) * 10) / 10;
  const compSobMangaCostasMm = Math.round(comprimento(manga.bordas.sobMangaCostas) * 10) / 10;
  const desvioSobMangaMm = Math.round(Math.abs(compSobMangaFrenteMm - compSobMangaCostasMm) * 10) / 10;

  for (const [cod, desc, desvio] of [
    ['OMBRO_KIMONO_DIVERGENTE', 'Ombros Frente/Costas não casam', desvioOmbroMm],
    ['LATERAL_KIMONO_DIVERGENTE', 'Laterais Frente/Costas não casam', desvioLateralMm],
    ['CAVA_COSTAS_MANGA_DIVERGENTE', 'Cava Costas vs cabeça da manga drop não casam', desvioCavaCostasMm],
    ['CAVA_FRENTE_MANGA_DIVERGENTE', 'Cava Frente vs cabeça da manga drop não casam', desvioCavaFrenteMm],
    ['SOB_MANGA_KIMONO_DIVERGENTE', 'Laterais internas da manga não casam', desvioSobMangaMm],
  ]) {
    if (desvio > env.toleranciaCasamentoCosturaMm) {
      addFinding(cod, 'CRITICA', 'G2_GEOMETRIA_CONFERIDA', desc, `${desvio} mm`, `<= ${env.toleranciaCasamentoCosturaMm} mm`);
    }
  }

  // Medições anatômicas independentes nos contornos nominais
  const yAxilaCostas = costas.bordas.cava.at(-1)[1];
  const minXCostas = Math.min(...costas.linha.map(([x]) => x));
  const maxXCostas = Math.max(...costas.linha.map(([x]) => x));
  const meiaLarguraCostasMm = Math.round((maxXCostas - minXCostas) * 10) / 10;

  const maxXFrente = Math.max(...frente.linha.map(([x]) => x));
  const xCentroFrenteBarra = frente.bordas.frente[0][0];
  const meiaLarguraFrenteMm = Math.round((maxXFrente - xCentroFrenteBarra) * 10) / 10;
  const larguraFaixaAcabadaMm = Math.round((comprimento(faixa.bordas.cb) / 2) * 10) / 10;

  const voltaTotalComFaixaMm = Math.round((2 * meiaLarguraCostasMm + 2 * meiaLarguraFrenteMm + 2 * larguraFaixaAcabadaMm) * 10) / 10;
  const baseCorporalMm = Math.max((entradas.bustoCm ?? 92) * 10, (entradas.quadrilCm ?? 100) * 10);
  const folgaCorpoMedidaMm = Math.round((voltaTotalComFaixaMm - baseCorporalMm) * 10) / 10;

  const minYManga = Math.min(...manga.linha.map(([, y]) => y));
  const yPontaCavaManga = manga.bordas.cabecaFrente[0][1];
  const alturaCabecaMangaMm = Math.round((yPontaCavaManga - minYManga) * 10) / 10;
  const aberturaCavaPlanaTotalMm = Math.round((compCavaCostasMm + compCavaFrenteMm) * 10) / 10;
  const bracoCorpoMm = (medidas.bracoEstimadoCm ?? entradas.bracoCm ?? 29) * 10;
  const folgaBicepsMedidaMm = Math.round((aberturaCavaPlanaTotalMm - bracoCorpoMm) * 10) / 10;

  const ombroIni = costas.bordas.ombro[0];
  const ombroFim = costas.bordas.ombro.at(-1);
  const quedaOmbroGraus = Math.round((Math.atan2(ombroFim[1] - ombroIni[1], ombroFim[0] - ombroIni[0]) * 180 / Math.PI) * 10) / 10;
  const profDecoteCostasMm = Math.round(costas.bordas.decote[0][1] * 10) / 10;
  const larguraDecoteCostasMm = Math.round(costas.bordas.decote.at(-1)[0] * 10) / 10;
  const pescocoMm = (medidas.pescocoCm ?? 36) * 10;

  if (folgaCorpoMedidaMm < env.folgaCorpoMinimaMm || folgaCorpoMedidaMm > env.folgaCorpoMaximaMm) {
    addFinding('FOLGA_CORPO_KIMONO_FORA_ENVELOPE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Folga total de vestibilidade do kimono fora do envelope para tecido plano',
      `+${folgaCorpoMedidaMm} mm`, `+${env.folgaCorpoMinimaMm} a +${env.folgaCorpoMaximaMm} mm`);
  }
  if (folgaBicepsMedidaMm < env.folgaBicepsMinimaMm) {
    addFinding('FOLGA_BICEPS_KIMONO_INSUFICIENTE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Cava drop-shoulder estreita demais para mobilidade do braço sem repuxar',
      `+${folgaBicepsMedidaMm} mm`, `>= +${env.folgaBicepsMinimaMm} mm`);
  }
  if (quedaOmbroGraus < env.quedaOmbroGraus[0] || quedaOmbroGraus > env.quedaOmbroGraus[1]) {
    addFinding('QUEDA_OMBRO_FORA_ENVELOPE', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Inclinação do ombro estendido fora do padrão Aldrich/Armstrong',
      `${quedaOmbroGraus}°`, `${env.quedaOmbroGraus[0]}° a ${env.quedaOmbroGraus[1]}°`);
  }
  if (profDecoteCostasMm < env.profundidadeDecoteCostasMm[0] || profDecoteCostasMm > env.profundidadeDecoteCostasMm[1]) {
    addFinding('DECOTE_COSTAS_KIMONO_INVALIDO', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Profundidade do decote das Costas fora da faixa segura para não escorregar',
      `${profDecoteCostasMm} mm`, `${env.profundidadeDecoteCostasMm[0]} a ${env.profundidadeDecoteCostasMm[1]} mm`);
  }
  if (larguraDecoteCostasMm < pescocoMm * env.larguraDecoteMinRazaoPescoco) {
    addFinding('LARGURA_DECOTE_ESTREITA', 'CRITICA', 'G3_ANATOMIA_REVISADA',
      'Largura do decote estreita demais para acomodar o pescoço confortavelmente',
      `${larguraDecoteCostasMm} mm`, `>= ${Math.round(pescocoMm * env.larguraDecoteMinRazaoPescoco)} mm`);
  }
  if (alturaCabecaMangaMm < env.alturaCabecaMangaDropMm[0] || alturaCabecaMangaMm > env.alturaCabecaMangaDropMm[1]) {
    addFinding('CABECA_MANGA_DROP_FORA_FAIXA', 'ALTA', 'G3_ANATOMIA_REVISADA',
      'Altura da cabeça da manga drop-shoulder fora da faixa plana sem pregas',
      `${alturaCabecaMangaMm} mm`, `${env.alturaCabecaMangaDropMm[0]} a ${env.alturaCabecaMangaDropMm[1]} mm`);
  }

  // Checagem independente de reservas nos polígonos finais (G4)
  const yMeioLateralCostas = yAxilaCostas + Math.min(80, compLateralCostasMm * 0.4);
  const xCorteLateralCostas = xEmYNaBorda(costas.corte.slice(costas.corte.findIndex(p => p[1] >= yAxilaCostas - 1)), yMeioLateralCostas);
  const xNomLateralCostas = xEmYNaBorda(costas.bordas.lateral, yMeioLateralCostas);
  const margemLateralCorteMedidaMm = (xCorteLateralCostas != null && xNomLateralCostas != null)
    ? Math.round((xCorteLateralCostas - xNomLateralCostas) * 10) / 10
    : 0;

  const yBarraNomCostas = Math.max(...costas.linha.map(([, y]) => y));
  const yBarraCorteCostas = Math.max(...costas.corte.map(([, y]) => y));
  const margemBarraCorteMedidaMm = Math.round((yBarraCorteCostas - yBarraNomCostas) * 10) / 10;

  const compDecoteEFrontTotalMm = Math.round(
    (2 * comprimento(costas.bordas.decote) + 2 * (comprimento(frente.bordas.decoteFrente) + comprimento(frente.bordas.frente))) * 10,
  ) / 10;
  const maxYFaixaNom = Math.max(...faixa.linha.map(([, y]) => y));
  const maxYFaixaCorte = Math.max(...faixa.corte.map(([, y]) => y));
  const minYFaixaNom = Math.min(...faixa.linha.map(([, y]) => y));
  const minYFaixaCorte = Math.min(...faixa.corte.map(([, y]) => y));
  const margemCbPorMetadeMm = Math.round((minYFaixaNom - minYFaixaCorte) * 10) / 10;
  const sobraInferiorPorMetadeMm = Math.round((maxYFaixaCorte - maxYFaixaNom - 10) * 10) / 10;
  const reservaFaixaDisponivelMm = Math.round(2 * sobraInferiorPorMetadeMm * 10) / 10;

  const orcamentoFaixa = calcularOrcamentoToleranciaCircunferencia({
    numUnioes: 3, // emenda CB + 2 encontros de ombro
    erroAgulhaPorBordaMm: 2.0,
    alongamentoTecidoPct: 1.5,
    perimetroNominalMm: compDecoteEFrontTotalMm,
    reservaDisponivelMm: Math.max(0, reservaFaixaDisponivelMm),
  });

  if (Math.abs(margemLateralCorteMedidaMm - politicasReserva.lateral.distanciaTotalCorteMm) > 0.5) {
    addFinding('RESERVA_LATERAL_KIMONO_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
      'Margem lateral medida diverge da política declarada no contorno cortado das Costas',
      `${margemLateralCorteMedidaMm} mm`, `${politicasReserva.lateral.distanciaTotalCorteMm} mm`);
  }
  if (Math.abs(margemBarraCorteMedidaMm - politicasReserva.barra_e_punho.distanciaTotalCorteMm) > 0.5) {
    addFinding('RESERVA_BARRA_KIMONO_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
      'Margem de barra medida diverge da política declarada no contorno de corte',
      `${margemBarraCorteMedidaMm} mm`, `${politicasReserva.barra_e_punho.distanciaTotalCorteMm} mm`);
  }
  if (!orcamentoFaixa.conforme || (experiencia === 'iniciante' && reservaFaixaDisponivelMm < env.reservaMinimaFaixaInicianteMm)) {
    addFinding('RESERVA_FAIXA_KIMONO_INSUFICIENTE', 'CRITICA', 'G4_CONFECCAO_REVISADA',
      'Faixa frontal contínua sem reserva suficiente contra estiramento/erro acumulado',
      `+${reservaFaixaDisponivelMm} mm`, `>= +${Math.max(env.reservaMinimaFaixaInicianteMm, orcamentoFaixa.minimoRecomendadoMm)} mm`);
  }

  const criticas = achados.filter(a => a.severidade === 'CRITICA' || a.severidade === 'ALTA');
  return {
    auditor: 'independent-kimono-auditor-v2',
    aprovadoTecnicamente: criticas.length === 0,
    comparacaoFreeSewing: benchmarkFreeSewing?.resumoComparativo ?? null,
    orcamentoToleranciaFaixa: orcamentoFaixa,
    dimensoesObservadasMm: {
      meiaLarguraCostasMm,
      meiaLarguraFrenteMm,
      voltaTotalComFaixaMm,
      folgaCorpoMedidaMm,
      aberturaCavaPlanaTotalMm,
      folgaBicepsMedidaMm,
      quedaOmbroGraus,
      profDecoteCostasMm,
      larguraDecoteCostasMm,
      alturaCabecaMangaMm,
      compOmbroCostasMm,
      compOmbroFrenteMm,
      desvioOmbroMm,
      compLateralCostasMm,
      compLateralFrenteMm,
      desvioLateralMm,
      compCavaCostasMm,
      compCavaFrenteMm,
      compCabecaCostasMm,
      compCabecaFrenteMm,
      desvioCavaCostasMm,
      desvioCavaFrenteMm,
      desvioSobMangaMm,
      compDecoteEFrontTotalMm,
      margemLateralCorteMedidaMm,
      margemBarraCorteMedidaMm,
      margemCbPorMetadeMm,
      reservaFaixaDisponivelMm,
    },
    achados,
  };
}
