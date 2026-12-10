// Núcleo transversal de estudo: composição não é estrutura; observação não é aprovação.
export const FAMILIAS_ATELIE = Object.freeze([
  {id:'short',nome:'Shorts de tecido plano',estado:'motor_existente',ferramenta:'gerar_short',medidas:['cintura','quadril','coxa','gancho sentado'],tecnicas:['gancho','cós','barra']},
  {id:'kimono',nome:'Kimono-cardigã',estado:'motor_existente',ferramenta:'gerar_kimono',medidas:['busto','quadril','ombros','manga'],tecnicas:['manga plana','faixa','barra']},
  {id:'blusinha',nome:'Blusinha de tecido plano',estado:'motor_existente',ferramenta:'gerar_blusinha',medidas:['busto','ombro','cava','braço'],tecnicas:['revel','manga','botões']},
  {id:'vestido',nome:'Vestido midi de gola alta',estado:'motor_existente',ferramenta:'gerar_prova',medidas:['busto','quadril','cabeça','comprimento'],tecnicas:['gola','fenda','barra']},
  {id:'cafeta',nome:'Caftã',estado:'demonstracao',ferramenta:'gerar_cafeta_demonstracao',medidas:['busto','quadril','cabeça'],tecnicas:['revel','fenda','barra']},
  {id:'saia',nome:'Saia evasê ou franzida',estado:'pesquisa',medidas:['cintura','quadril','altura do quadril','comprimento'],tecnicas:['cós','pences','barra','fecho']},
  {id:'calca',nome:'Calça de tecido plano',estado:'pesquisa',medidas:['cintura','quadril','gancho sentado','coxa','joelho','entreperna'],tecnicas:['gancho','cós','fecho','barra']},
  {id:'camisa',nome:'Camisa',estado:'pesquisa',medidas:['busto','ombro','pescoço','cava','braço','punho'],tecnicas:['gola','carcela','punho','casas']},
  {id:'malha',nome:'Camiseta e roupas de malha',estado:'pesquisa',medidas:['busto','quadril','ombro','cava','elasticidade e recuperação'],tecnicas:['gola de malha','costura elástica','barra']},
  {id:'casaco',nome:'Casaco e blazer',estado:'pesquisa',medidas:['busto','ombro','braço','folga de camadas','comprimento'],tecnicas:['entretela','forro','gola','manga']},
  {id:'colete',nome:'Colete e top de tecido plano',estado:'pesquisa',medidas:['busto','cintura','ombros','cava','comprimento'],tecnicas:['revel','forro','pence','fecho']},
  {id:'macacao',nome:'Macacão',estado:'pesquisa',medidas:['busto','quadril','tronco total','gancho sentado','coxa'],tecnicas:['passagem','gancho','fecho','cós']},
  {id:'infantil',nome:'Roupa infantil',estado:'pesquisa',medidas:['altura','busto','cintura','quadril','mobilidade'],tecnicas:['passagem','fechos','acabamento confortável']},
]);
const ETAPAS_PESQUISA = ['Definir construção e tecido','Escolher método técnico e fontes verificadas','Implementar adaptador e reservas','Auditar geometria, anatomia, montagem e guia','Gerar somente protótipo após G0–G5','Registrar prova real antes de aprovação'];
export function planejarFamilia(id) {
  const f=FAMILIAS_ATELIE.find(x=>x.id===id);
  if (!f) return {id,estado:'pesquisa',podeGerarMolde:false,etapas:ETAPAS_PESQUISA};
  return {...f,podeGerarMolde:f.estado==='motor_existente',etapas:ETAPAS_PESQUISA,
    aviso:f.estado==='motor_existente'?'Usar gerador e portões da variante; prova física continua necessária.':'Estudo ou demonstração: não liberar molde para corte real.'};
}
export const TECIDOS_ESTUDO = Object.freeze([
  {nome:'Tricoline',estrutura:'plano',perfil:'Estável · boa para aprender',agulha:'Universal 75/11–80/12 como ponto de partida',cuidado:'Confirme composição e etiqueta; teste o vinco e a transparência.'},
  {nome:'Viscose plana',estrutura:'plano',perfil:'Fluida · pode deslocar',agulha:'Microtex 70/10 como ponto de partida',cuidado:'Apoie todo o pano; teste agulha e ferro no retalho.'},
  {nome:'Linho',estrutura:'plano',perfil:'Estruturado · pode desfiar',agulha:'Universal 80/12 como ponto de partida',cuidado:'Teste a borda e o vinco; misturas mudam o comportamento.'},
  {nome:'Crepe / musseline',estrutura:'confirmar',perfil:'Textura ou transparência variável',agulha:'Confirmar estrutura, espessura e teste',cuidado:'Não inferir fibra pelo nome; verificar brilho e marcas do ferro.'},
  {nome:'Sarja / gabardine',estrutura:'plano',perfil:'Pode ser encorpada',agulha:'Universal ou jeans conforme densidade, testar',cuidado:'Simule cruzamento de camadas; confirme se há elastano.'},
  {nome:'Cetim',estrutura:'confirmar',perfil:'Liso · pode escorregar ou marcar',agulha:'Microtex fina se tecido plano leve, testar',cuidado:'Confirme a fibra; teste marcas de agulha, calor e deslocamento das camadas.'},
  {nome:'Jeans / sarja pesada',estrutura:'plano',perfil:'Espesso · cruzamentos volumosos',agulha:'Jeans conforme a espessura e o manual',cuidado:'Teste a passagem sobre emendas e a capacidade da máquina, sem forçar.'},
  {nome:'Moletom',estrutura:'malha',perfil:'Volume e recuperação variáveis',agulha:'Jersey ou stretch conforme a amostra',cuidado:'Verifique elasticidade, espessura e compatibilidade do molde.'},
  {nome:'Meia malha / ribana',estrutura:'malha',perfil:'Elástica · recuperação importa',agulha:'Jersey ou stretch conforme amostra',cuidado:'Não usar molde de tecido plano sem adaptação validada.'},
]);
export function estudarAmostra({estrutura='desconhecida',composicao='',larguraUtilCm,antesCm,depoisCm,repousoCm,esticadoCm,recuperadoCm,desfia='nao_testado',ferro='nao_testado',costura='nao_testado'}={}) {
  const positivos=(...xs)=>xs.every(x=>Number.isFinite(x)&&x>0);
  const encolhimento=positivos(antesCm,depoisCm)?(antesCm-depoisCm)/antesCm*100:null;
  const elasticidade=positivos(repousoCm,esticadoCm)&&esticadoCm>=repousoCm?(esticadoCm-repousoCm)/repousoCm*100:null;
  const deformacaoResidual=positivos(repousoCm,recuperadoCm)?(recuperadoCm-repousoCm)/repousoCm*100:null;
  const pendencias=[];
  if(!['plano','malha'].includes(estrutura))pendencias.push('Confirmar estrutura: tecido plano ou malha.');
  if(!composicao.trim())pendencias.push('Confirmar composição na etiqueta; não adivinhar pela aparência.');
  if(!positivos(larguraUtilCm))pendencias.push('Medir largura útil sem ourelas.');
  if(encolhimento===null)pendencias.push('Medir a amostra antes e depois do cuidado previsto.');
  if(elasticidade===null||deformacaoResidual===null)pendencias.push('Medir extensão e recuperação em cada sentido separadamente.');
  if(positivos(esticadoCm,recuperadoCm)&&recuperadoCm>esticadoCm)pendencias.push('Repetir o teste: a medida após soltar excede a medida esticada.');
  if(desfia==='nao_testado')pendencias.push('Testar desfiamento na borda.');
  if(ferro!=='ok')pendencias.push('Confirmar o ferro conforme etiqueta em retalho.');
  if(costura!=='ok')pendencias.push('Confirmar ponto e agulha em retalho.');
  return {estrutura,composicao,larguraUtilCm,encolhimentoPct:encolhimento,elasticidadePct:elasticidade,deformacaoResidualPct:deformacaoResidual,pendencias,
    permiteEncaminharAoBriefing:pendencias.length===0,aprovaCorte:false,
    aviso:'Medições de uma amostra não certificam o tecido inteiro, nem substituem os portões ou a prova da peça.'};
}
export const DIAGNOSTICOS_BANCADA = Object.freeze([
 {id:'laco',nome:'Laçadas ou ninho de linha',icone:'falhas',hipoteses:['Linha superior fora do percurso ou do tensor.','Bobina, agulha ou início do ponto inadequados.'],teste:'Pare. Consulte o manual para retirar o enrosco sem forçar e repasse a linha. Costure em novo retalho.',limite:'Não acione cortador ou volante com o mecanismo preso.'},
 {id:'repuxo',nome:'Tecido franzido sem querer',icone:'repuxo',hipoteses:['Tensão, agulha, linha ou ponto inadequados.','Transporte desigual ou tecido esticado.'],teste:'Compare dois retalhos. Altere uma variável por vez e mantenha a regulagem original anotada.',limite:'Não estique o tecido para corrigir a costura.'},
 {id:'desvio',nome:'Costura saiu da guia',icone:'desvio',hipoteses:['Borda deslocada, pressão das mãos ou velocidade excessiva.'],teste:'Meça a margem em três pontos, marque uma guia e repita devagar em retalho.',limite:'Na roupa, verifique a linha nominal e a reserva antes de desmanchar.'},
 {id:'falha_ponto',nome:'Pontos pulados',icone:'falha_ponto',hipoteses:['Agulha gasta, inadequada ou mal instalada.','Tecido elástico, passagem de linha ou problema mecânico.'],teste:'Com a máquina desligada, confira a instalação e a agulha indicada no manual. Teste em retalho.',limite:'Se persistir após ajustes seguros, procure assistência; não force.'}
]);
export function diagnosticarBancada(id) {
 const item=DIAGNOSTICOS_BANCADA.find(x=>x.id===id);
 return item?{...item,diagnosticoConfirmado:false}: {diagnosticoConfirmado:false,aviso:'Descreva o sintoma e a etapa. Examine direito e avesso, sem executar reparo irreversível.'};
}
export const ESCOLA_ATELIE = Object.freeze([
  {id:'preparo',nome:'Prepare a máquina',gestos:['Com a máquina desligada, confira agulha e sapatilha.','Siga o percurso da linha e da bobina do manual do modelo.','Faça um teste em duas camadas.'],confira:'Pontos formados nos dois lados; sem travamento.',icone:'preparo'},
  {id:'reta',nome:'Reta e início do ponto',gestos:['Alinhe duas camadas.','Costure devagar pela guia.','Meça início, meio e fim.'],confira:'Margem uniforme, sem laçadas.',icone:'reta'},
  {id:'curva',nome:'Curva e canto',gestos:['Trace uma curva e um canto.','Reduza a velocidade.','No canto, pare com a agulha embaixo e reposicione.'],confira:'Curva lisa e canto no risco.',icone:'curva'},
  {id:'francesa',nome:'Costura francesa',gestos:['Avesso com avesso: primeira passada.','Confira antes de aparar.','Vire direito com direito e feche.'],confira:'Borda crua totalmente guardada.',icone:'francesa'},
  {id:'barra',nome:'Barra de dobra dupla',gestos:['Dobre e vinque no retalho.','Dobre de novo.','Costure mantendo a largura.'],confira:'Borda escondida; sem ondulação.',icone:'barra'},
  {id:'falhas',nome:'Quando a máquina falha',gestos:['Pare se embolar ou travar.','Não force volante nem cortador.','Siga o manual para liberar e repassar a linha.'],confira:'Teste novo em retalho antes da roupa.',icone:'falhas'},
]);
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arte=(id)=>{
 const base='<rect x="15" y="10" width="170" height="95" rx="7" fill="#c3d6c7" stroke="#385b4a" stroke-width="2"/>';
 const d={preparo:'<rect x="35" y="25" width="130" height="62" rx="8" fill="#f7f1e4" stroke="#385b4a" stroke-width="2"/><path d="M45 38H100V69H63V92H45Z" fill="#d5d9d2" stroke="#385b4a"/><path d="M87 39V83" stroke="#385b4a" stroke-width="2"/><circle cx="139" cy="57" r="13" fill="none" stroke="#9e5335" stroke-width="3"/><path d="M132 57h14" stroke="#9e5335" stroke-width="2"/>',repuxo:'<path d="M25 45q15-18 30 0t30 0t30 0t30 0t30 0M25 70q15-18 30 0t30 0t30 0t30 0t30 0" stroke="#597f6d" fill="none" stroke-width="3"/><path d="M25 58H175" stroke="#9e5335" stroke-width="3" stroke-dasharray="4 3"/>',desvio:'<path d="M25 25H175" stroke="#385b4a" stroke-width="2"/><path d="M25 42Q95 100 175 44" stroke="#9e5335" stroke-width="3" fill="none" stroke-dasharray="5 4"/>',falha_ponto:'<path d="M25 60H55M62 60H78M108 60H125M132 60H175" stroke="#9e5335" stroke-width="3" stroke-dasharray="5 3"/><path d="M80 79V70H105V79" stroke="#385b4a" fill="none" stroke-width="2"/>',reta:'<path d="M35 25V90M50 25V90" stroke="#9e5335" stroke-width="3" stroke-dasharray="5 4"/><path d="M35 50H15M35 75H15" stroke="#385b4a"/>',curva:'<path d="M35 82Q45 23 97 26H150V82" fill="none" stroke="#9e5335" stroke-width="3" stroke-dasharray="5 4"/><circle cx="150" cy="26" r="6" fill="#9e5335"/>',francesa:'<path d="M35 80H105V39H140V80H170" fill="none" stroke="#385b4a" stroke-width="8"/><path d="M105 48H140M35 88H170" stroke="#9e5335" stroke-width="2" stroke-dasharray="4 3"/>',barra:'<path d="M25 68H165V86H35V77H165" fill="none" stroke="#385b4a" stroke-width="6"/><path d="M25 59H165" stroke="#9e5335" stroke-dasharray="5 4" stroke-width="2"/>',falhas:'<path d="M45 50q20-40 35 8t30 0t30 0M45 75q35-45 48 0t45-8" fill="none" stroke="#9e5335" stroke-width="3"/><circle cx="165" cy="28" r="12" fill="#9e5335"/><path d="M159 22l12 12m0-12-12 12" stroke="white" stroke-width="2"/>',plano:'<path d="M30 20V95M50 20V95M70 20V95M90 20V95M110 20V95M130 20V95M150 20V95M170 20V95M20 30H180M20 50H180M20 70H180M20 90H180" stroke="#6d9680" stroke-width="3"/>',malha:'<path d="M30 25q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40" fill="none" stroke="#385b4a" stroke-width="3"/>',medir:'<path d="M25 80H175M25 72V88M175 72V88" stroke="#9e5335" stroke-width="3"/><path d="M50 74v12m25-12v12m25-12v12m25-12v12m25-12v12" stroke="#385b4a"/><text x="100" y="55" text-anchor="middle" font-size="20" fill="#385b4a">cm</text>'};
 return '<svg viewBox="0 0 200 115" role="img" aria-label="Esquema de '+e(id)+'">'+base+(d[id]||d.medir)+'</svg>';
};
export function renderizarAtelieVisual(tecido='') {
 return '<section class="atelie-estudo" aria-label="Biblioteca de estudo"><h2>Estude antes de cortar</h2><p class="atelie-sub">Amostras, exercícios e novas roupas · sem liberar corte automaticamente.</p>'+
 '<details open><summary>Conheça seu tecido'+(tecido?' · '+e(tecido):'')+'</summary><div class="atelie-grid">'+TECIDOS_ESTUDO.map(t=>'<article>'+arte(t.estrutura==='malha'?'malha':t.estrutura==='plano'?'plano':'medir')+'<h3>'+e(t.nome)+'</h3><strong>'+e(t.perfil)+'</strong><p>'+e(t.cuidado)+'</p><small>'+e(t.agulha)+'</small></article>').join('')+'</div>'+
 '<div class="atelie-amostra"><h3>Laboratório do retalho</h3><p>Meça em um sentido por vez. Repita no outro sentido.</p>'+arte('medir')+'<div class="atelie-inputs"><label>Antes de lavar (cm)<input type="number" min="0.1" step="any" data-amostra="antes"></label><label>Depois (cm)<input type="number" min="0.1" step="any" data-amostra="depois"></label><label>Em repouso (cm)<input type="number" min="0.1" step="any" data-amostra="repouso"></label><label>Esticado (cm)<input type="number" min="0.1" step="any" data-amostra="esticado"></label><label>Após soltar (cm)<input type="number" min="0.1" step="any" data-amostra="recuperado"></label></div><output data-amostra-resultado aria-live="polite">Preencha as medidas da sua amostra.</output><p><small>Teste também desfiamento, transparência, ferro conforme etiqueta e ponto em retalho. Não corte só com base nestes valores.</small></p></div></details>'+
 '<details><summary>Escola de costura · exercícios</summary><div class="atelie-grid">'+ESCOLA_ATELIE.map(t=>'<article>'+arte(t.icone)+'<h3>'+e(t.nome)+'</h3><ol>'+t.gestos.map(g=>'<li>'+e(g)+'</li>').join('')+'</ol><p class="atelie-confira">Confira: '+e(t.confira)+'</p></article>').join('')+'</div></details>'+
 '<details><summary>Algo deu errado? · diagnóstico visual</summary><div class="atelie-grid">'+DIAGNOSTICOS_BANCADA.map(t=>'<article>'+arte(t.icone)+'<h3>'+e(t.nome)+'</h3><p>'+e(t.teste)+'</p><p class="atelie-confira">'+e(t.limite)+'</p><details><summary>Possíveis causas</summary><ul>'+t.hipoteses.map(h=>'<li>'+e(h)+'</li>').join('')+'</ul></details></article>').join('')+'</div><small>Desenhos esquemáticos, não diagnóstico confirmado. Fotografe os dois lados da costura para investigação.</small></details>'+
 '<details><summary>Novas peças · catálogo de estudo</summary><div class="atelie-familias">'+FAMILIAS_ATELIE.map(f=>'<article><h3>'+e(f.nome)+'</h3><small>'+({motor_existente:'Motor existente · prova necessária',demonstracao:'Demonstração · não cortar',pesquisa:'Em estudo · sem molde liberado'}[f.estado])+'</small><p>'+e(f.tecnicas.join(' · '))+'</p></article>').join('')+'</div></details></section>';
}
export const CSS_ATELIE_VISUAL=`
.atelie-estudo{margin:1.2rem 0 2rem}.atelie-sub{color:var(--suave)}.atelie-estudo details{border:1px solid var(--linha);border-radius:.65rem;background:#fffdf7;padding:.6rem 1rem;margin:.75rem 0}.atelie-grid,.atelie-familias{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.8rem;margin:.65rem 0}.atelie-grid article,.atelie-familias article{border:1px solid var(--linha);border-radius:.5rem;padding:.7rem;min-width:0}.atelie-grid svg,.atelie-amostra svg{width:100%;max-height:135px;display:block}.atelie-grid h3,.atelie-familias h3{font-size:1.05rem;margin:.3rem 0}.atelie-grid p,.atelie-grid li,.atelie-familias p{font-size:.9rem;line-height:1.4}.atelie-grid ol{padding-left:1.2rem}.atelie-grid small,.atelie-familias small{color:var(--suave)}.atelie-confira{background:#eef3ed;padding:.4rem;border-radius:.3rem}.atelie-amostra{border-top:1px solid var(--linha);padding:.7rem 0}.atelie-inputs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:.5rem}.atelie-inputs label{font-size:.85rem;display:grid;gap:.25rem}.atelie-inputs input{width:100%;min-height:44px;border:1px solid #a4b2a9;border-radius:.3rem;padding:.5rem;font:inherit}.atelie-amostra output{display:block;padding:.7rem;margin:.6rem 0;background:#eef3ed;border-radius:.3rem;font-weight:650}@media print{.atelie-estudo{display:none}}
`;
export const JS_ATELIE_VISUAL=`
(() => {for(const painel of document.querySelectorAll('.atelie-amostra')){
 const campos=[...painel.querySelectorAll('[data-amostra]')];const out=painel.querySelector('[data-amostra-resultado]');
 const ler=k=>{const v=campos.find(c=>c.dataset.amostra===k)?.valueAsNumber;return Number.isFinite(v)&&v>0?v:null;};
 const pct=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:1})+'%';
 const atualizar=()=>{const a=ler('antes'),d=ler('depois'),r=ler('repouso'),s=ler('esticado'),f=ler('recuperado');const v=[];
 if(a&&d)v.push('Encolhimento (negativo = aumento): '+pct((a-d)/a*100));
 if(r&&s&&s>=r)v.push('Elasticidade medida: '+pct((s-r)/r*100));
 if(r&&f)v.push('Deformação residual: '+pct((f-r)/r*100));
 out.textContent=v.join(' · ')||'Preencha as medidas da sua amostra.';};
 campos.forEach(c=>c.addEventListener('input',atualizar));atualizar();
}})();
`;

