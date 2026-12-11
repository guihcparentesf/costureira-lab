export const VERSAO_FREESEWING = '4.10.2';
export const FONTE_CATALOGO_FREESEWING = 'https://freesewing.eu/designs/';

export const GRUPOS_CATALOGO_FREESEWING = Object.freeze({
  superiores: 'Blusas, camisas e coletes',
  inferiores: 'Calças e shorts',
  saias_vestidos: 'Saias, vestidos e macacões',
  agasalhos: 'Casacos e moletons',
  intimas_esportivas: 'Íntimas, esportivas e moda praia',
  infantis: 'Infantis',
  acessorios: 'Acessórios e utilitários',
  historicas: 'Roupas históricas e fantasias',
  brinquedos: 'Brinquedos de tecido',
  blocos: 'Blocos de modelagem',
  componentes: 'Peças reutilizáveis',
});

// Identificadores do índice oficial e da coleção npm 4.10.2, conferidos em 2026-12-10.
// Os nomes em português e os grupos são descrições do Costureira Lab.
const entradas = [
  ['aaron', 'Aaron', 'Regata', 'superiores', 'malha'],
  ['albert', 'Albert', 'Avental', 'acessorios', 'avental'],
  ['ashley', 'Ashley', 'Shorts evasê', 'inferiores', 'short'],
  ['bee', 'Bee', 'Top de biquíni', 'intimas_esportivas', 'moda_praia'],
  ['bella', 'Bella', 'Bloco de corpo com pences', 'blocos', 'blusinha', 'bloco'],
  ['benjamin', 'Benjamin', 'Gravata-borboleta', 'acessorios', 'gravata'],
  ['bent', 'Bent', 'Bloco de corpo com manga de duas partes', 'blocos', 'casaco', 'bloco'],
  ['bibi', 'Bibi', 'Bloco de corpo para malha', 'blocos', 'malha', 'bloco'],
  ['bob', 'Bob', 'Babador', 'infantis', 'infantil'],
  ['breanna', 'Breanna', 'Bloco de corpo ajustado ao busto', 'blocos', 'blusinha', 'bloco'],
  ['brian', 'Brian', 'Bloco de corpo para alfaiataria masculina', 'blocos', 'camisa', 'bloco'],
  ['bruce', 'Bruce', 'Cueca boxer', 'intimas_esportivas', 'intima'],
  ['carlita', 'Carlita', 'Sobretudo longo', 'agasalhos', 'casaco'],
  ['carlton', 'Carlton', 'Sobretudo longo', 'agasalhos', 'casaco'],
  ['cathrin', 'Cathrin', 'Espartilho abaixo do busto', 'intimas_esportivas', 'espartilho'],
  ['charlie', 'Charlie', 'Calça chino', 'inferiores', 'calca'],
  ['cornelius', 'Cornelius', 'Calções de ciclismo', 'inferiores', 'calca'],
  ['crux', 'Crux', 'Calça de escalada ou caminhada', 'inferiores', 'calca'],
  ['devon', 'Devon', 'Jaqueta jeans', 'agasalhos', 'casaco'],
  ['diana', 'Diana', 'Blusa com decote drapeado', 'superiores', 'blusinha'],
  ['florence', 'Florence', 'Máscara facial de tecido', 'acessorios', 'mascara'],
  ['florent', 'Florent', 'Boné chato', 'acessorios', 'chapeu'],
  ['gozer', 'Gozer', 'Fantasia de fantasma', 'historicas', 'fantasia'],
  ['hannah', 'Hannah', 'Moletom com capuz', 'agasalhos', 'casaco'],
  ['hi', 'Hi', 'Tubarão de pelúcia', 'brinquedos', 'brinquedo'],
  ['holmes', 'Holmes', 'Chapéu de Sherlock Holmes', 'acessorios', 'chapeu'],
  ['hortensia', 'Hortensia', 'Bolsa de mão', 'acessorios', 'bolsa'],
  ['huey', 'Huey', 'Moletom com capuz e zíper', 'agasalhos', 'casaco'],
  ['hugo', 'Hugo', 'Moletom de capuz com mangas raglã', 'agasalhos', 'casaco'],
  ['jaeger', 'Jaeger', 'Paletó esporte', 'agasalhos', 'casaco'],
  ['jane', 'Jane', 'Camisa de baixo dos anos 1790', 'historicas', 'historica'],
  ['jett', 'Jett', 'Jaqueta bomber', 'agasalhos', 'casaco'],
  ['library', 'Library', 'Biblioteca de componentes de molde', 'componentes', 'componentes', 'componentes'],
  ['lily', 'Lily', 'Legging básica', 'intimas_esportivas', 'calca'],
  ['lucy', 'Lucy', 'Bolso histórico amarrado à cintura', 'acessorios', 'bolso'],
  ['lumina', 'Lumina', 'Legging', 'intimas_esportivas', 'calca'],
  ['lumira', 'Lumira', 'Legging', 'intimas_esportivas', 'calca'],
  ['lunetius', 'Lunetius', 'Capa romana histórica', 'historicas', 'historica'],
  ['noble', 'Noble', 'Bloco de corpo com recortes princesa', 'blocos', 'blusinha', 'bloco'],
  ['octoplushy', 'Octoplushy', 'Polvo de pelúcia', 'brinquedos', 'brinquedo'],
  ['onyx', 'Onyx', 'Roupa de corpo inteiro', 'saias_vestidos', 'macacao'],
  ['opal', 'Opal', 'Jardineira', 'saias_vestidos', 'macacao'],
  ['otis', 'Otis', 'Macaquinho de bebê', 'infantis', 'infantil'],
  ['paco', 'Paco', 'Calça de verão', 'inferiores', 'calca'],
  ['penelope', 'Penelope', 'Saia-lápis', 'saias_vestidos', 'saia'],
  ['percy', 'Percy', 'Calção bufante com aba frontal', 'historicas', 'short'],
  ['polly', 'Polly', 'Boneca de pelúcia', 'brinquedos', 'brinquedo'],
  ['sabrina', 'Sabrina', 'Top esportivo', 'intimas_esportivas', 'esportiva'],
  ['sandy', 'Sandy', 'Saia godê', 'saias_vestidos', 'saia'],
  ['sarah', 'Sarah', 'Bloco de saia com pences', 'blocos', 'saia', 'bloco'],
  ['sasha', 'Sasha', 'Vestido evasê com recortes e bolsos', 'saias_vestidos', 'vestido'],
  ['shale', 'Shale', 'Shorts', 'inferiores', 'short'],
  ['shelly', 'Shelly', 'Camiseta de natação com mangas raglã', 'intimas_esportivas', 'moda_praia'],
  ['shin', 'Shin', 'Shorts de banho', 'intimas_esportivas', 'moda_praia'],
  ['simon', 'Simon', 'Camisa abotoada', 'superiores', 'camisa'],
  ['simone', 'Simone', 'Camisa abotoada com ajuste para busto', 'superiores', 'camisa'],
  ['skully', 'Skully', 'Mascote de pelúcia do FreeSewing', 'brinquedos', 'brinquedo'],
  ['sophie', 'Sophie', 'Vestido de alças com busto franzido', 'saias_vestidos', 'vestido'],
  ['sunny', 'Sunny', 'Saia histórica com aberturas laterais', 'historicas', 'saia'],
  ['sven', 'Sven', 'Moletom básico', 'agasalhos', 'casaco'],
  ['tamiko', 'Tamiko', 'Blusa para corte sem desperdício', 'superiores', 'blusinha'],
  ['teagan', 'Teagan', 'Camiseta', 'superiores', 'malha'],
  ['tiberius', 'Tiberius', 'Túnica romana histórica', 'historicas', 'historica'],
  ['tina', 'Tina', 'Blusa de falso transpasse', 'superiores', 'blusinha'],
  ['titan', 'Titan', 'Bloco de calça', 'blocos', 'calca', 'bloco'],
  ['toni', 'Toni', 'Blusa ajustada', 'superiores', 'blusinha'],
  ['trayvon', 'Trayvon', 'Gravata', 'acessorios', 'gravata'],
  ['tristan', 'Tristan', 'Blusa ajustada com recortes princesa', 'superiores', 'blusinha'],
  ['uma', 'Uma', 'Roupa íntima ajustável', 'intimas_esportivas', 'intima'],
  ['umbra', 'Umbra', 'Roupa íntima ajustável', 'intimas_esportivas', 'intima'],
  ['wahid', 'Wahid', 'Colete ajustado', 'superiores', 'colete'],
  ['walburga', 'Walburga', 'Sobreveste medieval', 'historicas', 'historica'],
  ['waralee', 'Waralee', 'Calça transpassada', 'inferiores', 'calca'],
  ['yuri', 'Yuri', 'Moletom sem zíper', 'agasalhos', 'casaco'],
];

