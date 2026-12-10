import { readFileSync } from 'node:fs';
import { obterDesenhoFreeSewing, obterExemploAcervo } from './v2/freesewing/visuais.mjs';
import { TERMOS_VISUAIS_ATELIE, visualDeTecnica } from './termos-visuais-atelie.mjs';

export { TERMOS_VISUAIS_ATELIE } from './termos-visuais-atelie.mjs';

const fotos = {
  sarah: ['Abre um pouco depois do quadril', 'Evasê com pences',
    'Saia ajustada na cintura e mais larga perto da barra, com pequenas dobras costuradas junto à cintura.',
    'Siga as laterais com o olhar. Elas se afastam aos poucos abaixo do quadril.'],
  sandy: ['Abre bastante e forma ondas', 'Godê',
    'Saia com cintura ajustada e muita largura na barra, aberta pelas mãos para mostrar as ondas do tecido.',
    'Veja a largura da barra e as ondas de tecido.'],
  penelope: ['Segue o corpo e estreita na barra', 'Saia-lápis',
    'Saia reta no quadril e mais estreita embaixo, próxima das pernas.',
    'A parte de baixo chega mais perto das pernas. Confira a passada na prova.'],
  ashley: ['Shorts que abre na ponta da perna', 'Shorts evasê',
    'Shorts com frente lisa, botão no cós e pernas que se alargam perto da barra.',
    'Olhe o botão na frente e a largura das duas pernas.'],
  shale: ['Shorts que veste pelo elástico', 'Cós elástico',
    'Shorts solto com o tecido franzido em toda a volta da cintura pelo elástico.',
    'A faixa na cintura fica franzida em repouso e abre para vestir.'],
  charlie: ['Calça com botão e fecho na frente', 'Calça com braguilha',
    'Calça de tecido firme com cós liso, botão na frente e pernas que estreitam até o tornozelo.',
    'Veja a frente lisa e a abertura logo abaixo do botão.'],
  paco: ['Calça solta, com cintura de elástico', 'Calça de vestir pelo quadril',
    'Calça de pernas largas com uma faixa franzida por elástico na cintura.',
    'Repare na cintura franzida e na folga ao longo da perna.'],
  diana: ['Blusa com dobras soltas no decote', 'Decote drapeado',
    'Blusa sem mangas com dobras de tecido pendendo em arco entre os ombros.',
    'As ondas pendem do decote e têm espaço para cair sobre o busto.'],
  sophie: ['Vestido de alças com tecido reunido no busto', 'Busto franzido',
    'Vestido de alças finas com pequenas dobras reunidas sobre o busto e saia de tecido fluido.',
    'As dobras pequenas ficam concentradas perto dos seios.'],
  sasha: ['Vestido justo em cima que abre embaixo', 'Vestido evasê',
    'Vestido ajustado acima da cintura, com recortes longitudinais e saia que se abre abaixo.',
    'Repare onde termina o ajuste do corpo e onde começa a abertura.'],
  simon: ['Camisa com botões em uma faixa na frente', 'Camisa com carcela',
    'Camisa de gola com uma faixa vertical de botões na frente e punhos fechados.',
    'A faixa dos botões é a parte da camisa que abre no meio da frente.'],
  simone: ['Camisa de botões com espaço para o busto', 'Camisa ajustada ao busto',
    'Camisa abotoada com dobras costuradas perto do busto, gola e punhos.',
    'A região do busto tem forma própria para a fileira de botões ficar assentada.'],
  teagan: ['Camiseta com faixa em volta do pescoço', 'Faixa de decote em malha',
    'Camiseta de malha com uma pequena faixa arredondada ao redor da abertura do pescoço.',
    'A faixa acompanha o contorno por onde passa a cabeça.'],
  jaeger: ['Casaco firme com gola dobrada na frente', 'Paletó com lapela',
    'Paletó com gola dobrada formando pontas e bolsos embutidos na frente.',
    'Veja as duas partes dobradas da gola, uma de cada lado do peito.'],
};