/** A expansão genérica é um plano de estudo, não um gerador universal fictício. */
export function avaliarProntidaoNovaFamilia({id,metodoVerificado=false,adaptadorImplementado=false,auditorIndependente=false,guiaRevisado=false,perfilTextilConfirmado=false,gates=[]}={}) {
 const f=planejarFamilia(id);
 const pendencias=[];
 if(!metodoVerificado)pendencias.push('Método e fonte técnica aplicáveis.');
 if(!adaptadorImplementado)pendencias.push('Adaptador da construção com reservas e grafo de operações.');
 if(!auditorIndependente)pendencias.push('Auditoria independente dos contornos e da anatomia.');
 if(!guiaRevisado)pendencias.push('Guia visual revisado por operação e coerente com PDF.');
 if(!perfilTextilConfirmado)pendencias.push('Perfil têxtil confirmado por amostra.');
 const ids=['G0_EVIDENCIA_TECNICA','G1_ENTRADAS_VALIDAS','G2_GEOMETRIA_CONFERIDA','G3_ANATOMIA_REVISADA','G4_CONFECCAO_REVISADA','G5_DIDATICA_REVISADA'];
 for(const g of ids)if(gates.filter(x=>x.id===g).length!==1||!gates.some(x=>x.id===g&&x.status==='PASS'&&Array.isArray(x.evidencias)&&x.evidencias.length&&(!x.bloqueios||!x.bloqueios.length)))pendencias.push(g);
 return {familia:f.id,estado:f.estado,pendencias,prontoParaRevisaoDePrototipo:pendencias.length===0,aprovaCorte:false,aprovacaoFisica:false,aviso:'Triagem de desenvolvimento; o gerador da categoria ainda deve executar e registrar os próprios portões. Declarações fornecidas não substituem evidência.'};
}
