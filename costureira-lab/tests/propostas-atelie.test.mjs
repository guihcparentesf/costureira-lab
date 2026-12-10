import test from 'node:test';
import assert from 'node:assert/strict';
import { proporModelagemAtelie } from '../src/propostas-atelie.mjs';
import { conferirBriefingAtelie, pedidoBriefingAtelie } from '../src/briefing-atelie.mjs';
import { consultarTermoIlustrado } from '../src/briefing-visuais.mjs';

test('o caimento muda o modelo principal e a pergunta explora uma escolha percebida ao vestir', () => {
  const comum = { familia: 'saia', estrutura: 'plano', espessura: 'leve' };
  const evase = proporModelagemAtelie({ ...comum, caimento: 'abertura_leve' });
  const gode = proporModelagemAtelie({ ...comum, caimento: 'amplo' });
  assert.deepEqual(evase.opcoesDeModelo.map(modelo => modelo.id), ['sarah', 'sandy']);
  assert.deepEqual(gode.opcoesDeModelo.map(modelo => modelo.id), ['sandy', 'sarah']);
  assert.match(evase.proximaPergunta, /abre um pouco.*abre bastante/);
  assert.equal(evase.opcoesDeModelo[0].visual.termo, 'Evasê com pences');
  assert.equal(evase.opcoesDeModelo[1].visual.termo, 'Godê');
  assert.ok(evase.acabamentosPorUniao.every(item => item.visual?.tipo === 'esquema_da_costura'));
  assert.ok(evase.alternativasPorRegiao.some(item => item.id === 'ziper-invisivel'));
  assert.equal(gode.alternativasPorRegiao.length, 0);
});

test('o vocabulário aceita nomes usados por iniciantes e mantém a imagem junto do termo', () => {
  assert.equal(consultarTermoIlustrado('saia godê').visual.tipo, 'roupa_vestida');
  assert.equal(consultarTermoIlustrado('Cós elástico').visual.arquivo, 'briefing/modelos/shale.webp');
  assert.equal(consultarTermoIlustrado('zigue-zague').visual.tipo, 'esquema_da_costura');
  assert.equal(consultarTermoIlustrado('avesso').visual.termo, 'Direito e avesso');
  assert.equal(consultarTermoIlustrado('oi-aleatorio').visual, null);
});

test('uma construção já definida limita candidatos e o tecido orienta a união', () => {
  const alvo = { familia: 'saia', construcao: 'evase_com_pences', estrutura: 'plano', espessura: 'leve' };
  const evase = proporModelagemAtelie({ ...alvo, caimento: 'amplo' });
  assert.deepEqual(evase.opcoesDeModelo.map(modelo => modelo.id), ['sarah']);
  const malha = proporModelagemAtelie({ ...alvo, estrutura: 'malha', modeloEscolhido: 'sarah' });
  assert.equal(malha.opcoesDeModelo.length, 0);
  assert.equal(malha.acabamentosPorUniao[0].id, 'costura_elastica');
  assert.match(malha.pontoDeAtencao, /corresponde/);
  assert.equal(malha.podeCortar, false);
});

test('experiência orienta o ensino e a prova reversível conserva as margens', () => {
  const tecido = { estrutura: 'plano', espessura: 'leve' };
  const iniciante = proporModelagemAtelie({ ...tecido, familia: 'blusinha', experiencia: 'iniciante' });
  const avancado = proporModelagemAtelie({ ...tecido, familia: 'blusinha', experiencia: 'avancado' });
  assert.deepEqual(iniciante.acabamentosPorUniao, avancado.acabamentosPorUniao);
  assert.match(iniciante.modoDeEnsino, /retalho/);
  assert.equal(avancado.modoDeEnsino, undefined);
  assert.equal(proporModelagemAtelie({ ...tecido, familia: 'short' }).acabamentosPorUniao[0].id, 'ziguezague');
  assert.equal(proporModelagemAtelie({ ...tecido, familia: 'short', acabamentoPreferido: 'francesa' }).acabamentosPorUniao[0].id, 'francesa');
  assert.equal(proporModelagemAtelie({ ...tecido, familia: 'blusinha', prioridade: 'ajuste_na_prova', acabamentoPreferido: 'francesa' }).acabamentosPorUniao[0].id, 'ziguezague');
});

test('o aceite registra o briefing da saia em estudo sem liberar o molde', () => {
  const entrada = pedidoBriefingAtelie.parse({
    referencia: 'Saia midi', proposta: 'Evasê leve', croquiApresentado: true, tecido: 'Linho misto',
    medidas: [{ nome: 'Cintura', tipo: 'corpo', comoMedir: 'Contorne a cintura.', valorCm: 72, origem: 'medida_confirmada' }],
    modelagem: { familia: 'saia', construcao: 'evase_com_pences', modeloEscolhido: 'sarah' },
    confirmado: true,
  });
  const resultado = conferirBriefingAtelie(entrada);
  assert.equal(resultado.etapa, 'briefing_confirmado_em_estudo');
  assert.equal(resultado.podeValidarMolde, false);
  assert.equal(resultado.consultoria.opcoesDeModelo[0].id, 'sarah');
});

test('o gerador exige construção compatível com a silhueta e o tecido do briefing', () => {
  const camisaDrapeada = proporModelagemAtelie({ familia: 'blusinha', modeloEscolhido: 'diana', estrutura: 'plano' });
  assert.equal(camisaDrapeada.podeValidarCategoria, false);
  assert.match(camisaDrapeada.pontoDeAtencao, /Confirme a construção/);
  const lateral = { familia: 'short', construcao: 'cos_aplicado_reto' };
  assert.equal(proporModelagemAtelie({ ...lateral, estrutura: 'malha' }).podeValidarCategoria, false);
  assert.equal(proporModelagemAtelie({ familia: 'short', estrutura: 'malha' }).opcoesDeModelo[0].id, 'shale');
  assert.equal(proporModelagemAtelie({ ...lateral, estrutura: 'desconhecida' }).podeValidarCategoria, false);
  assert.equal(proporModelagemAtelie({ ...lateral, estrutura: 'plano' }).podeValidarCategoria, true);
  assert.equal(proporModelagemAtelie({ ...lateral, estrutura: 'plano', modeloEscolhido: 'ashley' }).podeValidarCategoria, false);
  const camisa = proporModelagemAtelie({ familia: 'camisa', construcao: 'camisa_com_carcela', modeloEscolhido: 'simone', estrutura: 'plano' });
  assert.equal(camisa.opcoesDeModelo[0].id, 'simone');
});
