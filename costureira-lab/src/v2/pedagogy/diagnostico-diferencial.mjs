/**
 * Biblioteca Transversal de Defeitos de Caimento & Diagnóstico Diferencial (Norma Anexo A.6).
 * Sintoma != Causa: lista causas alternativas, teste reversível para confirmar e contraindicações.
 */

export const CATALOGO_DEFEITOS_CAIMENTO = Object.freeze([
  // SHORTS
  Object.freeze({
    id: 'short-repuxa-sentar',
    categoria: 'short',
    padraoRegex: /sentar|virilha|gancho|repux|cavalo|bumbum.*desce|atrás.*abaixa/i,
    sintoma: 'Aperta na virilha / repuxa ao sentar ou o cós abaixa atrás',
    causasAlternativas: [
      'Profundidade vertical do gancho menor que a altura sentada dinâmica (+2,2 cm) no tecido plano.',
      'Saída horizontal do gancho das Costas (forquilha) estreita demais para o volume real dos glúteos.',
      'Inclinação excessiva na cintura traseira ou folga insuficiente na coxa prendendo a subida ao sentar.',
    ],
    testeReversivelParaConfirmar: 'Solte apenas o ponto longo 4,0 mm na lateral (aproveitando +1,0 cm de reserva por borda) e abaixe 1 cm provisório no centro da curva em U; vista e sente novamente numa cadeira dura para diferenciar largura (coxa/quadril) de profundidade vertical.',
    correcaoCandidata: 'Em nova versão, aumentar folgaDinamicaSentarCm (+0,8 a +1,5 cm) ou saída traseira / folgaQuadrilCm — nunca cortar às cegas o gancho na prova definitiva.',
    contraindicacoes: 'Não aperte laterais nem reduza a altura do cós para tentar "subir" a peça; isso piora a compressão ao sentar.',
    naoAlterarAinda: 'Mantenha as reservas intactas até confirmar o teste reversível sentada.',
  }),
  Object.freeze({
    id: 'short-apertado-coxa-bumbum',
    categoria: 'short',
    padraoRegex: /coxa|bumbum|apert|quadril.*just|marca/i,
    sintoma: 'Aperto nas coxas, culote ou bumbum em pé ou andando',
    causasAlternativas: [
      'Folga insuficiente na circunferência da coxa ou quadril no tecido plano.',
      'Reserva lateral ainda não aproveitada na prova reversível.',
    ],
    testeReversivelParaConfirmar: 'Com a peça em ponto longo 4,0 mm, solte 5 a 10 mm de cada lado usando a reserva lateral (+1,0 cm/borda = até +4,0 cm na volta) e realinhave; observe se as pregas horizontais de tensão desaparecem.',
    correcaoCandidata: 'Aumentar folgaCoxaCm (+2 a +4 cm) e/ou folgaQuadrilCm (+2 a +4 cm) em revisão v2.',
    contraindicacoes: 'Não compense falta de largura na coxa cavando mais a entreperna sem recalcular o gancho.',
    naoAlterarAinda: 'Não apare a reserva lateral antes de aprovar a largura andando e sentando.',
  }),
  Object.freeze({
    id: 'short-nao-passa-quadril',
    categoria: 'short',
    padraoRegex: /passa|não.*sobe|estala|zíper|entrar/i,
    sintoma: 'Cós não passa pelo quadril ao vestir sem zíper',
    causasAlternativas: [
      'O elástico foi cortado curto demais antes de testar o esticamento sobre o quadril.',
      'Abertura do tecido no topo do cós abaixo de quadril + folga de passagem (>= +5 cm).',
    ],
    testeReversivelParaConfirmar: 'Retire o elástico pelo vão aberto de 8 cm e tente vestir só o tecido: se o tecido passar fácil, o problema era o elástico curto!',
    correcaoCandidata: 'Aumentar comprimento do elástico (ou usar folgaAberturaCm maior caso o próprio tecido prenda no quadril).',
    contraindicacoes: 'Nunca dê piques na cintura tentando fazer o tecido ceder.',
    naoAlterarAinda: 'Sempre prove o elástico preso só com alfinete de segurança antes de fechar.',
  }),
  Object.freeze({
    id: 'short-comprimento-barra',
    categoria: 'short',
    padraoRegex: /compr|curto|longo|barra|sobe.*caminh/i,
    sintoma: 'Comprimento longo/curto demais ou barra subindo ao caminhar',
    causasAlternativas: [
      'A barra ainda está aberta com +3,5 cm (inclui reserva) sem a dobra provisória no espelho.',
      'Entreperna estreita na coxa faz a perna subir ao andar.',
    ],
    testeReversivelParaConfirmar: 'Dobre a barra para o avesso na altura desejada com alinhavo largo à mão (10 mm) e dê 10 passos; verifique se sobe ou estabiliza.',
    correcaoCandidata: 'Ajustar deltaComprimentoCm preservando cós e gancho intactos.',
    contraindicacoes: 'Nunca reduza o comprimento cortando pelo topo da cintura (destrói a altura do gancho).',
    naoAlterarAinda: 'Só apare a sobra da barra após aprovar no espelho com o elástico já no lugar.',
  }),
  Object.freeze({
    id: 'short-perna-torcendo',
    categoria: 'short',
    padraoRegex: /torc|entort|puxando.*lado|diagonal/i,
    sintoma: 'Perna torcendo lateralmente ou pregas diagonais na perna',
    causasAlternativas: [
      'Seta do Sentido do Fio cortada enviesada em relação à ourela.',
      'Uma camada escorregou na máquina na viscose por não casar piques ou faltar alinhavo.',
    ],
    testeReversivelParaConfirmar: 'Pendure ou vista e observe se a costura lateral cai reta verticalmente; confira se sobrou tecido numa extremidade da barra.',
    correcaoCandidata: 'Se foi deslocamento na costura, solte o ponto longo 4,0 mm, trave os piques 1 (lateral) e 2 (entreperna) com alfinetes/alinhavo e recosture.',
    contraindicacoes: 'Não tente compensar esticando só um lado na máquina.',
    naoAlterarAinda: 'Verifique primeiro o alinhamento dos piques.',
  }),

  // BLUSINHA
  Object.freeze({
    id: 'blusinha-abre-botoes',
    categoria: 'blusinha',
    padraoRegex: /bot|peito|busto|abr.*frente|repux.*frente/i,
    sintoma: 'Centro da frente abrindo vãos entre os botões no busto',
    causasAlternativas: [
      'Folga de busto insuficiente para tecido plano sem elastano.',
      'Posição vertical do botão não coincide com o ápice do busto.',
    ],
    testeReversivelParaConfirmar: 'Com a peça fechada por alfinetes em ponto longo 4,0 mm, solte 5 a 10 mm nas laterais usando a reserva (+1,0 cm/borda) na altura do busto e teste respirar fundo.',
    correcaoCandidata: 'Aumentar folgaBustoCm (+2 a +4 cm) mantendo casas de botão fechadas só no Estágio 3.',
    contraindicacoes: 'Não aperte o ombro nem estreite o transpasse central.',
    naoAlterarAinda: 'Nunca abra as casas de botão antes da prova física (G7).',
  }),
  Object.freeze({
    id: 'blusinha-cava-prende-braco',
    categoria: 'blusinha',
    padraoRegex: /cava|axila|braç|erguer|levant|manga.*pux/i,
    sintoma: 'Cava prende ao levantar o braço ou ergue toda a barra junto',
    causasAlternativas: [
      'Profundidade da cava excessivamente funda (cava baixa paradoxalmente prende mais o braço!) ou justa na largura do bíceps.',
      'Cabeça da manga costurada fora dos piques (1 frente, 2 costas, topo).',
    ],
    testeReversivelParaConfirmar: 'Solte apenas o alinhavo à mão da cabeça da manga na axila (~4 cm) e observe se o braço ganha liberdade; confira se 1 cm da reserva sob a manga alivia.',
    correcaoCandidata: 'Ajustar profundidadeCavaCm ou folgaBracoCm conforme o teste.',
    contraindicacoes: 'Não cave a cava fundo na tesoura achando que vai soltar o braço; em tecido plano cava baixa prende o movimento.',
    naoAlterarAinda: 'Mantenha a manga apenas alinhavada à mão até testar levantar os dois braços.',
  }),
  Object.freeze({
    id: 'blusinha-pregas-manga',
    categoria: 'blusinha',
    padraoRegex: /prega|franz.*manga|cabeça.*manga|ombro.*sobr/i,
    sintoma: 'Preguinhas visíveis ou papo no topo da cabeça da manga',
    causasAlternativas: [
      'Os +4 mm de embebimento por face não foram distribuídos igualmente entre os piques.',
      'Manga invertida (costas na cava da frente).',
    ],
    testeReversivelParaConfirmar: 'Confira se 1 pique está na Frente e 2 piques nas Costas; puxe suavemente as 2 carreiras de ponto longo 4,0 mm para distribuir sem franzir.',
    correcaoCandidata: 'Realinhar os piques e alinhavar à mão (5 mm) antes de passar a costura definitiva.',
    contraindicacoes: 'Não passe na máquina em definitivo em cima de uma prega; depois de vincar marca.',
    naoAlterarAinda: 'Refaça apenas o alinhavo à mão na cabeça da manga.',
  }),
  Object.freeze({
    id: 'blusinha-ombro-caindo',
    categoria: 'blusinha',
    padraoRegex: /ombro|decote.*caindo|escorreg/i,
    sintoma: 'Ombro caindo para fora ou decote afastando do pescoço',
    causasAlternativas: [
      'Ombro do molde maior que a medida anatômica até o acrômio.',
      'Decote esticado na montagem sem alinhavo/pesponto de estabilidade na viscose.',
    ],
    testeReversivelParaConfirmar: 'Alfinete +0,5 cm na costura do ombro (usando a reserva do ombro) inclinando suavemente até a ponta e avalie no espelho.',
    correcaoCandidata: 'Ajustar ombroCm e estabilizar o viés do decote antes do revel.',
    contraindicacoes: 'Não puxe o revel nem estique o decote no ferro.',
    naoAlterarAinda: 'Ajuste no ponto longo 4,0 mm antes de fixar o revel.',
  }),
  Object.freeze({
    id: 'blusinha-barra-torcida',
    categoria: 'blusinha',
    padraoRegex: /barra.*ondul|curva.*torc|revel.*pux/i,
    sintoma: 'Barra curva ondulando ou repuxando na curva da frente',
    causasAlternativas: [
      'Tentativa de dobrar 1 cm de uma vez na curva sem costura guia a 0,5 cm nem alinhavo.',
    ],
    testeReversivelParaConfirmar: 'Desmanche a dobra provisória, passe costura guia a 0,5 cm (ponto 3,0 mm), vincando 0,5 + 0,5 cm no ferro e alinhavando à mão antes de pespontar.',
    correcaoCandidata: 'Executar dobra dupla estreita 0,5 + 0,5 cm após guia de dobra.',
    contraindicacoes: 'Não corte nem faça bainha larga (> 1,5 cm) na parte curva.',
    naoAlterarAinda: 'Treine a curva no retalho antes.',
  }),

  // VESTIDO
  Object.freeze({
    id: 'vestido-cabeca-nao-passa',
    categoria: 'vestido',
    padraoRegex: /cabeça|pescoç|passa.*gola|apert.*gola|decote/i,
    sintoma: 'Cabeça passa apertada ou gola alta repuxa o pescoço',
    causasAlternativas: [
      'Profundidade da fenda frontal ainda curta ou abertura insuficiente para o contorno da cabeça.',
      'Tira da gola fechada apertada sem usar a reserva de ponta (+4 cm).',
    ],
    testeReversivelParaConfirmar: 'Com a peça em alinhavo à mão na gola e fenda aberta (sem ainda cortar entre costuras se possível), meça a abertura real e veja quantos cm extras de fenda dão folga >= cabeça + 2 cm.',
    correcaoCandidata: 'Usar `revisar` com `ajuste: "fenda"` (`deltaCm: +2` a `+4`) e aproveitar os +4 cm de reserva da tira da gola.',
    contraindicacoes: 'Nunca feche o anel da gola ou corte o revel definitivo antes do teste de cabeça.',
    naoAlterarAinda: 'Mantenha fenda e gola apenas alinhavadas até confirmar passagem confortável.',
  }),
  Object.freeze({
    id: 'vestido-axila-ou-avesso-manga',
    categoria: 'vestido',
    padraoRegex: /axila|braç|avesso|manga.*abert|sob.*braço/i,
    sintoma: 'Curva sob o braço puxa ou mostra muito o avesso pela manga',
    causasAlternativas: [
      'Abertura da manga larga demais expondo o avesso em repouso.',
      'Curva sob o braço justa ao levantar os braços.',
    ],
    testeReversivelParaConfirmar: 'Com laterais em ponto longo 4,0 mm, solte 5 mm na reserva sob o braço ou prenda 2 cm provisórios na boca da manga no espelho para medir o delta ideal.',
    correcaoCandidata: 'Usar `revisar` com `ajuste: "manga"` (`deltaCm` positivo para ampliar ou negativo para fechar abertura).',
    contraindicacoes: 'Não dê piques profundos na curva sob o braço durante a prova.',
    naoAlterarAinda: 'Registre a prova física com o valor medido antes de gerar nova revisão.',
  }),
  Object.freeze({
    id: 'vestido-faixa-cintura',
    categoria: 'vestido',
    padraoRegex: /faixa|cintura|quadril|lateral|apert/i,
    sintoma: 'Lateral aperta na faixa/cintura ou fica larga demais',
    causasAlternativas: [
      'Largura do corpo na altura da faixa muito próxima da cintura sem folga suficiente.',
    ],
    testeReversivelParaConfirmar: 'Solte o ponto longo 4,0 mm nas laterais usando a reserva (+1,0 cm por aba = até +4,0 cm na volta) ou prenda excesso com alinhavo temporário para medir o ajuste.',
    correcaoCandidata: 'Aprovar ajuste na prova reversível antes de aparar reservas ou executar acabamento definitivo.',
    contraindicacoes: 'Não faça Costura Francesa antes de aprovar a folga na faixa com os braços erguidos.',
    naoAlterarAinda: 'Aproveite a reserva lateral intacta.',
  }),
  Object.freeze({
    id: 'vestido-fenda-franzida',
    categoria: 'vestido',
    padraoRegex: /fenda|revel|bico|pont.*franz|repux.*fenda/i,
    sintoma: 'Bico inferior da fenda frontal franze ou forma papo ao virar',
    causasAlternativas: [
      'O corte central parou longe do último ponto na ponta em V/U.',
      'Viscose fluida deslocou sem alinhavo à mão ao costurar o contorno fino.',
    ],
    testeReversivelParaConfirmar: 'Olhe pelo avesso sem forçar: se o corte estiver a mais de 3 mm da costura, aproxime a ponta da tesoura fina com cuidado até ~1,5 mm da linha (sem cortar o fio).',
    correcaoCandidata: 'Re-alinhavar o revel à mão em volta da fenda e passar ponto curto (1,8 mm) no contorno em V/U.',
    contraindicacoes: 'Nunca dê corte transversal antes de garantir que a costura fechou firme o bico.',
    naoAlterarAinda: 'Passe o revel primeiro com ferro pelo avesso após o corte rente.',
  }),
]);

