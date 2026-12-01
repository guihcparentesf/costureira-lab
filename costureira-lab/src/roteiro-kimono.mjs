import { videoPorTecnica } from './catalogo-videos.mjs';
import { obterPerfilNivel } from './niveis.mjs';

const cm = valor => Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export const SEGUNDOS_POR_PASSO_KIMONO = 4;
export const QUADROS_POR_SEGUNDO_KIMONO = 12;

function enriquecerPasso(cfg, estagio) {
  return {
    id: cfg.id,
    macroId: cfg.id,
    estagio,
    titulo: cfg.titulo,
    midia: 'diagrama',
    diagramaId: cfg.diagramaId ?? cfg.id,
    quadrosSequencia: null,
    pecasFoco: cfg.pecasFoco,
    contexto: cfg.contexto,
    contextoEtapa: cfg.contexto,
    ladoTecido: cfg.ladoTecido,
    ladoVisivel: cfg.ladoTecido,
    margem: cfg.margem,
    passos: cfg.passos,
    acao: cfg.passos.map((p, i) => `${i + 1}. ${p}`).join('\n'),
    confira: cfg.confira,
    seDerErrado: cfg.seDerErrado,
    erroComum: cfg.seDerErrado,
    detalhesTecnicos: {
      maquina: cfg.maquina,
      mao: cfg.mao,
      livro: cfg.livro,
    },
    maquina: cfg.maquina,
    mao: cfg.mao,
    dicaLivro: cfg.livro,
    video: cfg.video ?? null,
    subpassos: [
      { label: '1. Posição inicial', t: 0.0, nota: cfg.passos[0] ?? '' },
      { label: '2. Costura / Montagem', t: 0.5, nota: cfg.passos[1] ?? cfg.passos[0] ?? '' },
      { label: '3. Conferência na mesa', t: 1.0, nota: cfg.confira },
    ],
  };
}

