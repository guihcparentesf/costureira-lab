import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import manifesto from '../plugin.json' with { type: 'json' };

const pastaProjeto = fileURLToPath(new URL('..', import.meta.url));
const servidorPath = path.join(pastaProjeto, 'src', 'mcp.mjs');
const exemploShort = JSON.parse(await readFile(new URL('../exemplos/short.json', import.meta.url), 'utf8'));
const exemploBlusinha = JSON.parse(await readFile(new URL('../exemplos/blusinha.json', import.meta.url), 'utf8'));

function abrirClienteStdio(t, raizTemp) {
  const child = spawn(process.execPath, [servidorPath, raizTemp], {
    cwd: pastaProjeto,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  t.after(() => {
    if (!child.killed) {
      try { child.kill(); } catch {}
    }
  });

  let buffer = '';
  const pendentes = new Map();
  let stderr = '';

  child.stderr.on('data', chunk => {
    stderr += chunk.toString('utf8');
  });

  child.on('exit', code => {
    if (pendentes.size > 0) {
      for (const [id, { reject, timer }] of pendentes.entries()) {
        pendentes.delete(id);
        clearTimeout(timer);
        reject(new Error(`Servidor MCP encerrou prematuramente (code=${code}). stderr=${stderr}`));
      }
    }
  });

  child.stdout.on('data', chunk => {
    buffer += chunk.toString('utf8');
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const linha = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!linha) continue;
      let msg;
      try {
        msg = JSON.parse(linha);
      } catch {
        continue;
      }
      if (msg.id !== undefined && pendentes.has(msg.id)) {
        const { resolve, reject, timer } = pendentes.get(msg.id);
        pendentes.delete(msg.id);
        clearTimeout(timer);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    }
  });

  function call(method, params = {}, id = Math.floor(Math.random() * 1e6)) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pendentes.delete(id);
        reject(new Error(`Timeout aguardando ${method}. stderr=${stderr}`));
      }, 10000);
      pendentes.set(id, { resolve, reject, timer });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  function notify(method, params = {}) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  return { child, call, notify };
}

