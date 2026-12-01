import { ReservePolicySchema } from '../domain/contracts.mjs';

/**
 * Motor transversal de Reservas de Segurança para Iniciante e Orçamento de Tolerâncias (Norma §9 e Anexo A.4).
 * Garante que a linha nominal de costura NUNCA seja alterada ao adicionar reservas de corte/ajuste.
 */

export const RESERVA_COS_INICIANTE_MM = 70; // +7,0 cm extras na tira reta do cós para medir/ajustar no short montado

/**
 * Calcula o orçamento de tolerância acumulada para um perímetro formado por n uniões simples.
 * Fórmula da Norma Anexo A.4: ΔP ≈ 2 * n * e + alongamento de viés/tecido.
 */
export function calcularOrcamentoToleranciaCircunferencia({
  numUnioes = 4,
  erroAgulhaPorBordaMm = 2.5,
  alongamentoTecidoPct = 1.2,
  perimetroNominalMm,
  reservaDisponivelMm,
}) {
  const perdaPorCosturaMm = 2 * numUnioes * erroAgulhaPorBordaMm;
  const variacaoAlongamentoMm = Math.round(perimetroNominalMm * (alongamentoTecidoPct / 100) * 10) / 10;
  const piorCasoDesvioMm = Math.round((perdaPorCosturaMm + variacaoAlongamentoMm) * 10) / 10;
  const margemManuseioMm = 20;
  const minimoRecomendadoMm = Math.ceil(piorCasoDesvioMm + margemManuseioMm);
  const conforme = reservaDisponivelMm >= minimoRecomendadoMm;
  return {
    numUnioes,
    erroAgulhaPorBordaMm,
    alongamentoTecidoPct,
    perdaPorCosturaMm,
    variacaoAlongamentoMm,
    piorCasoDesvioMm,
    margemManuseioMm,
    minimoRecomendadoMm,
    reservaDisponivelMm,
    conforme,
    resumo: conforme
      ? `Reserva de +${(reservaDisponivelMm / 10).toFixed(1)} cm cobre pior caso de desvio doméstico (${(piorCasoDesvioMm / 10).toFixed(1)} cm) + manuseio.`
      : `Reserva insuficiente (+${(reservaDisponivelMm / 10).toFixed(1)} cm < ${(minimoRecomendadoMm / 10).toFixed(1)} cm recomendados para ${numUnioes} uniões).`,
  };
}

/**
 * Gera a política de margem técnica + reserva de ajuste por região anatômica do short.
 * Pode ser estendida para blusinhas, vestidos e saias com os mesmos papéis estruturais.
 */
