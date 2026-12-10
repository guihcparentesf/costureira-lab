import assert from 'node:assert/strict';
import test from 'node:test';
import { listarVideosDoNivel, videoPorTecnica } from '../src/catalogo-videos.mjs';
import { VIDEOS_ATELIE } from '../src/videos-atelie-verificados.mjs';

test('Vídeos da escola mantêm o início confirmado e a procedência', () => {
  const tempos = {
    preparo_ponto: '0:00',
    reta: '0:33',
    francesa_inicio: '2:18',
    francesa_aparar: '3:30',
    francesa_vincar: '4:18',
    francesa_fechar: '5:10',
    barra_vincar: '1:36',
    barra_costurar: '4:17',
  };

  for (const [id, tempo] of Object.entries(tempos)) {
    const video = VIDEOS_ATELIE[id];
    const url = new URL(video.url);
    assert.equal(video.tempo, tempo);
    assert.equal(url.origin, 'https://www.youtube.com');
    assert.equal(url.pathname, '/watch');
    assert.equal(url.searchParams.get('v'), video.videoId);
    assert.equal(url.searchParams.get('t'), `${video.inicioSegundos}s`);
    assert.equal(video.statusVerificacao, 'capitulo_do_autor_conferido');
    assert.equal(video.evidencia.tipo, 'capitulo_publicado_na_descricao');
    assert.ok(video.evidencia.marcador && video.evidencia.consultadoEm);
    assert.ok(video.canal && video.idioma && video.escopo && video.observar);
  }
});

test('Catálogo legado conserva a classificação e usa as medidas da própria união', () => {
  const primeiro = videoPorTecnica('costura_francesa_1', 'intermediario');
  const segundo = videoPorTecnica('costura_francesa_2', 'intermediario');
  assert.equal(primeiro.statusVerificacao, 'minutagem_registrada');
  assert.equal(primeiro.tempo, '2:18');
  assert.equal(segundo.tempo, '5:10');
  assert.match(primeiro.escopo, /margens da sua união/);
  assert.doesNotMatch(primeiro.observar, /\d\s*(mm|cm)/);
  const catalogados = listarVideosDoNivel('iniciante');
  assert.equal(catalogados.find(video => video.id === 'elastico_canal').tempo, '20:43');
  assert.equal(catalogados.find(video => video.id === 'cos_dobrado').statusVerificacao, 'referencia_catalogada_nao_inspecionada_integralmente');
});