test('Contrato real stdio do servidor MCP costureira-local (initialize, tools/list, estado_local, gerar_short)', async t => {
  const raizTemp = await mkdtemp(path.join(tmpdir(), 'costureira-mcp-'));
  t.after(() => rm(raizTemp, { recursive: true, force: true }));
  const mcp = abrirClienteStdio(t, raizTemp);

  const init = await mcp.call('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'costureira-test', version: manifesto.version },
  }, 1);
  assert.equal(init.serverInfo.name, 'costureira-local');
  assert.equal(init.serverInfo.version, manifesto.version);

  mcp.notify('notifications/initialized', {});

  const lista = await mcp.call('tools/list', {}, 2);
  const nomes = lista.tools.map(tool => tool.name);
  for (const esperada of ['estado_local', 'validar_briefing_short', 'gerar_short', 'auditar_peca', 'revisar_short', 'gerar_blusinha', 'validar_briefing_kimono', 'gerar_kimono', 'gerar_previa_kimono', 'registrar_prova_kimono', 'gerar_cafeta_demonstracao', 'conferir_briefing_de_atelie', 'catalogo_atelie_visual', 'estudar_amostra_tecido', 'diagnosticar_falha_bancada', 'planejar_nova_familia']) {
    assert.ok(nomes.includes(esperada), `Ferramenta MCP ausente: ${esperada}`);
  }
  assert.equal(nomes.includes('exportar_clo_short'), false, 'exportar_clo_short deve estar removida na v2');

  const estado = await mcp.call('tools/call', { name: 'estado_local', arguments: {} }, 3);
  const dadosEstado = JSON.parse(estado.content.find(c => c.type === 'text').text);
  assert.equal(dadosEstado.versao, manifesto.version);
  assert.equal(path.resolve(dadosEstado.projeto), path.resolve(raizTemp));

  const chamarAtelie = async (name, args) => {
    const resposta = await mcp.call('tools/call', { name, arguments: args });
    assert.notEqual(resposta.isError, true, resposta.content?.[0]?.text);
    return JSON.parse(resposta.content[0].text);
  };
  const catalogo = await chamarAtelie('catalogo_atelie_visual', {});
  assert.ok(catalogo.acabamentos.length >= 6);
  assert.equal(catalogo.videos.reta.inicioSegundos, 33);
  const saia = await chamarAtelie('planejar_nova_familia', { id: 'saia', construcao: 'evase_com_pences' });
  assert.equal(saia.pesquisaConstrucao.variante.implementada, false);
  assert.equal(saia.podeGerarMolde, false);
  const amostra = await chamarAtelie('estudar_amostra_tecido', {
    eixos: { comprimento: { antesCm: 20, depoisCm: 19 }, largura: { repousoCm: 10, esticadoCm: 13 } },
  });
  assert.equal(amostra.eixos.comprimento.encolhimentoPct, 5);
  assert.equal(amostra.eixos.largura.elasticidadePct, 30);
  assert.equal(amostra.aprovaCorte, false);

  const acervo = await chamarAtelie('catalogo_freesewing', {});
  assert.equal(acervo.total, 74);
  const biblioteca = await chamarAtelie('consultar_modelo_freesewing', { id: 'library' });
  assert.equal(biblioteca.componentes.length, 8);
  assert.equal(biblioteca.permitePrevia, false);
  const gode = await chamarAtelie('gerar_previa_freesewing', { id: 'sandy' });
  assert.equal(gode.podeCortar, false);
  assert.match(await readFile(gode.previaSvg, 'utf8'), /SEM ESCALA/);
  const jardim = await chamarAtelie('estudar_saia_jardim', {});
  assert.equal(jardim.podeCortar, false);
  assert.equal(jardim.portoes.length, 8);
  assert.match(await readFile(jardim.previaSvg, 'utf8'), /Bloco Sarah/);
  const ideiaSaia = { familia: 'saia', caimento: 'abertura_leve', estrutura: 'plano', espessura: 'leve', experiencia: 'iniciante' };
  const propostaSaia = await chamarAtelie('propor_modelagem_de_atelie', ideiaSaia);
  assert.deepEqual(propostaSaia.opcoesDeModelo.map(item => item.id), ['sarah', 'sandy']);
  assert.equal(propostaSaia.acabamentosPorUniao[0].id, 'francesa');
  const consultaVisual = await mcp.call('tools/call', { name: 'propor_modelagem_de_atelie', arguments: ideiaSaia });
  assert.notEqual(consultaVisual.isError, true);
  const imagens = consultaVisual.content.filter(item => item.type === 'image');
  assert.deepEqual(imagens.slice(0, 2).map(item => item.mimeType), ['image/webp', 'image/webp']);
  assert.ok(imagens.slice(2).some(item => item.mimeType === 'image/png'));
  assert.equal(Buffer.from(imagens[0].data, 'base64').toString('ascii', 8, 12), 'WEBP');
  const termo = await mcp.call('tools/call', { name: 'explicar_termo_de_costura', arguments: { termo: 'pence' } });
  assert.equal(termo.content[2].mimeType, 'image/png');
  assert.match(termo.content[1].text, /dobra costurada/i);
  const briefingSaia = await chamarAtelie('conferir_briefing_de_atelie', { referencia: 'Saia midi com cintura definida', modelagem: ideiaSaia });
  assert.equal(briefingSaia.etapa, 'apresentar_proposta_visual');
  assert.equal(briefingSaia.consultoria.opcoesDeModelo[0].id, 'sarah');

  const conferirAtelie = async args => {
    const resposta = await mcp.call('tools/call', { name: 'conferir_briefing_de_atelie', arguments: args });
    assert.notEqual(resposta.isError, true, resposta.content?.[0]?.text);
    return JSON.parse(resposta.content[0].text);
  };
  const referencia = { referencia: 'Cafetã midi de referência' };
  assert.equal((await conferirAtelie(referencia)).etapa, 'apresentar_proposta_visual');
  const pretendido = { ...referencia, proposta: 'Midi com faixa aparente', croquiApresentado: true, tecido: 'Crepe plano de viscose' };
  const medida = { nome: 'Volta do braço na altura da manga', tipo: 'corpo', comoMedir: 'Contorne o braço no ponto onde a manga acaba.', valorCm: 32 };
  const faltaMedir = await conferirAtelie({ ...pretendido, medidas: [{ ...medida, origem: 'estimativa' }], confirmado: true });
  assert.equal(faltaMedir.podeValidarMolde, false);
  assert.equal(faltaMedir.medidasPendentes[0].nome, medida.nome);
  const medido = { ...pretendido, medidas: [{ ...medida, origem: 'medida_confirmada' }] };
  assert.equal((await conferirAtelie(medido)).etapa, 'confirmar_com_a_pessoa');
  assert.equal((await conferirAtelie({ ...medido, confirmado: true })).podeValidarMolde, true);

  const resBriefing = await mcp.call('tools/call', {
    name: 'validar_briefing_short',
    arguments: { medidas: { ...exemploShort, demo: true } },
  }, 4);
  assert.notEqual(resBriefing.isError, true, resBriefing.content?.[0]?.text);
  const dadosBriefing = JSON.parse(resBriefing.content.find(c => c.type === 'text').text);
  assert.equal(dadosBriefing.qualidade.gatesTecnicosOk, true);
  assert.equal(dadosBriefing.comparativoConstrucaoCos.opcoes.length, 2);

  const resShort = await mcp.call('tools/call', {
    name: 'gerar_short',
    arguments: { id: 'mcp-v1', medidas: { ...exemploShort, demo: true } },
  }, 5);
  assert.notEqual(resShort.isError, true, resShort.content?.[0]?.text);
  const dadosShort = JSON.parse(resShort.content.find(c => c.type === 'text').text);
  assert.equal(dadosShort.nivel, 'intermediario');
  assert.equal(dadosShort.clo, null);
  assert.equal((await stat(dadosShort.siteHtml)).isFile(), true);
  assert.equal((await stat(dadosShort.planoDeCorteSvg)).isFile(), true);
  assert.equal((await stat(dadosShort.benchmarkFormasReaisSvg)).isFile(), true);

  const resAudit = await mcp.call('tools/call', {
    name: 'auditar_peca',
    arguments: { id: 'mcp-v1', tipoPeca: 'short' },
  }, 6);
  assert.notEqual(resAudit.isError, true, resAudit.content?.[0]?.text);
  const dadosAudit = JSON.parse(resAudit.content.find(c => c.type === 'text').text);
  assert.equal(dadosAudit.auditoriaIndependente.aprovadoTecnicamente, true);

  const resBlus = await mcp.call('tools/call', {
    name: 'gerar_blusinha',
    arguments: { id: 'mcp-blus', medidas: exemploBlusinha },
  }, 7);
  assert.notEqual(resBlus.isError, true, resBlus.content?.[0]?.text);
  const dadosBlus = JSON.parse(resBlus.content.find(c => c.type === 'text').text);
  assert.equal(dadosBlus.maturidadeV2.nivel, 'M3');

  const resAuditBlus = await mcp.call('tools/call', {
    name: 'auditar_peca',
    arguments: { id: 'mcp-blus', tipoPeca: 'blusinha' },
  }, 8);
  assert.notEqual(resAuditBlus.isError, true, resAuditBlus.content?.[0]?.text);
  const dadosAuditBlus = JSON.parse(resAuditBlus.content.find(c => c.type === 'text').text);
  assert.equal(dadosAuditBlus.qualidade.gatesTecnicosOk, true);

  const resDiagUnificado = await mcp.call('tools/call', {
    name: 'diagnosticar_prova',
    arguments: { tipoPeca: 'vestido', relato: 'A cabeça passa apertada na gola' },
  }, 9);
  assert.notEqual(resDiagUnificado.isError, true, resDiagUnificado.content?.[0]?.text);
  const dadosDiag = JSON.parse(resDiagUnificado.content.find(c => c.type === 'text').text);
  assert.ok(dadosDiag.diagnosticoDiferencial.length >= 1);

  const resBriefKim = await mcp.call('tools/call', {
    name: 'validar_briefing_kimono',
    arguments: { medidas: { bustoCm: 92, quadrilCm: 100, demo: true } },
  }, 10);
  assert.notEqual(resBriefKim.isError, true, resBriefKim.content?.[0]?.text);
  const dadosBriefKim = JSON.parse(resBriefKim.content.find(c => c.type === 'text').text);
  assert.equal(dadosBriefKim.qualidade.gatesTecnicosOk, true);

  const resKim = await mcp.call('tools/call', {
    name: 'gerar_kimono',
    arguments: { id: 'mcp-kim', medidas: { bustoCm: 92, quadrilCm: 100, demo: true } },
  }, 11);
  assert.notEqual(resKim.isError, true, resKim.content?.[0]?.text);
  const dadosKim = JSON.parse(resKim.content.find(c => c.type === 'text').text);
  assert.equal((await stat(dadosKim.pdfMolde)).isFile(), true);
  assert.equal((await stat(dadosKim.briefingVisualMd)).isFile(), true);
  assert.equal((await stat(dadosKim.siteHtml)).isFile(), true);

  const resAuditKim = await mcp.call('tools/call', {
    name: 'auditar_peca',
    arguments: { id: 'mcp-kim', tipoPeca: 'kimono' },
  }, 12);
  assert.notEqual(resAuditKim.isError, true, resAuditKim.content?.[0]?.text);
  const dadosAuditKim = JSON.parse(resAuditKim.content.find(c => c.type === 'text').text);
  assert.equal(dadosAuditKim.qualidade.gatesTecnicosOk, true);

  mcp.child.stdin.end();
});