export function construirPoliticasReservaShort({
  experienciaPerfil,
  mCfg,
  construcaoCos,
  desativarReservaLateral = false,
}) {
  const inicianteOuModoSeg = experienciaPerfil.modoSegurancaObrigatorio;
  const reservaLateralMm = inicianteOuModoSeg
    ? 10
    : (desativarReservaLateral ? 0 : 5);
  const reservaEntrepernaMm = inicianteOuModoSeg ? 5 : 0;
  const reservaBarraMm = inicianteOuModoSeg ? 15 : 0;
  const reservaCosComprimentoMm = construcaoCos === 'cos_integrado'
    ? 0
    : (inicianteOuModoSeg ? RESERVA_COS_INICIANTE_MM : 30);

  const politicas = {
    lateral: ReservePolicySchema.parse({
      regiao: 'lateral',
      margemTecnicaMm: mCfg.lateral,
      reservaAjusteMm: reservaLateralMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.5,
      distanciaTotalCorteMm: mCfg.lateral + reservaLateralMm,
      momentoDeAparar: reservaLateralMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: reservaLateralMm > 0
        ? `Margem técnica ${mCfg.lateral} mm + ${reservaLateralMm} mm de reserva lateral permitem soltar até +${(reservaLateralMm * 4) / 10} cm no quadril/coxa na prova antes do acabamento definitivo.`
        : 'Perfil experiente optou por corte sem reserva adicional na lateral.',
    }),
    interna: ReservePolicySchema.parse({
      regiao: 'entreperna',
      margemTecnicaMm: mCfg.interna,
      reservaAjusteMm: reservaEntrepernaMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: mCfg.interna + reservaEntrepernaMm,
      momentoDeAparar: reservaEntrepernaMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: reservaEntrepernaMm > 0
        ? `Margem técnica ${mCfg.interna} mm + ${reservaEntrepernaMm} mm de reserva na entreperna para ajuste de conforto nas coxas na prova.`
        : 'Corte direto na margem técnica da entreperna.',
    }),
    gancho: ReservePolicySchema.parse({
      regiao: 'curva_gancho',
      margemTecnicaMm: mCfg.gancho,
      reservaAjusteMm: 0,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 1.5,
      distanciaTotalCorteMm: mCfg.gancho,
      momentoDeAparar: 'nao_aplicavel_justificado',
      justificativa: 'Curva côncava fechada do gancho NÃO recebe excesso de margem (> 15 mm) porque sobra excessiva trava o giro sob a sapatilha e cria pregas na virilha. A recuperação na prova ocorre via montagem reversível e reserva das laterais/entrepernas.',
    }),
    cintura: ReservePolicySchema.parse({
      regiao: 'cintura_topo',
      margemTecnicaMm: mCfg.cintura,
      reservaAjusteMm: 0,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: mCfg.cintura,
      momentoDeAparar: 'nao_aplicavel_justificado',
      justificativa: 'A união superior ao cós mantém margem precisa de 10 mm para evitar volume sob o elástico; a tolerância de perímetro é absorvida pela reserva de comprimento da tira do cós (+70 mm).',
    }),
    barra: ReservePolicySchema.parse({
      regiao: 'barra',
      margemTecnicaMm: mCfg.barra,
      reservaAjusteMm: reservaBarraMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: mCfg.barra + reservaBarraMm,
      momentoDeAparar: reservaBarraMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: reservaBarraMm > 0
        ? `Barra de ${mCfg.barra} mm + ${reservaBarraMm} mm de reserva permitem testar e acertar o comprimento no espelho antes de dobrar definitivamente.`
        : 'Barra na margem técnica padrão de 20 mm.',
    }),
    tira_cos: ReservePolicySchema.parse({
      regiao: 'tira_cos_comprimento',
      margemTecnicaMm: mCfg.cintura,
      reservaAjusteMm: 0,
      reservaCorteMm: reservaCosComprimentoMm,
      toleranciaCosturaMm: 3.0,
      distanciaTotalCorteMm: mCfg.cintura + reservaCosComprimentoMm,
      momentoDeAparar: construcaoCos === 'cos_integrado' ? 'nao_aplicavel_justificado' : 'apos_medir_corpo_montado',
      justificativa: construcaoCos === 'cos_integrado'
        ? 'Cós integrado dobra o topo do próprio corpo (não há tira separada nem risco de faltar comprimento na emenda).'
        : `Tira cortada com +${reservaCosComprimentoMm / 10} cm de reserva de segurança no comprimento; medir diretamente no short fechado/provado e só então fechar o anel e aparar a sobra.`,
    }),
  };

  return politicas;
}

/**
 * Política transversal de margem técnica + reserva de segurança para Blusinha de Tecido Plano.
 */
export function construirPoliticasReservaBlusinha({ experienciaPerfil, mCfg }) {
  const seg = Boolean(experienciaPerfil?.modoSegurancaObrigatorio);
  const resLateralMm = seg ? 10 : 0;
  const resOmbroMm = seg ? 5 : 0;
  return {
    lateral: ReservePolicySchema.parse({
      regiao: 'lateral_busto_cintura',
      margemTecnicaMm: mCfg.reta,
      reservaAjusteMm: resLateralMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.5,
      distanciaTotalCorteMm: mCfg.reta + resLateralMm,
      momentoDeAparar: resLateralMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: resLateralMm > 0
        ? `Margem técnica ${mCfg.reta} mm + ${resLateralMm} mm de reserva lateral permitem soltar até +${(resLateralMm * 4) / 10} cm no busto/cintura na prova antes de fechar definitivo.`
        : 'Corte direto na margem estrutural padrão.',
    }),
    ombro: ReservePolicySchema.parse({
      regiao: 'ombro',
      margemTecnicaMm: mCfg.reta,
      reservaAjusteMm: resOmbroMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: mCfg.reta + resOmbroMm,
      momentoDeAparar: resOmbroMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: resOmbroMm > 0
        ? `Margem ${mCfg.reta} mm + ${resOmbroMm} mm de reserva no ombro permitem ajustar queda ou altura do decote/cava na prova.`
        : 'Margem direta no ombro.',
    }),
    cava: ReservePolicySchema.parse({
      regiao: 'cava_e_cabeca_manga',
      margemTecnicaMm: mCfg.curva,
      reservaAjusteMm: 0,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 1.5,
      distanciaTotalCorteMm: mCfg.curva,
      momentoDeAparar: 'nao_aplicavel_justificado',
      justificativa: 'Curva fechada da cava e cabeça da manga NÃO recebem excesso de largura porque margem > 15 mm impede o encaixe suave e gera pregas na axila.',
    }),
    sob_manga: ReservePolicySchema.parse({
      regiao: 'costura_sob_manga',
      margemTecnicaMm: mCfg.reta,
      reservaAjusteMm: resLateralMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: mCfg.reta + resLateralMm,
      momentoDeAparar: resLateralMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: resLateralMm > 0
        ? `Acompanha a reserva lateral (+${resLateralMm} mm) para soltar o contorno do braço/axila junto com a lateral do corpo se necessário.`
        : 'Margem direta sob a manga.',
    }),
    barra: ReservePolicySchema.parse({
      regiao: 'barra_blusinha',
      margemTecnicaMm: mCfg.borda,
      reservaAjusteMm: 0,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: mCfg.borda,
      momentoDeAparar: 'nao_aplicavel_justificado',
      justificativa: 'Bainha curva estreita (0,5 + 0,5 cm) tangente à vista frontal de botões mantém 10 mm para dobrar sem pregas nem alargar o transpasse; ajuste o comprimento pelo parâmetro comprimentoCm antes de cortar e use as reservas estruturais (+1,0 cm lateral, +0,5 cm ombro e +1,0 cm sob-manga) na prova reversível.',
    }),
  };
}

