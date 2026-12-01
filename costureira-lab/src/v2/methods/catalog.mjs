/**
 * Catálogo versionado de métodos, fontes técnicas e envelopes reais de benchmark (Costureira Lab 2.0).
 * Todas as fontes listadas tiveram suas edições, licenças e páginas/código verificados localmente.
 */

export const CATALOGO_FONTES_V2 = Object.freeze([
  {
    sourceId: 'aldrich-6ed-easy-trouser-2015',
    url: 'local://referencias/livros/Metric Pattern Cutting for Women\'s Wear, 6th Edition -- Winifred Aldrich -- 6th edition.pdf',
    accessDate: '2026-12-01',
    license: 'Livro privado adquirido pelo proprietário (uso de estudo/referência local; não redistribuído)',
    licenseVerified: true,
    usageScope: 'referencia_metodologica_privada',
    attribution: 'Winifred Aldrich — Metric Pattern Cutting for Women\'s Wear, 6th Edition (Wiley, 2015)',
    version: '6th Edition (2015)',
    category: 'shorts_calcas_tecido_plano',
    construction: 'The easy fitting trouser block & Ease in the back crotch (pp. 166–170; PDF pp. 170–174)',
    evidenceType: 'livro_tecnico_auditado_visualmente',
    limitations: 'Bloco base de calça soltinha feminina; adaptado para comprimento de shorts mantendo saída de gancho pélvica e inclinação traseira.',
    sourceReviewStatus: 'APROVADA_COM_REFERENCIA',
  },
  {
    sourceId: 'palmer-alto-pants-2ed',
    url: 'local://referencias/livros/Pants for Real People_ Fit and Sew for Any Body - Sewing for real people, 2nd ed.pdf',
    accessDate: '2026-12-01',
    license: 'Livro privado adquirido pelo proprietário (uso de estudo/referência local; não redistribuído)',
    licenseVerified: true,
    usageScope: 'referencia_metodologica_privada',
    attribution: 'Pati Palmer & Marta Alto — Pants for Real People, 2nd Edition (Palmer/Pletsch)',
    version: '2nd Edition',
    category: 'shorts_calcas_pullon',
    construction: 'Cap. 6 Crotch Depth vs Length (pp. 28–35); Cap. 17 Pull-on Pants Cut-on Fold-over & Sew-on Casing (pp. 112–115)',
    evidenceType: 'livro_tecnico_auditado_visualmente',
    limitations: 'Distinção crítica entre altura sentada e curva do gancho; método de tira de cós medida sobre o corpo montado (lap & snip) e cós integrado.',
    sourceReviewStatus: 'APROVADA_COM_REFERENCIA',
  },
  {
    sourceId: 'freesewing-titan-4.10.2',
    url: 'https://freesewing.eu/designs/titan/',
    accessDate: '2026-12-01',
    license: 'MIT',
    licenseVerified: true,
    usageScope: 'dependencia_mit_benchmark_auditavel',
    attribution: 'FreeSewing Contributors — @freesewing/titan v4.10.2',
    version: '4.10.2',
    category: 'shorts_calcas_tecido_plano',
    construction: 'Unisex trouser block paramétrico em mm (front/back fork, cross seam, waist balance)',
    evidenceType: 'codigo_fonte_executado_localmente',
    limitations: 'Bloco unissex voltado para calça sob medida com pence/ajuste; usado como benchmark geométrico independente de saída de gancho e proporções.',
    sourceReviewStatus: 'APROVADA_PARA_BENCHMARK',
  },
  {
    sourceId: 'freesewing-paco-4.10.2',
    url: 'https://freesewing.eu/designs/paco/',
    accessDate: '2026-12-01',
    license: 'MIT',
    licenseVerified: true,
    usageScope: 'dependencia_mit_benchmark_auditavel',
    attribution: 'FreeSewing Contributors — @freesewing/paco v4.10.2',
    version: '4.10.2',
    category: 'shorts_calcas_pullon',
    construction: 'Summer pants com cós elástico baseado em Titan (front/back + waistband)',
    evidenceType: 'codigo_fonte_executado_localmente',
    limitations: 'Calça unissex de verão com bolsos opcionais; usada como benchmark comparativo de silhueta pull-on.',
    sourceReviewStatus: 'APROVADA_PARA_BENCHMARK',
  },
  {
    sourceId: 'freesewing-bella-breanna-4.10.2',
    url: 'https://freesewing.eu/designs/bella/',
    accessDate: '2026-12-01',
    license: 'MIT',
    licenseVerified: true,
    usageScope: 'dependencia_mit_catalogo_futuro_p5',
    attribution: 'FreeSewing Contributors — @freesewing/bella & @freesewing/breanna v4.10.2',
    version: '4.10.2',
    category: 'blusas_vestidos_corpo',
    construction: 'Blocos superiores femininos com pences / sem pences para migração P5',
    evidenceType: 'pacote_verificado_npm',
    limitations: 'Reservado para fase P5 (migração de blusinha e vestido).',
    sourceReviewStatus: 'CATALOGADO_PARA_P5',
  },
  {
    sourceId: 'veblen-2012-fitting-pants',
    url: 'local://referencias/livros/The Complete Photo Guide to Perfect Fitting -- Sarah Veblen.pdf',
    accessDate: '2026-12-01',
    license: 'Livro privado adquirido pelo proprietário',
    licenseVerified: true,
    usageScope: 'referencia_metodologica_privada',
    attribution: 'Sarah Veblen — The Complete Photo Guide to Perfect Fitting (2012)',
    version: '1st Edition (2012)',
    category: 'diagnostico_prova_calcas_shorts',
    construction: 'Fitting Pants (pp. 196–211 / PDF pp. 757–835): lowering/scooping crotch, back waist rise',
    evidenceType: 'livro_tecnico_auditado',
    limitations: 'Diagnóstico diferencial de prova em calças e shorts.',
    sourceReviewStatus: 'APROVADA_COM_REFERENCIA',
  },
  {
    sourceId: 'shaeffer-2008-fabric-guide',
    url: 'local://referencias/livros/Claire Shaeffer\'s fabric sewing guide -- Shaeffer, Claire B.pdf',
    accessDate: '2026-12-01',
    license: 'Livro privado adquirido pelo proprietário',
    licenseVerified: true,
    usageScope: 'referencia_metodologica_privada',
    attribution: 'Claire B. Shaeffer — Claire Shaeffer\'s Fabric Sewing Guide, 2nd Ed. (2008)',
    version: '2nd Edition (2008)',
    category: 'tecidos_planos_leves_viscose',
    construction: 'Rayon/Viscose handling (pp. 58, 141, 402–415, 499–502)',
    evidenceType: 'livro_tecnico_auditado',
    limitations: 'Pré-encolhimento, agulha 70/10, proteção contra enviesamento e desfiamento.',
    sourceReviewStatus: 'APROVADA_COM_REFERENCIA',
  },
]);

