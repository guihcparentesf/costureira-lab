import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { publicar } from '../../laboratorio.mjs';
import { gerarPreviaFreeSewing } from './previa.mjs';
import { gerarEstudoSaiaJardim } from './saia-jardim.mjs';

async function salvarEstudo(raiz, id, { svg, ...resultado }) {
  const pasta = path.join(raiz, 'output', 'freesewing', id + '-' + randomUUID().slice(0, 8));
  return publicar(pasta, async temporaria => {
    await Promise.all([
      writeFile(path.join(temporaria, 'previa.svg'), svg, 'utf8'),
      writeFile(path.join(temporaria, 'registro.json'), JSON.stringify(resultado, null, 2) + '\n', 'utf8'),
    ]);
    return { ...resultado, previaSvg: path.join(pasta, 'previa.svg'), registro: path.join(pasta, 'registro.json') };
  });
}

export function salvarPreviaFreeSewing(raiz, input) {
  const estudo = gerarPreviaFreeSewing(input);
  return salvarEstudo(raiz, estudo.id, estudo);
}

export function salvarEstudoSaiaJardim(raiz, input) {
  return salvarEstudo(raiz, 'saia-jardim', gerarEstudoSaiaJardim(input));
}