/**
 * Política transversal de margem técnica + reserva de segurança para Vestido Midi Inteiriço.
 */
export function construirPoliticasReservaVestido({
  experienciaPerfil,
  margemLateralTecnicaMm,
  margemProvaMm = 15,
  margemGolaMm = 10,
}) {
  const seg = Boolean(experienciaPerfil?.modoSegurancaObrigatorio);
  const resLateralMm = seg ? 10 : 0;
  const resSobBracoMm = seg ? 5 : 0;
  const resGolaCadaPontaMm = seg ? 20 : 0;
  return {
    lateral: ReservePolicySchema.parse({
      regiao: 'lateral_vestido',
      margemTecnicaMm: margemLateralTecnicaMm,
      reservaAjusteMm: resLateralMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.5,
      distanciaTotalCorteMm: margemLateralTecnicaMm + resLateralMm,
      momentoDeAparar: resLateralMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: resLateralMm > 0
        ? `Margem técnica ${margemLateralTecnicaMm} mm + ${resLateralMm} mm de reserva lateral permitem soltar até +${(resLateralMm * 4) / 10} cm no busto/cintura durante a prova.`
        : 'Corte direto na margem técnica lateral.',
    }),
    sob_braco: ReservePolicySchema.parse({
      regiao: 'curva_sob_braco',
      margemTecnicaMm: margemLateralTecnicaMm,
      reservaAjusteMm: resSobBracoMm,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.0,
      distanciaTotalCorteMm: margemLateralTecnicaMm + resSobBracoMm,
      momentoDeAparar: resSobBracoMm > 0 ? 'apos_prova_g7' : 'nao_aplicavel_justificado',
      justificativa: resSobBracoMm > 0
        ? `Margem técnica ${margemLateralTecnicaMm} mm + ${resSobBracoMm} mm sob o braço acompanham eventual soltura da lateral mantendo conforto na axila.`
        : 'Margem direta sob o braço.',
    }),
    barra_prova: ReservePolicySchema.parse({
      regiao: 'barra_prova',
      margemTecnicaMm: margemProvaMm,
      reservaAjusteMm: 0,
      reservaCorteMm: 0,
      toleranciaCosturaMm: 2.5,
      distanciaTotalCorteMm: margemProvaMm,
      momentoDeAparar: 'apos_prova_g7',
      justificativa: `Margem dedicada de prova de comprimento (${margemProvaMm} mm) antes de acoplar o comprimento final da saia.`,
    }),
    gola_comprimento: ReservePolicySchema.parse({
      regiao: 'tira_gola_comprimento',
      margemTecnicaMm: margemGolaMm,
      reservaAjusteMm: 0,
      reservaCorteMm: 2 * resGolaCadaPontaMm,
      toleranciaCosturaMm: 2.5,
      distanciaTotalCorteMm: margemGolaMm + 2 * resGolaCadaPontaMm,
      momentoDeAparar: seg ? 'apos_medir_corpo_montado' : 'nao_aplicavel_justificado',
      justificativa: seg
        ? `Tira da gola cortada com +${(2 * resGolaCadaPontaMm) / 10} cm extras (+${resGolaCadaPontaMm} mm por ponta CF) para absorver erro acumulado do decote em curva antes de fechar as pontas.`
        : 'Margem padrão de 10 mm nas pontas da gola.',
    }),
  };
}
