import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { validarPoligono } from '../src/geometria.mjs';
import { FOLHA, PASSO, paginar, pranchas } from '../src/layout.mjs';
import { carregar, comparar, piloto, provaPessoal, registrarProva, revisar } from '../src/laboratorio.mjs';
import { conferir, modelar } from '../src/modelo.mjs';

const dados = await carregar('demonstracao', '');
const criar = estilo => modelar({ ...dados, estilo: { ...dados.estilo, ...estilo } });
const achar = (p, id) => p.marcas.find(m => m.id === id);

test('A geração é reproduzível e os pares de costura casam', () => {
  const a = criar();
  assert.deepEqual(a, criar());
  const bordas = conferir(a);
  assert.equal(bordas.length, 7);
  for (const b of bordas) {
    assert.equal(b.mmA, b.mmB);
    assert.equal(b.sobraIntencionalMm, 0);
  }
  assert.ok(achar(a.pecas[0], 'ombros').pontos.every(p => p[1] === 0));
});

test('B acrescenta 8 cm na abertura de cada manga e preserva o decote, a gola, a fenda, a axila e o restante do corpo', () => {
  const a = criar();
  const b = criar({ aberturaExtraMangaCm: 8 });
  assert.equal(b.medidas.aberturaMangaMm - a.medidas.aberturaMangaMm, 80);
  assert.notEqual(b.medidas.sobBracoMm, a.medidas.sobBracoMm);
  assert.deepEqual(b.pecas.slice(1), a.pecas.slice(1));
  assert.deepEqual(b.envelope.axila, a.envelope.axila);
  assert.deepEqual(b.envelope.lateral, a.envelope.lateral);
  const exclusoes = ['sob-braco-frente', 'sob-braco-costas', 'barra-manga', 'pique-manga-frente', 'pique-manga-costas'];
  const estaveis = p => p.marcas.filter(m => !exclusoes.includes(m.id));
  assert.deepEqual(estaveis(a.pecas[0]), estaveis(b.pecas[0]));
  assert.equal(conferir(b).length, 7);
});

test('Aumentar a fenda em 2 cm recalcula seu revel e conserva a gola e o corte exterior do corpo', () => {
  const a = criar();
  const b = criar({ acrescimoFendaCm: 2 });
  assert.equal(b.medidas.fendaMm - a.medidas.fendaMm, 20);
  assert.deepEqual(b.pecas[0].corte, a.pecas[0].corte);
  assert.deepEqual(b.pecas[1], a.pecas[1]);
  assert.notDeepEqual(b.pecas[2].corte, a.pecas[2].corte);
  assert.equal(conferir(b).length, 7);
});

test('Falhas injetadas são rejeitadas pelo verificador', () => {
  const a = criar();
  const defeito = [[0, 0], [17, 17], [0, 15], [10, 0]];
  assert.throws(() => validarPoligono(defeito, 'injetado'), /cruzamento/);
  assert.throws(() => conferir({ ...a, pares: [['revel com erro', [[0, 0], [0, 20]], [[0, 0], [0, 17]]]] }),
    /bordas incompatíveis/);
  a.pecas[0].corte[1] = [105, 420];
  assert.throws(() => conferir(a), /corpo/);
});

test('Entradas faltantes, variantes incompatíveis e tecido estreito são rejeitados', () => {
  const { larguraUtilCm, ...perfilSemMedida } = dados.perfil;
  assert.throws(() => modelar({ ...dados, perfil: perfilSemMedida }), /larguraUtilCm/);
  assert.throws(() => modelar({ ...dados, perfil: { ...dados.perfil, larguraUtilCm: 130 } }), /largura útil/);
  const geometriaIncompativel = { ...dados.corte, mangaFimCm: [60, 19] };
  assert.throws(() => modelar({ ...dados, corte: geometriaIncompativel }), /Manga incompatível/);
});

test('Paginação tem sobreposição de 10 mm e vizinhança simétrica', () => {
  for (const prancha of pranchas(criar()).map(p => paginar(p))) {
    assert.ok(prancha.paginas.length >= 4, 'Prancha do vestido deve gerar múltiplas folhas A4');
    for (const folha of prancha.paginas) {
      const vizinha = id => prancha.paginas.find(f => f.id === id);
      if (folha.dir) {
        const dir = vizinha(folha.dir);
        assert.equal(dir.esq, folha.id);
        assert.equal(dir.janela.x - folha.janela.x, PASSO.x);
        assert.equal(FOLHA.recorteW - PASSO.x, 10);
      }
      if (folha.baixo) {
        const baixo = vizinha(folha.baixo);
        assert.equal(baixo.cima, folha.id);
        assert.equal(baixo.janela.y - folha.janela.y, PASSO.y);
        assert.equal(FOLHA.recorteH - PASSO.y, 10);
      }
    }
  }
});