export function visualDoModelo(id, nome) {
  const foto = Object.hasOwn(fotos, id) ? fotos[id] : null;
  if (foto) {
    const [rotulo, termo, alt, observe] = foto;
    return {
      arquivo: 'briefing/modelos/' + id + '.webp', mime: 'image/webp', tipo: 'roupa_vestida',
      rotulo, termo, alt, observe, credito: 'Ilustração de estilo gerada pelo Costureira Lab.',
    };
  }
  const exemplo = obterExemploAcervo(id);
  if (exemplo) return exemplo;
  const desenho = obterDesenhoFreeSewing(id);
  if (id === 'library' && !desenho) return null;
  return desenho ? {
    ...desenho, rotulo: nome, observe: 'Compare o formato externo, a abertura da roupa e onde as partes se encontram.',
  } : {
    arquivo: 'briefing/projetos/' + id + '.png', mime: 'image/png', tipo: 'pecas_no_papel',
    rotulo: nome, alt: 'Vista reduzida das peças de ' + nome + '.',
    observe: 'Veja as partes no papel. Para decidir o caimento, mostre também um exemplo vestido da proposta.',
  };
}

export function imagemDaTecnica(id) {
  const figura = visualDeTecnica(id);
  if (!figura) return null;
  return {
    arquivo: 'briefing/tecnicas/' + id + '.png', mime: 'image/png', tipo: 'esquema_da_costura',
    rotulo: figura.rotuloEmLinguagemComum, termo: figura.termo, alt: figura.alt, observe: figura.observe,
  };
}

function lerImagem(visual) {
  return readFileSync(new URL('../assets/' + visual.arquivo, import.meta.url)).toString('base64');
}

export function imagemEmDataUrl(visual) {
  return 'data:' + visual.mime + ';base64,' + lerImagem(visual);
}

export function midiaDaTecnica(resultado) {
  return resultado.visual ? midiasIlustradas([resultado.visual]) : [];
}

export function midiasDaConsultoria(proposta) {
  const itens = [
    ...proposta.opcoesDeModelo.map(item => item.visual),
    ...proposta.acabamentosPorUniao.map(item => item.visual),
    ...proposta.alternativasPorRegiao.map(item => item.visual),
    ...proposta.termosIlustrados,
  ].filter(Boolean);
  return midiasIlustradas(itens);
}

function midiasIlustradas(itens) {
  const distintos = [...new Map(itens.map(visual => [visual.arquivo, visual])).values()];
  return distintos.flatMap(visual => [
    { type: 'text', text: [visual.rotulo, visual.termo, visual.observe, visual.credito].filter(Boolean).join(' · ') },
    { type: 'image', mimeType: visual.mime, data: lerImagem(visual) },
  ]);
}

export function consultarTermoIlustrado(termo) {
  const normalizar = valor => valor.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const consulta = normalizar(termo);
  const estilos = new Map([
    ['evase', 'sarah'], ['saiaevase', 'sarah'], ['gode', 'sandy'], ['saiagode', 'sandy'],
    ['saialapis', 'penelope'], ['drapeado', 'diana'],
    ['franzido', 'sophie'], ['carcela', 'simon'], ['lapela', 'jaeger'], ['coselastico', 'shale'],
  ]);
  const aliases = new Map([
    ['pences', 'pence'], ['direito', 'direito-avesso'],
    ['avesso', 'direito-avesso'], ['direitoeavesso', 'direito-avesso'],
  ]);
  const estilo = estilos.get(consulta) ?? Object.keys(fotos).find(chave => normalizar(fotos[chave][1]) === consulta);
  if (estilo) return { visual: visualDoModelo(estilo, estilo) };
  const id = TERMOS_VISUAIS_ATELIE.find(chave => normalizar(chave) === consulta ||
    normalizar(visualDeTecnica(chave).termo) === consulta || chave === aliases.get(consulta));
  return id ? { visual: imagemDaTecnica(id) } : {
    visual: null,
    termosDisponiveis: [...TERMOS_VISUAIS_ATELIE.map(chave => visualDeTecnica(chave).termo),
      ...Object.values(fotos).map(([, termo]) => termo)],
  };
}
