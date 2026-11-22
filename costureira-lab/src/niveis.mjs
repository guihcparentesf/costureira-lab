import { z } from 'zod';

export const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
export const NIVEL_PADRAO = 'iniciante';

const ALIAS_NIVEL = Object.freeze({
  iniciante: 'iniciante',
  padrao: 'iniciante',
  '1': 'iniciante',
  nivel_1: 'iniciante',
  nivel1: 'iniciante',
  intermediario: 'intermediario',
  medio: 'intermediario',
  '2': 'intermediario',
  nivel_2: 'intermediario',
  nivel2: 'intermediario',
  avancado: 'avancado',
  alta_costura: 'avancado',
  '3': 'avancado',
  nivel_3: 'avancado',
  nivel3: 'avancado',
});

export function normalizarNivel(valor) {
  if (valor === undefined || valor === null || valor === '') return undefined;
  const limpo = String(valor)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_');
  return ALIAS_NIVEL[limpo] ?? limpo;
}

export const nivelSchema = z.preprocess(
  normalizarNivel,
  z.enum(NIVEIS).default(NIVEL_PADRAO),
);

export const PERFIS_NIVEL = Object.freeze({
  iniciante: Object.freeze({
    id: 'iniciante',
    numero: 1,
    aliasLegado: 'padrao',
    rotuloCurto: 'Nível 1 · Iniciante',
    rotuloCompleto: 'Nível 1 · Iniciante (Costura Simples)',
    resumo: 'Todas as costuras têm margem simples de 1 cm (direito com direito) com acabamento em zigue-zague ou chuleado, cós dobrado direto e barra de 2 cm.',
    margensPorPapelMm: Object.freeze({
      reta_estrutural: 10,
      curva_fechada: 10,
      acabamento_borda: 10,
      barra: 20,
    }),
    folgaEmbutidoCosMm: 0,
    usaFrancesa: false,
    requerViesCurva: false,
    cosEmbutido: false,
    tomDidatico: 'cotidiano',
  }),
  intermediario: Object.freeze({
    id: 'intermediario',
    numero: 2,
    aliasLegado: 'medio',
    rotuloCurto: 'Nível 2 · Intermediário',
    rotuloCompleto: 'Nível 2 · Intermediário (Costura Francesa nas Pernas)',
    resumo: 'Costura Francesa de 1,5 cm (0,5 + 1,0 cm) nas costuras retas das pernas para esconder os fios sem overloque, mantendo curvas fechadas e cós com montagem prática de 1 cm.',
    margensPorPapelMm: Object.freeze({
      reta_estrutural: 15,
      curva_fechada: 10,
      acabamento_borda: 10,
      barra: 20,
    }),
    folgaEmbutidoCosMm: 0,
    usaFrancesa: true,
    requerViesCurva: false,
    cosEmbutido: false,
    tomDidatico: 'pratico',
  }),
  avancado: Object.freeze({
    id: 'avancado',
    numero: 3,
    aliasLegado: 'alta_costura',
    rotuloCurto: 'Nível 3 · Avançado',
    rotuloCompleto: 'Nível 3 · Avançado (Alta Costura — Francesa + Hong Kong + Cós Embutido)',
    resumo: 'Avesso 100% embutido sem zigue-zague nem overloque: Costura Francesa (1,5 cm) nas costuras retas, Viés Fino Hong Kong a 45° nas curvas de 1,5 cm e Cós Embutido com dobra interna (+3 mm).',
    margensPorPapelMm: Object.freeze({
      reta_estrutural: 15,
      curva_fechada: 15,
      acabamento_borda: 10,
      barra: 20,
    }),
    folgaEmbutidoCosMm: 3,
    usaFrancesa: true,
    requerViesCurva: true,
    cosEmbutido: true,
    tomDidatico: 'atelier',
  }),
});

export function obterPerfilNivel(nivel = NIVEL_PADRAO) {
  const norm = normalizarNivel(nivel) ?? NIVEL_PADRAO;
  const perfil = PERFIS_NIVEL[norm];
  if (!perfil) {
    throw new Error(`Nível de peça inválido: "${nivel}". Escolha iniciante, intermediario ou avancado.`);
  }
  return perfil;
}

export function margensPorPapeis(nivel, mapaBordaParaPapel) {
  const perfil = obterPerfilNivel(nivel);
  const saida = {};
  for (const [borda, papel] of Object.entries(mapaBordaParaPapel)) {
    const valor = perfil.margensPorPapelMm[papel];
    if (valor === undefined) {
      throw new Error(`Papel estrutural desconhecido para "${borda}": "${papel}".`);
    }
    saida[borda] = valor;
  }
  return saida;
}

export function nivelParaAliasLegado(nivel) {
  return obterPerfilNivel(nivel).aliasLegado;
}
