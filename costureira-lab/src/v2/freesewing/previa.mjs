import { about, designs, optionalMeasurements, requiredMeasurements } from '@freesewing/collection';
import { cisFemaleAdult34, cisMaleAdult38 } from '@freesewing/models';
import { z } from 'zod';
import { obterDesignFreeSewing, VERSAO_FREESEWING } from './catalogo.mjs';

const AVISO = 'ESTUDO GEOMÉTRICO · SEM ESCALA · NÃO USAR PARA CORTAR';
const PERFIS = Object.freeze({ adulto: cisFemaleAdult34, adulto_2: cisMaleAdult38 });
const MEDIDAS_ANGULARES = new Set(['shoulderSlope']);
const contornoSvg = /^[mMlLhHvVcCsSqQtTaAzZ0-9eE+.,\s-]+$/;
const transformacaoSvg = /^(?:(?:translate|rotate|scale|matrix|skewX|skewY)\([-+,\.\d\seE]+\)\s*)+$/;
const cabecaSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480" role="img" aria-labelledby="titulo-previa">';

export const pedidoPreviaFreeSewing = z.object({
  id: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9-]{0,60}$/),
  medidas: z.record(z.number().finite()).optional(),
  perfil: z.enum(['adulto', 'adulto_2']).optional(),
}).strict();

const escapar = valor => String(valor).replace(/[&<>"']/g, letra => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[letra]);

export function consultarModeloFreeSewing(id) {
  const design = obterDesignFreeSewing(id);
  if (!design) throw new Error('Projeto não encontrado no catálogo FreeSewing.');
  const classe = designs[design.id];
  const publicado = about[design.id];
  if (typeof classe !== 'function' || publicado?.version !== VERSAO_FREESEWING) {
    throw new Error('A versão do projeto não corresponde ao inventário local.');
  }
  return {
    ...design,
    credito: { desenho: publicado.design ?? '', codigo: publicado.code ?? '' },
    medidasObrigatorias: [...requiredMeasurements[design.id]],
    medidasOpcionais: [...optionalMeasurements[design.id]],
    componentes: design.tipo === 'componentes' ? Object.keys(classe.patternConfig.parts) : [],
    permitePrevia: design.tipo !== 'componentes',
    podeCortar: false,
  };
}

function escolherMedidas(pedido, modelo) {
  const chaves = [...new Set([...modelo.medidasObrigatorias, ...modelo.medidasOpcionais])];
  if (!pedido.medidas) {
    if (modelo.id === 'otis') {
      return { valores: { waist: 435 }, origem: 'infantil_ficticio' };
    }
    const perfil = pedido.perfil ?? 'adulto';
    const valores = Object.fromEntries(chaves.filter(chave => Number.isFinite(PERFIS[perfil][chave]))
      .map(chave => [chave, PERFIS[perfil][chave]]));
    return { valores, origem: perfil + '_ficticio' };
  }
  const faltam = modelo.medidasObrigatorias.filter(chave => !Object.hasOwn(pedido.medidas, chave));
  if (faltam.length) throw new Error('Faltam medidas obrigatórias: ' + faltam.join(', '));
  for (const [chave, valor] of Object.entries(pedido.medidas)) {
    if (!chaves.includes(chave)) throw new Error('Medida não usada neste projeto: ' + chave);
    const aceitaZero = MEDIDAS_ANGULARES.has(chave);
    if (valor < (aceitaZero ? 0 : 1) || valor > (aceitaZero ? 90 : 5000)) {
      throw new Error('Medida fora da faixa da prévia: ' + chave);
    }
  }
  return { valores: pedido.medidas, origem: 'informadas' };
}

function contornosDaPeca(peca) {
  const contornos = Object.values(peca.paths).filter(caminho =>
    !caminho.hidden && typeof caminho.d === 'string' && /[lLhHvVcCsSqQtTaA]/.test(caminho.d))
    .map(({ d }) => {
      if (!contornoSvg.test(d)) throw new Error('Traçado com coordenada inválida.');
      return '<path d="' + d + '"/>';
    });
  for (const ponto of Object.values(peca.points)) {
    for (const raio of ponto.attributes.circle ?? []) {
      if (!Number.isFinite(ponto.x) || !Number.isFinite(ponto.y) || !Number.isFinite(raio) || raio <= 0) {
        throw new Error('Círculo com coordenada ou raio inválido.');
      }
      contornos.push('<circle cx="' + ponto.x + '" cy="' + ponto.y + '" r="' + raio + '"/>');
    }
  }
  const transformacao = peca.attributes.list.transform?.join(' ');
  if (transformacao && !transformacaoSvg.test(transformacao)) throw new Error('Transformação inesperada na peça.');
  return transformacao ? '<g transform="' + transformacao + '">' + contornos.join('') + '</g>' : contornos.join('');
}

function desenharPrancha(pattern, nome) {
  const { width, height, stacks } = pattern.getRenderProps();
  const logs = pattern.getLogs();
  const erros = [...logs.pattern.error, ...logs.sets.flatMap(conjunto => conjunto.error)];
  if (erros.length || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('O FreeSewing não gerou um traçado utilizável com essas configurações.');
  }

  const partes = [];
  const desenho = [];
  for (const stack of Object.values(stacks)) {
    const contornos = stack.parts.filter(peca => !peca.hidden).map(contornosDaPeca).join('');
    if (!contornos.includes('<path ') && !contornos.includes('<circle ')) continue;
    const transformacao = stack.attributes.list.transform?.join(' ') ?? '';
    if (transformacao && !transformacaoSvg.test(transformacao)) throw new Error('Transformação inesperada na prancha.');
    partes.push(stack.name);
    desenho.push('<g transform="' + transformacao + '">' + contornos + '</g>');
  }
  if (!partes.length) throw new Error('O projeto não retornou contornos visíveis.');

  const svg = cabecaSvg
    + '<title id="titulo-previa">' + escapar(nome) + ' · estudo geométrico</title>'
    + '<rect width="640" height="480" rx="16" fill="#f5f2e8"/>'
    + '<svg x="18" y="18" width="604" height="408" viewBox="0 0 ' + width + ' ' + height + '">'
    + '<g fill="none" stroke="#2c5543" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">'
    + '<style>path,circle{vector-effect:non-scaling-stroke}</style>' + desenho.join('') + '</g></svg>'
    + '<text x="320" y="454" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" fill="#793f2a">'
    + AVISO + '</text></svg>';
  return { partes, svg };
}

export function gerarPreviaFreeSewing(input) {
  const pedido = pedidoPreviaFreeSewing.parse(input);
  if (pedido.medidas && pedido.perfil) throw new Error('Escolha suas medidas ou um perfil fictício.');
  const modelo = consultarModeloFreeSewing(pedido.id);
  if (!modelo.permitePrevia) throw new Error('Os componentes Library são usados dentro de um projeto hospedeiro.');
  const { valores, origem } = escolherMedidas(pedido, modelo);
  const pattern = new designs[modelo.id]({ measurements: valores, complete: true, sa: false, paperless: false }).draft();
  const { partes, svg } = desenharPrancha(pattern, modelo.nome);
  return {
    id: modelo.id,
    nome: modelo.nome,
    versao: modelo.versao,
    origemMedidas: origem,
    status: 'ESTUDO_GEOMETRICO',
    podeCortar: false,
    podeGerarMolde: false,
    aviso: AVISO,
    partes,
    svg,
  };
}
