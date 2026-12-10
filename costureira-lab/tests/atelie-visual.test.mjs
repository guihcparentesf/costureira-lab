import test from 'node:test';
import assert from 'node:assert/strict';
import { estudarAmostra, planejarFamilia, avaliarProntidaoNovaFamilia, diagnosticarBancada, renderizarAtelieVisual, JS_ATELIE_VISUAL } from '../src/atelie-visual.mjs';
import { gerarHtmlDemonstracaoVisual } from '../exemplos/saia-ficticia-visual.mjs';
import { Script } from 'node:vm';
import { readFile } from 'node:fs/promises';
test('Amostra: cálculo medido não aprova corte e não inventa dado ausente',()=>{
 const a=estudarAmostra({antesCm:20,depoisCm:19,repousoCm:10,esticadoCm:12,recuperadoCm:10.5});
 assert.equal(a.encolhimentoPct,5);assert.equal(a.elasticidadePct,20);assert.equal(a.deformacaoResidualPct,5);
 assert.equal(a.aprovaCorte,false);assert.equal(a.permiteEncaminharAoBriefing,false);
 assert.equal(estudarAmostra().encolhimentoPct,null);
 assert.ok(estudarAmostra({repousoCm:10,esticadoCm:12,recuperadoCm:13}).pendencias.some(x=>x.includes('excede')));
});
test('Famílias desconhecidas e em pesquisa não liberam molde',()=>{
 for(const id of ['saia','macacao','desconhecida','cafeta']) assert.equal(planejarFamilia(id).podeGerarMolde,false);
 assert.equal(planejarFamilia('short').podeGerarMolde,true);
 assert.equal(avaliarProntidaoNovaFamilia({id:'saia'}).prontoParaRevisaoDePrototipo,false);
 assert.equal(avaliarProntidaoNovaFamilia({id:'saia',metodoVerificado:true,adaptadorImplementado:true,auditorIndependente:true,guiaRevisado:true,perfilTextilConfirmado:true}).aprovaCorte,false);
 assert.equal(diagnosticarBancada('laco').diagnosticoConfirmado,false);
});
test('HTML real de demonstração: navegação, estudo e proibição de corte', async ()=>{
 const html=gerarHtmlDemonstracaoVisual();
 assert.equal((html.match(/<article class="etapa"/g)||[]).length,5);
 assert.match(html,/id="estudo-atelie"/);assert.match(html,/Sem molde liberado para corte/);
 assert.doesNotMatch(html,/class="imprimir" href=/);
 assert.match(html,/Laboratório do retalho/);assert.match(html,/diagnóstico visual/);
 assert.match(html,/data:image\/webp;base64,/);
 assert.match(html,/Vídeo real[\s\S]*?youtube\.com\/watch/);
 assert.doesNotMatch(html,/<iframe|<script\s+src=/);
 assert.match(html,/Do bloco reto à saia evasê/);
 assert.match(html,/href="\.\/acervo-freesewing\.html"/);
 assert.doesNotMatch(html,/Corte pela linha lisa de fora/);
 const gravado = await readFile(new URL('../../docs/demonstracoes/saia-ficticia-visual.html', import.meta.url), 'utf8');
 assert.equal(gravado.replace(/\r\n/g, '\n'), html.replace(/^[ \t]+$/gm, ''));
 assert.doesNotThrow(()=>new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]));
 assert.doesNotThrow(()=>new Script(JS_ATELIE_VISUAL));
 assert.match(renderizarAtelieVisual('<x>'),/&lt;x&gt;/);
});
