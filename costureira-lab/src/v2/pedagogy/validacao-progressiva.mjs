/**
 * Plano de Validação Progressiva por Custo/Risco do Tecido e Treino em Retalho (Norma Anexo A.8 e §11).
 */

export const RISCOS_TECIDO = ['baixo_teste', 'medio', 'alto_caro_unico'];

export function construirPlanoValidacaoProgressiva({
  categoria = 'peca',
  tecidoNome = 'Viscose plana',
  perfilTecido = null,
  riscoTecido = 'medio',
  experiencia = 'iniciante',
  nivel = 'iniciante',
}) {
  const tecidoFinoDesfiavel = /viscose|cambraia|crepe|sed|musseline/i.test(`${tecidoNome} ${perfilTecido?.id ?? ''}`);
  const riscoAlto = riscoTecido === 'alto_caro_unico';

  const degraus = [
    {
      id: 'auditoria_digital',
      titulo: '1. Auditoria digital & calibração A4 (5 × 5 cm)',
      obrigatoria: true,
      justificativa: 'Confere polígonos, reservas de segurança e escala real da impressora antes de gastar tecido.',
    },
    {
      id: 'prototipo_papel_opcional',
      titulo: '2. Protótipo rápido em papel (miniatura)',
      obrigatoria: false,
      justificativa: 'Útil se tiver dúvida espacial em dobras ou encaixes (ex.: manobra em U); não substitui prova no corpo.',
    },
    {
      id: 'treino_retalho_obrigatorio',
      titulo: '3. Treino obrigatório em retalho (15 × 15 cm do próprio tecido)',
      obrigatoria: true,
      justificativa: 'Valida tensão da bobina, agulha sem puxar fio, ponto de alinhavo 4,0 mm e ferro no avesso antes da peça.',
    },
    {
      id: 'toile_proporcional',
      titulo: riscoAlto ? '4. Toile / peça piloto OBRIGATÓRIA em tecido barato semelhante' : '4. Toile / tecido piloto (recomendado se primeira vez no bloco)',
      obrigatoria: riscoAlto,
      justificativa: riscoAlto
        ? 'Como o tecido definitivo tem risco alto (caro/peça única), faça primeiro uma peça teste em algodão/viscose barata antes de cortar o tecido bom.'
        : 'Para tecido de risco baixo/médio, a própria peça com reservas de iniciante + ponto longo 4,0 mm já funciona como prova reversível.',
    },
    {
      id: 'prova_reversivel_g7',
      titulo: '5. Montagem reversível (4,0 mm s/ retrocesso) & Prova no corpo (G7)',
      obrigatoria: true,
      justificativa: 'Permite testar passagem, mobilidade e comprimento no corpo ANTES de aparar reservas ou fechar definitivo.',
    },
    {
      id: 'acabamento_definitivo',
      titulo: '6. Acabamento definitivo e aparo controlado pós-G7',
      obrigatoria: true,
      justificativa: 'Só ocorre após aprovação da prova física no corpo (G7).',
    },
  ];

  const checklistRetalho = [
    {
      id: 'retalho-tensao',
      titulo: 'Ponto reto definitivo (Tecla 1 · 2,2–2,5 mm · Tensão 4)',
      comoFazer: `Junte 2 camadas do retalho (${tecidoNome}) direito com direito e costure 10 cm deixando 15–20 cm de linha para trás ao iniciar.`,
      criterioOk: 'Não enruga a camada de baixo nem engole a ponta do tecido no furo da chapa.',
    },
    {
      id: 'retalho-alinhavo',
      titulo: 'Alinhavo à máquina (Tecla 1 · 4,0 mm · SEM retrocesso) e desmanche rápido',
      comoFazer: 'Passe 8 cm com ponto 4,0 mm sem apertar Reverse; depois puxe primeiro o fio da bobina pelo avesso.',
      criterioOk: 'A linha corre inteira e desmancha em segundos sem puxar nenhum fio da trama.',
    },
    {
      id: 'retalho-borda',
      titulo: 'Acabamento de borda crua (Tecla 6 · 3 Pontinhos 4,0 × 1,0 mm)',
      comoFazer: 'Passe pela borda cortada do retalho para confirmar se o zigue-zague 3 pontinhos mantém a borda plana.',
      criterioOk: 'A borda não forma túnel nem enrola dentro da costura.',
    },
    {
      id: 'retalho-curva-agulha',
      titulo: 'Curva lenta com Botão 11 (Agulha Embaixo) e fita guia',
      comoFazer: 'Treine girar numa curva suave mantendo a distância real da borda (2,0 cm para prova; 1,0 cm após aparo).',
      criterioOk: 'Curva contínua sem quinas nem desvios.',
    },
    {
      id: 'retalho-ferro',
      titulo: 'Teste de ferro pelo avesso + dobra de barra',
      comoFazer: 'Teste temperatura média e vapor leve no avesso do retalho vincando uma dobra dupla.',
      criterioOk: 'Não dá brilho, não marca e assenta a dobra.',
    },
  ];

  let dicaAcabamentoTecidoFino = null;
  if (tecidoFinoDesfiavel) {
    dicaAcabamentoTecidoFino = nivel === 'iniciante'
      ? `Em ${tecidoNome} (trama fluida que desfia rápido), uma alternativa limpa para bordas retas após a prova é o acabamento fechado em 2 passadas (0,5 cm direito -> apara 3 mm -> 1,0 cm avesso), que dispensa zigue-zague na borda crua — basta escolher o acabamento intermediário mantendo sua experiência iniciante e todas as reservas!`
      : `Em ${tecidoNome}, a Costura Francesa (0,5 cm + 1,0 cm) após a prova reversível entrega avesso limpo superior nas retas sem depender de overloque.`;
  }

  return {
    categoria,
    riscoTecido,
    exigeToile: riscoAlto,
    experiencia,
    degraus,
    checklistRetalho,
    dicaAcabamentoTecidoFino,
  };
}