/**
 * Envelope quantitativo extraído de blocos reais de tecido plano (Aldrich 6th Ed. pp. 166–169,
 * Palmer & Alto pp. 112–115 e FreeSewing Titan/Paco v4.10.2).
 * Qualquer molde gerado fora deste envelope dispara falha automática em G2/G3 antes de chegar ao papel.
 */
export const SHORTS_WOVEN_BENCHMARK_ENVELOPE = Object.freeze({
  folgaVerticalMinimaSentarMm: 18, // Profundidade total com cós >= alturaGanchoSentada + 18 mm
  folgaPassagemQuadrilMinimaMm: 50, // Abertura do cós sem elástico >= quadril + 50 mm
  razaoSaidaGanchoFrenteSobreQuadril: [0.040, 0.082], // Saída horizontal Frente / quadrilMolde
  razaoSaidaGanchoCostasSobreQuadril: [0.082, 0.145], // Saída horizontal Costas / quadrilMolde
  razaoSaidaCostasSobreFrente: [1.50, 2.60], // Costas sempre bem mais projetada atrás que a Frente
  desnivelCinturaFrenteMm: [-4, 18], // +Y para baixo: centro frente nivelado ou leve queda (0..18 mm); proibido subir -47 mm!
  desnivelCinturaCostasMm: [-45, 0], // Centro costas sobe suavemente 0..45 mm; proibido rampa extrema como -112 mm!
  inclinacaoMediaCinturaCosRetoGrausMax: 9.5, // Evita enviesamento severo e ondas com cós reto
  anguloChegadaCinturaGraus: [80, 100], // Encontro ~90° no centro frente, centro costas e lateral
  toleranciaCasamentoCosturaMm: 0.2,
});