export function diagnosticarProvaUnificado({ tipoPeca = 'short', relato, etapaAtual = null, contextoModelo = null }) {
  const texto = String(relato || '').trim();
  const candidatos = CATALOGO_DEFEITOS_CAIMENTO.filter(d => d.categoria === tipoPeca);
  const achados = candidatos.filter(d => d.padraoRegex.test(texto));

  const fallback = {
    id: `${tipoPeca}-inspecao-geral`,
    categoria: tipoPeca,
    sintoma: etapaAtual ? `Dúvida na etapa: ${etapaAtual}` : `Orientação de montagem (${tipoPeca})`,
    causasAlternativas: [
      'Sintoma ainda genérico ou travamento na montagem na mesa antes de vestir.',
    ],
    testeReversivelParaConfirmar: 'Confira piques, lado direito/avesso, sentido do fio e certifique-se de estar em ponto longo 4,0 mm sem ter aparado reservas.',
    correcaoCandidata: 'Enviar foto na mesa ("parei aqui") mostrando marcas e piques antes de cortar ou alterar medidas.',
    contraindicacoes: 'Não apare reservas nem desfaça costuras sem antes identificar qual camada ficou deslocada.',
    naoAlterarAinda: 'Mantenha o molde intacto até identificar a causa no teste reversível.',
  };

  const lista = achados.length > 0 ? achados : [fallback];
  return {
    tipoPeca,
    relato: texto,
    etapaAtual,
    diagnosticoDiferencial: lista.map(d => ({
      id: d.id,
      sintoma: d.sintoma,
      causasAlternativas: d.causasAlternativas,
      testeReversivelParaConfirmar: d.testeReversivelParaConfirmar,
      correcaoCandidata: d.correcaoCandidata,
      contraindicacoes: d.contraindicacoes,
      naoAlterarAinda: d.naoAlterarAinda,
    })),
    resumoContexto: contextoModelo?.medidas ? {
      nivel: contextoModelo.medidas.nivel ?? null,
      statusMolde: contextoModelo.statusMolde ?? null,
    } : null,
  };
}