test('Fluxo local gera A/B e uma revisão e mantém os arquivos anteriores', async () => {
  const pasta = await mkdtemp(path.join(tmpdir(), 'costureira-'));
  try {
    const out = await piloto(pasta);
    assert.equal(out.versoes.length, 2);
    const b = path.join(out.pasta, 'B', 'molde-a4.pdf');
    const inicial = await readFile(b);
    assert.equal(inicial.toString('ascii', 0, 5), '%PDF-');
    const mudanca = { anterior: 'B', nova: 'B2', ajuste: 'fenda', deltaCm: 2, pedido: 'A fenda precisa de mais 2 cm.' };
    const resultados = await Promise.allSettled([revisar(pasta, mudanca), revisar(pasta, mudanca)]);
    assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1);
    assert.deepEqual(await readFile(b), inicial);
    assert.equal((await comparar(pasta, 'B', 'B2')).medidas.find(m => m.medida.startsWith('Fenda')).delta, 20);
    await assert.rejects(() => piloto(pasta), /Versão já existe/);
    await assert.rejects(() => registrarProva(pasta, { id: 'B', data: '2026-01-01', tecido: 'teste', relato: 'teste' }),
      /demonstração/);
  } finally {
    await rm(pasta, { recursive: true, force: true });
  }
});

test('Fluxo pessoal com dados sintéticos mantém o relato separado dos arquivos impressos', async () => {
  const pasta = await mkdtemp(path.join(tmpdir(), 'costureira-'));
  try {
    const privado = path.join(pasta, 'privado');
    await mkdir(privado);
    const corte = { ...dados.corte, origem: 'medicao-peca-aberta', fonte: 'Caso sintético de teste da entrada pessoal.' };
    await Promise.all(Object.entries({ perfil: dados.perfil, corte, estilo: dados.estilo }).map(([k, v]) =>
      writeFile(path.join(privado, k + '.json'), JSON.stringify(v))));
    const a = await provaPessoal(pasta, 'teste1');
    assert.match(a.status, /PRONTA PARA PROVA FÍSICA/);
    assert.ok(a.folhas > 15, 'PDF do vestido deve conter calibração + folhas paginadas');
    const f = { id: 'teste1', data: '2026-01-01', tecido: 'Dados sintéticos', relato: 'Relato simulado para o teste.' };
    const pdf = path.join(a.pasta, 'molde-a4.pdf');
    const antes = await readFile(pdf);
    await registrarProva(pasta, f);
    assert.deepEqual(await readFile(pdf), antes);
    const b = await revisar(pasta, { anterior: f.id, nova: 'teste2', ajuste: 'manga', deltaCm: 4, pedido: f.relato });
    const registro = JSON.parse(await readFile(path.join(b.pasta, 'registro.json'), 'utf8'));
    assert.equal(registro.provaAnterior.relato, f.relato);
    assert.equal(registro.provaFisica, 'pendente');

    // Verifica pacote v2 completo do vestido (maturidade M3, reservas, alinhavo e site/index.html sem CLO)
    assert.equal(a.nivel, 'iniciante');
    assert.equal(a.clo, null);
    const registroA = JSON.parse(await readFile(path.join(a.pasta, 'registro.json'), 'utf8'));
    assert.equal(registroA.maturidadeV2.nivel, 'M3');
    assert.equal(registroA.qualidade.gatesTecnicosOk, true);
    assert.equal(registroA.politicasReserva.gola_comprimento.reservaCorteMm, 40);
    const siteHtml = await readFile(a.siteHtml, 'utf8');
    const scriptMatch = siteHtml.match(/<script>([\s\S]*)<\/script>/);
    assert.ok(scriptMatch);
    assert.doesNotThrow(() => new Function(scriptMatch[1]));
    assert.match(siteHtml, /"tipoPeca":"vestido"/);
    assert.match(siteHtml, /"clo":null/);
    assert.match(siteHtml, /G0_EVIDENCIA_TECNICA/);
    assert.match(siteHtml, /Alinhavo à Máquina/);
    assert.doesNotMatch(siteHtml, /abrir o CLO/i);
  } finally {
    await rm(pasta, { recursive: true, force: true });
  }
});

test('Vestido suporta os 3 níveis (12 mm iniciante e 15 mm intermediario/avancado) e perfil têxtil', () => {
  const ini = criar({ nivel: 'iniciante', tecido: 'Viscose fluida' });
  assert.equal(ini.perfilNivel.id, 'iniciante');
  assert.equal(ini.margemLateralCm, 1.2);
  assert.equal(ini.perfilTecido.id, 'viscose');
  assert.equal(conferir(ini).length, 7);

  for (const nivel of ['intermediario', 'avancado']) {
    const m = criar({ nivel, tecido: 'Linho leve' });
    assert.equal(m.perfilNivel.id, nivel);
    assert.equal(m.margemLateralCm, 1.5);
    assert.equal(m.perfilTecido.id, 'linho');
    assert.equal(conferir(m).length, 7);
  }
});