export const CATALOGO_FREESEWING = Object.freeze(entradas.map(([
  id, nome, descricao, grupo, familia, tipo = 'molde',
]) => Object.freeze({
  id, nome, descricao, grupo, rotuloGrupo: GRUPOS_CATALOGO_FREESEWING[grupo], familia, tipo,
  url: `${FONTE_CATALOGO_FREESEWING}${id}/`,
  pacote: `@freesewing/${id}`,
  versao: VERSAO_FREESEWING,
  licenca: 'MIT',
  disponibilidade: 'pacote_verificado',
})));

const porId = new Map(CATALOGO_FREESEWING.map(entrada => [entrada.id, entrada]));

export function obterDesignFreeSewing(id) {
  return typeof id === 'string' ? porId.get(id.trim().toLowerCase()) ?? null : null;
}

const semAcento = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');

export function listarDesignsFreeSewing({ consulta = '', grupo, familia, tipo } = {}) {
  const termos = semAcento(consulta).trim().split(/\s+/).filter(Boolean);
  return CATALOGO_FREESEWING.filter(entrada => {
    if (grupo && entrada.grupo !== grupo) return false;
    if (familia && entrada.familia !== familia) return false;
    if (tipo && entrada.tipo !== tipo) return false;
    const termosEntrada = semAcento([entrada.id, entrada.nome, entrada.descricao, entrada.rotuloGrupo].join(' '));
    return termos.every(termo => termosEntrada.includes(termo));
  });
}
