import manifesto from './desenhos-freesewing.json' with { type: 'json' };
import { obterDesignFreeSewing } from './catalogo.mjs';

const repositorio = 'https://codeberg.org/freesewing/freesewing';

const exemplos = {
  lily: ['Calça justa e elástica', 'Legging',
    'Calça de malha que acompanha o corpo da cintura ao tornozelo.',
    'Veja como a malha fica junto à perna até o tornozelo.'],
  opal: ['Calça com peitoral e alças', 'Jardineira',
    'Jardineira de pernas retas com alças sobre os ombros e um bolso na frente do peitoral.',
    'As alças sustentam o peitoral, e a calça fica solta nas pernas.'],
  sunny: ['Saia de amarrar com abertura lateral', 'Saia de abertura lateral',
    'Saia longa com painéis sobrepostos e uma abertura lateral perto da cintura.',
    'Observe onde os painéis se sobrepõem ao lado do quadril.'],
  library: ['Partes que entram em outras peças', 'Biblioteca de componentes',
    'Uma manga, um capuz e um retângulo de tecido preparados separadamente.',
    'Compare partes que podem ser reaproveitadas em diferentes modelos.'],
};

export function obterExemploAcervo(id) {
  if (!Object.hasOwn(exemplos, id)) return null;
  const [rotulo, termo, alt, observe] = exemplos[id];
  return {
    arquivo: `freesewing-exemplos/${id}.webp`,
    mime: 'image/webp',
    alt, rotulo, termo, observe,
    credito: 'Ilustração de estilo gerada pelo Costureira Lab.',
    tipo: id === 'library' ? 'exemplo_componentes' : 'roupa_vestida',
  };
}

export function obterDesenhoFreeSewing(id) {
  const projeto = obterDesignFreeSewing(id);
  const desenho = projeto && manifesto.desenhos[projeto.id];
  if (!desenho) return null;
  return {
    arquivo: `freesewing-desenhos/${projeto.id}.webp`,
    mime: 'image/webp',
    alt: `Desenho técnico de ${projeto.nome}. ${projeto.descricao}.`,
    credito: 'Desenho FreeSewing · licença MIT',
    fonte: `${repositorio}/src/commit/${manifesto.revisao}/${desenho.origem}`,
    tipo: 'desenho_tecnico',
  };
}