export function roteiroKimono(modelo) {
  const { medidas: m, entradas: e } = modelo;
  const perfil = obterPerfilNivel(e.nivel ?? m.nivel);
  const nivel = perfil.id;
  const iniciante = nivel === 'iniciante';
  const usaFrancesa = perfil.usaFrancesa;

  return [
    {
      id: 'corte',
      titulo: '1. Corte c/ Reservas e Piques',
      parteDestacada: 'corte',
      estagio: 'estagio_1_corte',
      etapas: [
        enriquecerPasso({
          id: 'corte-pecas-kimono',
          diagramaId: 'corte-1',
          pecasFoco: ['costas', 'frente', 'manga', 'faixa'],
          titulo: 'Pré-lavar e cortar 1 Costas (na dobra), 2 Frentes, 2 Mangas e 2 Faixas',
          contexto: `Identifique as peças do kimono (${e.tecido}) cortadas com as reservas de segurança do nível ${perfil.rotulo}.`,
          ladoTecido: 'Direito p/ dentro ao dobrar no fio; ourela alinhada à seta',
          margem: `Laterais/sob-manga ${cm(m.margemLateralCorteCm)} cm (inclui +${cm(m.reservaLateralCm)} cm) · Ombro ${cm(m.margemOmbroCorteCm)} cm · Cava ${cm(m.margemCavaCm)} cm · Barra ${cm(m.margemBarraCorteCm)} cm · Faixa +${cm(m.reservaFaixaCm)} cm`,
          passos: [
            'Pré-lave e passe o tecido antes de riscar para destravar encolhimento de 5–8% antes do corte.',
            `Posicione 01 Costas na DOBRA CENTRAL, 02 Frente (par espelhado), 03 Manga Drop (par espelhado) e 04 Faixa Frontal (2 metades c/ +${cm(m.reservaFaixaCm)} cm extras no total).`,
            'Transfira pelo avesso a linha nominal, o degrau de +1 cm na axila e os piques (1 Frente, 2 Costas, topo da manga, quebra do decote).',
          ],
          confira: 'Você localizou o degrau da axila (cava 1,0 cm vs. lateral com reserva de prova) e os piques de encaixe.',
          seDerErrado: 'Antes de remover o papel, risque a linha nominal completa com giz ou caneta térmica.',
          maquina: 'Sem costura ainda — confirme primeiro o quadrado 5×5 cm na página 1.',
          mao: '',
          livro: 'Winifred Aldrich (4th Ed., p. 136) & Claire Shaeffer (2nd Ed., p. 141): corte no fio respeitando o degrau da axila.',
          video: null,
        }, 'estagio_1_corte'),
      ],
    },
    {
      id: 'corpo',
      titulo: '2. Ombros & Manga Plana (Prova 4,0 mm)',
      parteDestacada: 'corpo',
      estagio: 'estagio_2_prova_reversivel',
      etapas: [
        enriquecerPasso({
          id: 'ombros-kimono',
          diagramaId: 'corpo-1',
          pecasFoco: ['costas', 'frente'],
          titulo: 'Unir os ombros caídos em ponto longo de prova (4,0 mm sem retrocesso)',
          contexto: 'Fechamos primeiro apenas os ombros para encaixar a manga plana com a cava aberta sobre a mesa.',
          ladoTecido: 'Direito da Frente contra Direito das Costas',
          margem: `${cm(m.margemOmbroCorteCm)} cm na prova (linha nominal +${cm(m.reservaOmbroCm)} cm reserva)`,
          passos: [
            'Alinhe decote (HPS) e ponta externa do ombro Direito com Direito.',
            `Guie a borda cortada pela marca de ${cm(m.margemOmbroCorteCm)} cm da chapa (ou siga o risco nominal a giz) em ponto 4,0 mm SEM retrocesso.`,
            'Abra a peça em "T" na mesa e passe com o ferro para assentar os ombros.',
          ],
          confira: 'O contorno do decote das Costas encontra a Frente em curva suave sem degrau.',
          seDerErrado: 'Puxe a linha da bobina para soltar um trecho de 4,0 mm e realinhe nos piques.',
          maquina: 'HD6805C Menu 1 · Tecla 1 · Sapatilha T · 4,0 mm · SEM retrocesso.',
          mao: '',
          livro: 'Helen Joseph-Armstrong (Cap. 15, p. 377): ombros unidos antes de aplicar a cabeça da manga drop.',
          video: null,
        }, 'estagio_2_prova_reversivel'),
        enriquecerPasso({
          id: 'manga-e-lateral-prova',
          diagramaId: 'manga-1',
          pecasFoco: ['costas', 'frente', 'manga'],
          titulo: 'Acoplar manga plana na cava aberta e fechar punho → axila → barra',
          contexto: 'A cabeça plana da manga casa 1:1 com a cava aberta (embebimento 0 mm) antes de fechar a lateral numa só passada.',
          ladoTecido: 'Direito com Direito aberto na mesa, depois dobrado sobre o ombro',
          margem: `Cava ${cm(m.margemCavaCm)} cm · Lateral e sob-manga ${cm(m.margemLateralCorteCm)} cm na prova`,
          passos: [
            `Com o corpo aberto, case o pique central da manga na costura do ombro e os extremos na axila (1 pique Frente / 2 Costas). Costure a ${cm(m.margemCavaCm)} cm em ponto 4,0 mm.`,
            'Dobre Direito com Direito pela linha do ombro alinhando a sob-manga à lateral do corpo.',
            `Alinhave à mão (5 mm) a cruz da axila e costure em linha contínua do punho até a barra em ponto 4,0 mm (linha nominal a ${cm(m.margemLateralCorteCm)} cm da borda).`,
          ],
          confira: 'A cruz das costuras na axila coincide sem degrau antes da prova física.',
          seDerErrado: 'Solte apenas o alinhavo/ponto longo na região da cruz da axila e refaça antes do ponto definitivo.',
          maquina: 'HD6805C Tecla 1 · 4,0 mm · SEM retrocesso.',
          mao: 'Alinhavo à mão (5 mm) nos 6 cm centrados na cruz da axila.',
          livro: 'Reader\'s Digest (p. 219) & Claire Shaeffer (p. 141): alinhar a axila garante conforto sem repuxar.',
          video: null,
        }, 'estagio_2_prova_reversivel'),
      ],
    },
    {
      id: 'prova',
      titulo: '3. Prova no Corpo (G6 → G7) & Pós-Aparo',
      parteDestacada: 'manga',
      estagio: 'estagio_2_prova_reversivel',
      etapas: [
        enriquecerPasso({
          id: 'prova-corpo-kimono',
          diagramaId: 'reta-zigue',
          pecasFoco: ['costas', 'frente', 'manga', 'faixa'],
          titulo: 'Vestir e aprovar o caimento no corpo (G7) ANTES de aparar reservas',
          contexto: 'Faixa e barras são alinhavadas provisoriamente para você validar ombros, mangas e comprimento no espelho.',
          ladoTecido: 'Peça vestida pelo Direito sobre blusa leve',
          margem: 'Todas as reservas ainda intactas pelo avesso',
          passos: [
            'Alinhave à mão as dobras da barra/punho e prenda a Faixa Frontal dobrada ao redor do decote/frentes (8–10 mm).',
            'Vista, erga e cruze os braços à frente e sente numa cadeira.',
            'Só após aprovar (G7), apare as reservas na linha pontilhada e finalize as costuras internas.',
          ],
          confira: 'Ombro estável, axila confortável e barra no comprimento certo.',
          seDerErrado: 'Aproveite as reservas (+1,0 cm lateral/manga, +0,5 cm ombro, +1,5 cm barra) soltando apenas o ponto longo 4,0 mm.',
          maquina: usaFrancesa
            ? 'Após G7: Costura Francesa (0,5 cm direito -> aparar 3 mm -> 1,0 cm avesso).'
            : 'Após G7: costura definitiva (2,4 mm), aparo na linha pontilhada e Tecla 6 (4,0 × 1,0 mm).',
          mao: 'Alinhavo à mão (8–10 mm) na barra e faixa antes da prova.',
          livro: 'Norma Geral v1.0 §15 & Anexo A.8: toda operação irreversível aguarda a aprovação da prova G7.',
          video: videoPorTecnica(iniciante ? 'ziguezague_borda' : 'costura_francesa_1', nivel),
        }, 'estagio_2_prova_reversivel'),
      ],
    },
    {
      id: 'faixa',
      titulo: '4. Barra Dupla e Faixa Frontal Sanduíche',
      parteDestacada: 'faixa',
      estagio: 'estagio_3_acabamento_definitivo',
      etapas: [
        enriquecerPasso({
          id: 'barras-e-faixa-final',
          diagramaId: 'barra-dupla',
          pecasFoco: ['frente', 'faixa'],
          titulo: 'Fazer barras duplas e embutir a Faixa Frontal Contínua medida na peça',
          contexto: 'Seguindo Reader\'s Digest (pp. 172–173), medimos a faixa contra o kimono com barra já pronta antes de aparar a sobra das pontas.',
          ladoTecido: 'Faixa Direito c/ Direito pela borda frontal, depois dobrada ao avesso',
          margem: `1,0 cm na faixa (+${cm(m.reservaFaixaCm)} cm extras medidos na barra real) · Barra/punho dupla dobra`,
          passos: [
            'Dobre e pesponte definitivamente as barras da manga e inferior na altura aprovada na prova.',
            'Una as 2 metades da Faixa pelo Centro Costas (CB), vinque ao meio e dobre 1,0 cm da margem interna.',
            'Pregue a face externa da faixa a 1,0 cm casando os piques CB e Ombro; meça na barra real do kimono, feche as pontas inferiores a 1,0 cm, só então apare a sobra e pesponte fechando por dentro.',
          ],
          confira: 'As duas pontas inferiores coincidem perfeitamente na barra e o decote não ondula.',
          seDerErrado: 'Como a sobra só é aparada após medir na barra pronta, solte os últimos 15 cm e reacomode sem esticar.',
          maquina: 'HD6805C Menu 1 · Tecla 1 · 2,4–2,8 mm (pesponto na vala ou a 2 mm da borda da faixa).',
          mao: 'Alinhavo à mão travando o verso da faixa cobrindo a costura antes de pespontar.',
          livro: 'Reader\'s Digest Complete Guide to Sewing (pp. 172–173 / PDF pp. 176–177): Front Band sanduíche.',
          video: videoPorTecnica('barra_dupla', nivel),
        }, 'estagio_3_acabamento_definitivo'),
      ],
    },
  ];
}
