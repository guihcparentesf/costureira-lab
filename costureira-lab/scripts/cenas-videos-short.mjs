export const paleta = {
  papel: '#fffcf5', bancada: '#edf2e9', texto: '#213d34', linha: '#3e6254',
  direito: '#a0c9b7', avesso: '#eed8bd', destaque: '#a14632', marca: '#245d50',
};

export const cenasShort = {
  corte: ['Meça o quadrado de 5 × 5 cm.', 'Confira os dois eixos antes de imprimir as outras folhas.'],
  tecido: ['Com o tecido aberto, vire o papel para cortar a frente espelhada.', 'Meça da ourela às duas pontas da seta. As distâncias devem ser iguais.'],
  piques: ['Transfira as marcas pelo avesso.', 'Um pique na lateral. Dois na entreperna.'],
  montagem: ['Encoste os avessos para a primeira passada da francesa.', 'Case uma frente com umas costas para cada perna.'],
  entrepernas: ['Costure da ponta da virilha até a barra.', 'Use a distância da borda crua indicada na etapa.'],
  laterais: ['Costure da cintura até a barra.', 'A lateral fica do lado do pique simples.'],
  'francesa-aparar': ['Confira a folga antes de aparar a primeira passada.', 'Deixe 3 mm entre o corte e os pontos.'],
  'francesa-virar': ['Vire até que os direitos se toquem.', 'Role a primeira costura para a quina e vinque a dobra.'],
  'francesa-fechar': ['Costure a 1 cm da dobra vincada.', 'A borda aparada fica guardada entre as duas camadas.'],
  'gancho-encaixar': ['A perna pelo direito entra na perna pelo avesso.', 'Alinhe frente com frente e costas com costas.'],
  'gancho-alfinetar': ['Prenda o encontro das duas entrepernas primeiro.', 'Complete com alfinetes do centro para as pontas.'],
  'costurar-gancho': ['Comece na frente, passe pelo centro e suba pelas costas.', 'A agulha pega só as duas bordas do U.'],
  prova: ['Vista, dê alguns passos e sente antes do acabamento.', 'Observe se o quadril passa e onde a peça prende ao sentar.'],
  acabamento: ['Conduza o zigue-zague acompanhando a borda crua.', 'O ponto abraça a margem sem puxar a curva.'],
  cos: ['Contorne a abertura com a tira estendida, sem esticá-la.', 'As duas marcas da emenda se encontram no meio das costas.'],
  'cos-anel': ['Sobreponha os direitos e alinhe os dois riscos.', 'Costure de uma borda longa até a outra, sobre os riscos.'],
  'cos-dobra': ['Junte as bordas compridas com os avessos para dentro.', 'O direito fica visível dos dois lados da tira dobrada.'],
  'cos-encaixar': ['Vista o shorts com o anel, por fora, com a dobra para baixo.', 'As duas bordas da tira coincidem com a borda do shorts.'],
  'cos-alfinetar': ['Case a emenda nas costas, depois os outros três encontros.', 'Distribua os alfinetes entre os quatro pontos.'],
  'cos-vao': ['Marque o vão com um risco de cada lado do centro das costas.', 'Mantenha os 8 cm entre os riscos livres.'],
  'cos-pregar': ['Saia de um risco, dê a volta pela frente e pare no outro.', 'A costura pega três camadas e deixa o vão livre.'],
  'cos-virar': ['Levante a tira, afastando a dobra das pernas.', 'A união fica na base do cós.'],
  'elastico-passar': ['Guie uma ponta pelo túnel com um alfinete fechado.', 'Deixe a outra ponta presa do lado de fora.'],
  'elastico-provar': ['Prenda as pontas provisoriamente e vista o shorts.', 'O elástico passa pelo quadril e fica confortável na cintura.'],
  'elastico-fechar': ['Costure um retângulo e um X nas pontas sobrepostas.', 'Prenda só o elástico, fora do túnel.'],
  'cos-fechar-vao': ['Afaste o elástico da linha da agulha.', 'Complete a costura do tecido entre os pontos existentes.'],
  barras: ['Dobre 1 cm para o avesso. Depois dobre mais 1 cm.', 'A beirada de corte fica escondida dentro da barra.'],
  'barra-costurar': ['Costure junto à dobra interna, começando na entreperna.', 'Afaste a outra parte da perna da agulha.'],
};

const { direito, avesso, linha, destaque, marca, papel, texto } = paleta;
const frente = 'M46 35L208 27L214 101Q230 131 292 155L263 218L27 206Z';
const costas = 'M47 25L229 14L233 94Q253 124 316 154L279 225L29 212Z';
const short = 'M72 63Q256 85 444 63L474 229L303 247L257 163L211 247L43 229Z';
const tira = 'M80 74H437V145H80Z';
const trajGancho = [[119,55],[133,91],[152,126],[179,153],[214,171],[257,179],[301,171],[337,153],[365,126],[385,91],[395,55]];
const trajCintura = [[191,52],[139,56],[102,69],[81,86],[81,107],[103,126],[152,140],[204,146],[257,151],[310,146],[362,140],[411,126],[433,107],[433,86],[412,69],[375,56],[323,52]];
const origens = [[257,52],[257,151],[82,90],[433,90]];

function progresso(t, inicio = .15, fim = .78) {
  const x = Math.max(0, Math.min(1, (t - inicio) / (fim - inicio)));
  return x * x * (3 - 2 * x);
}

export function desenharShort(art, ctx, Path, t) {
  const mover = progresso(t);
  const rotulo = (x, y, s, cor = texto) => {
    ctx.fillStyle = cor;
    ctx.font = '600 16px Segoe UI';
    ctx.fillText(s, x, y);
  };
  const forma = (d, cor, x = 0, y = 0, sx = 1, sy = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.fillStyle = cor; ctx.strokeStyle = linha; ctx.lineWidth = 2;
    const p = new Path(d);
    ctx.fill(p); ctx.stroke(p);
    ctx.restore();
  };
  const fio = (pontos, cor = linha, tracejado = false, largura = 2) => {
    ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = largura; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (tracejado) ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(...pontos[0]);
    for (const xy of pontos.slice(1)) ctx.lineTo(...xy);
    ctx.stroke(); ctx.restore();
  };
  const alvo = (x, y, cor = destaque) => {
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill();
  };
  const pin = (x, y, angulo = -.7) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angulo);
    fio([[0,0],[25,0]], texto, false, 2);
    alvo(1,0); ctx.restore();
  };
  const agulha = (x, y) => {
    forma('M-12 -23H12V-10H-12Z', papel, x, y);
    fio([[x,y-29],[x,y]], texto, false, 2.5);
    alvo(x,y);
  };
  const seta = (x, y, x2, y2) => {
    const a = Math.atan2(y2 - y, x2 - x);
    fio([[x,y],[x2,y2],[x2-10*Math.cos(a-.5),y2-10*Math.sin(a-.5)]], marca, false, 2);
    fio([[x2,y2],[x2-10*Math.cos(a+.5),y2-10*Math.sin(a+.5)]], marca);
  };
  const trilha = (pontos, frac, ponta = true, estilo = destaque) => {
    const i = Math.floor(frac * (pontos.length - 1));
    const [x,y] = pontos[i];
    const [xx,yy] = pontos[i+1] ?? [x,y];
    const u = frac * (pontos.length - 1) - i;
    const fim = [x+u*(xx-x),y+u*(yy-y)];
    fio(pontos, linha, true, 1.5);
    fio([...pontos.slice(0,i+1),fim], estilo, false, 3);
    if (ponta) agulha(...fim);
    return fim;
  };
  const tesoura = (x, y) => {
    fio([[x-13,y-14],[x+23,y+5],[x-13,y+14]], texto, false, 2.4);
    for (const yy of [y-14,y+14]) {
      ctx.strokeStyle = destaque; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x-15,yy,6,0,Math.PI*2); ctx.stroke();
    }
  };
  const ferro = (x, y) => {
    forma('M-38 0Q-24-20 25-19L43 0Z', papel, x, y);
    fio([[x-10,y-20],[x-3,y-34],[x+22,y-34],[x+26,y-18]], texto, false, 3);
  };
  const metro = (x, y, a = 0, comprimento = 188) => {
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ctx.fillStyle = '#f0cf8c';ctx.fillRect(0,0,comprimento,23);
    for (let i=0;i<=comprimento;i+=8) fio([[i,0],[i,i%40===0?13:7]], texto, false, 1);
    ctx.restore();
  };
  const roupaCima = () => {
    forma(short,direito);
    forma('M72 63Q256 85 444 63L451 93Q256 119 65 93Z',avesso);
  };
  const cinturaPorCima = () => {
    forma('M74 92H440V125C440 169 358 191 257 191S74 169 74 125Z',direito);
    forma('M74 92C74 49 153 28 257 28S440 49 440 92 361 157 257 157 74 135 74 92Z',avesso);
    forma('M105 91C105 62 170 47 257 47S409 62 409 91 344 133 257 133 105 120 105 91Z',papel);
  };

  switch (art) {
    case 'corte': {
      forma('M112 26H327V252H112Z',papel); forma('M159 56H279V176H159Z',papel);
      if (t < .52) metro(159,57,0,120); else metro(280,56,Math.PI/2,120);
      rotulo(165,199,t < .52 ? 'Horizontal · 5 cm' : 'Vertical · 5 cm');
      rotulo(156,225,'A4 · tamanho real');
      break;
    }
    case 'tecido': {
      forma('M20 12H492V263H20Z', direito); fio([[22,249],[490,249]],marca,true);
      forma(frente,papel,40,6,.62,.88);
      const virar = progresso(t, .16, .57);
      const escala = .62 * (1 - 2 * virar);
      forma(frente,virar < .50 ? papel : avesso,374 - 159 * escala,6,escala || .005,.88);
      if (t > .61) {
        const borda = trilha([[444,37],[343,30],[340,95],[325,114],[292,142],[310,198],[456,187],[444,37]],progresso(t,.61,.88),false);
        if (t < .88) tesoura(...borda);
      }
      if(t < .16) {
        seta(105,85,105,248); seta(160,85,160,248);
        rotulo(85,78,'Distâncias iguais');
      }
      rotulo(32,242,'Ourela');
      rotulo(70,222,'Primeira frente'); rotulo(313,222,'Frente espelhada');
      break;
    }
    case 'piques':
      forma(frente,avesso,105,9);
      fio([[152,71],[145,143],[136,199],[365,211]],destaque,true);
      [[143,128],[369,181],[365,191]].slice(0,Math.floor(progresso(t,.18,.73)*3)+1).forEach(([x,y])=>fio([[x-5,y],[x+7,y-2]],destaque,false,3));
      rotulo(174,149,'Avesso à vista'); rotulo(151,245,'Risque na sobra da borda');
      break;
    case 'montagem':
      forma(costas,direito,77,16);
      forma(frente,direito,77+80*(1-mover),29);
      rotulo(139,116,'Direito à vista'); rotulo(128,265,'Avesso com avesso por dentro');
      if (t>.58) {pin(121,102);pin(344,180);pin(118,220);}
      break;
    case 'entrepernas':
    case 'laterais': {
      forma(costas,direito,87,19); forma(frente,direito,87,28);
      const interna = art==='entrepernas';
      trilha(interna?[[365,179],[357,196],[349,222],[345,241]]:[[134,66],[128,112],[123,160],[118,201],[117,233]],mover);
      rotulo(173,136,'Direito à vista');
      rotulo(156,264,interna?'Virilha → barra':'Cintura → barra');
      break;
    }
    case 'francesa-aparar': {
      forma('M82 51H430V229H82Z',direito);
      fio([[304,53],[304,228]],marca,true,3);
      if(t < .36) {
        fio([[232,53],[232,228]],destaque,true,2);
        rotulo(94,40,'Confira a linha final');
      } else {
        const corte = progresso(t,.36,.9);
        ctx.fillStyle = '#edf2e9'; ctx.fillRect(340,52,92,176*corte);
        fio([[338,52],[338,52+176*corte]],destaque,false,2);
        tesoura(338,53+173*corte);
      }
      rotulo(117,146,'Direito à vista'); rotulo(282,251,'Deixe 3 mm');
      break;
    }
    case 'francesa-virar': {
      forma('M88 92H426V227H88Z',avesso);
      forma('M88 92H426V215H88Z',mover<.50?direito:avesso,0,175*(1-mover)-84,1,.6+.3*mover);
      fio([[427,87],[427,228]],marca);
      rotulo(114,202,'Avesso à vista após virar');
      if(t>.45) ferro(114+224*progresso(t,.46,.86),147);
      break;
    }
    case 'francesa-fechar':
      forma('M94 48H423V233H94Z',avesso);
      fio([[423,48],[423,233]],marca,false,3);
      trilha([[355,49],[355,105],[355,162],[355,230]],mover);
      rotulo(126,125,'Avesso à vista');
      seta(360,247,420,247); rotulo(367,268,'1 cm');
      break;
    case 'gancho-encaixar': {
      forma('M242 68L430 47L479 224L298 241Z',avesso);
      forma('M245 70L271 97L317 219L298 239Z',linha);
      forma('M27 147L199 112L229 183L53 230Z',direito,125*mover,-42*mover);
      fio([[298,170],[448,142],[465,190],[316,224],[298,170]],marca,true);
      rotulo(25,255,'Perna pelo direito'); rotulo(292,36,'Perna pelo avesso');
      break;
    }
    case 'gancho-alfinetar':
    case 'costurar-gancho': {
      forma('M99 39L149 25Q169 141 255 145Q347 141 366 25L417 39Q394 230 257 239Q122 229 99 39Z',avesso);
      rotulo(74,21,'Frente'); rotulo(375,21,'Costas');
      fio([[257,149],[257,222]],marca,true,2);
      if(art==='gancho-alfinetar') {
        const todos=[[246,183],[144,101],[363,105],[114,54],[395,55]];
        todos.slice(0,Math.floor(mover*5)).forEach(([x,y])=>pin(x,y));
      } else trilha(trajGancho,mover);
      rotulo(149,263,'Encontro das entrepernas');
      break;
    }
    case 'prova': {
      forma('M56 31Q88 4 117 31L128 89L163 127L149 139L113 106L108 132H70L57 88L33 128L20 111Z',avesso,51,16);
      forma('M69 130H112L125 185L98 188L90 155L85 188L62 184Z',direito,51,16);
      fio([[123,202],[121,255],[142,255]],linha,false,8); fio([[159,202],[165,255],[188,255]],linha,false,8);
      const sentar=progresso(t,.36,.82);
      fio([[370,182],[470,182],[470,256],[448,256]],linha,false,5);
      forma('M313 67L347 55L369 113L355 155L315 155Z',avesso,34*sentar,24*sentar);
      ctx.save(); ctx.translate(343+32*sentar,151+21*sentar); ctx.rotate(-1.18*sentar);
      forma('M-27-7H19L28 59H-25Z',direito); ctx.restore();
      fio([[354+64*sentar,203-25*sentar],[357+65*sentar,249],[380+65*sentar,249]],linha,false,8);
      rotulo(110,273,'Em pé'); rotulo(380,273,'Sentada');
      break;
    }
    case 'acabamento': {
      forma('M100 52H413Q392 137 414 228H100Z',avesso);
      const pts=Array.from({length:31},(_,i)=>[392+(i%2)*18,54+i*5.7]);
      trilha(pts,mover);
      rotulo(141,132,'Avesso à vista');rotulo(228,260,'Borda crua do gancho');
      break;
    }
    case 'cos':
      cinturaPorCima();
      trilha([...trajCintura,[258,45],[191,52]],mover,false,'#b27a38');
      rotulo(184,23,'Centro das costas'); rotulo(170,225,'Direito do shorts');
      break;
    case 'cos-anel':
      forma('M30 122H331V204H30Z',direito);
      forma('M206 81H485V169H206Z',avesso,-53*mover,0);
      trilha([[251,82],[251,115],[251,146],[251,171]],mover);
      rotulo(271,110,'Avesso à vista');rotulo(53,181,'Direito da tira');
      rotulo(185,232,'Costure sobre os riscos');
      break;
    case 'cos-dobra':
      forma(tira,avesso);
      forma('M80 145H437V214H80Z',mover>.42?direito:avesso,0,-mover*69);
      fio([[81,144],[436,144]],marca,true);
      rotulo(98,103,mover>.48?'Direito à vista':'Avesso à vista');
      seta(457,213,457,154);
      rotulo(143,248,'Avessos encostados na dobra');
      break;
    case 'cos-encaixar':
      forma(short,direito);
      forma('M70 63Q256 84 446 63L452 102Q256 134 64 102Z',direito,0,-48*(1-mover));
      if(t>.47) {fio([[72,64],[254,82],[444,64]],destaque,false,3);rotulo(313,52,'3 bordas juntas');}
      rotulo(126,123,'Direito do shorts');
      rotulo(116,105-48*(1-mover),'Direito da tira');
      rotulo(152,270,'Dobra voltada para as pernas');
      break;
    case 'cos-alfinetar':
      cinturaPorCima();
      fio([...trajCintura,[257,52],trajCintura[0]],marca);
      origens.slice(0,Math.ceil(mover*4)).forEach(([x,y])=>pin(x,y,.70));
      rotulo(192,23,'Centro das costas');rotulo(189,218,'Centro da frente');
      rotulo(16,119,'Lateral');rotulo(449,119,'Lateral');
      break;
    case 'cos-vao':
      roupaCima();
      fio([[160,75],[354,75]],marca,true);
      if(t>.2) fio([[181,61],[181,91]],destaque,false,3);
      if(t>.47) fio([[332,61],[332,91]],destaque,false,3);
      if(t>.56) {fio([[181,108],[332,108]],destaque);rotulo(218,133,'Vão · 8 cm');}
      rotulo(181,41,'Costas · centro no meio');
      break;
    case 'cos-pregar':
      cinturaPorCima();
      trilha(trajCintura,mover);
      fio([[191,41],[191,62]],destaque);fio([[323,41],[323,62]],destaque);
      rotulo(206,24,'Vão nas costas');
      rotulo(180,222,'Passe pela frente');
      break;
    case 'cos-virar':
      forma(short,direito);
      forma('M72 63Q256 85 444 63L451 105Q256 134 65 105Z',direito,0,134*mover,1,1-2*mover===0?.01:1-2*mover);
      seta(462,149,462,55);rotulo(150,175,'Direito do shorts');
      if(t>.54) rotulo(188,55,'Cós para cima');
      break;
    case 'elastico-passar': {
      forma('M47 89H468V174H47Z',avesso);
      fio([[49,111],[465,111]],marca,true);fio([[49,152],[465,152]],marca,true);
      const x=88+332*mover;
      fio([[70,132],[x,132]],destaque,false,11);pin(70,133,-1.12);
      forma('M0-7H24Q35-7 35 1Q35 8 24 8H0Z',papel,x,131);
      fio([[x+2,131],[x+25,131]],texto);
      rotulo(77,69,'Ponta presa');rotulo(286,202,'Avesso do canal');
      break;
    }
    case 'elastico-provar': {
      roupaCima();
      ctx.strokeStyle=destaque;ctx.lineWidth=9;ctx.beginPath();
      ctx.ellipse(257,81,173+22*Math.sin(mover*Math.PI),30,0,0,Math.PI*2);ctx.stroke();
      pin(251,54,0);rotulo(130,39,'Pontas presas para provar');
      rotulo(117,270,'Confira a passagem pelo quadril');
      break;
    }
    case 'elastico-fechar':
      forma('M55 83H321V179H55Z',avesso);forma('M193 83H458V179H193Z',direito);
      trilha([[210,100],[304,100],[304,162],[210,162],[210,100],[304,162]],progresso(t,.12,.65));
      if(t>.65) trilha([[304,100],[210,162]],progresso(t,.65,.87));
      rotulo(182,69,'Pontas sobrepostas');rotulo(127,216,'Retângulo + X · só elástico');
      break;
    case 'cos-fechar-vao':
      forma('M45 52H468V216H45Z',avesso);
      fio([[58,106],[454,106]],destaque,false,8);
      fio([[54,173],[181,173]],marca);fio([[331,173],[458,173]],marca);
      trilha([[181,173],[230,173],[280,173],[331,173]],mover);
      rotulo(159,94,'Elástico afastado');rotulo(132,248,'Continue a costura do tecido');
      break;
    case 'barras': {
      forma('M74 45H439V213H74Z',avesso);
      const salto = mover < .5 ? 49*progresso(t,.15,.48) : 49+45*progresso(t,.48,.82);
      forma('M74 212H439V244H74Z',direito,0,-salto);
      fio([[75,213-salto],[438,213-salto]],marca,true);
      rotulo(93,91,'Avesso da perna');
      rotulo(160,265,mover<.5?'Primeira dobra · 1 cm':'Segunda dobra · 1 cm');
      if(t>.60) ferro(141+207*progresso(t,.59,.90),186);
      break;
    }
    case 'barra-costurar':
      forma('M69 42H445V230H69Z',avesso);forma('M69 162H445V230H69Z',direito);
      trilha([[75,175],[187,175],[302,175],[440,175]],mover);
      rotulo(118,105,'Avesso da perna');rotulo(159,222,'Dobra interna à vista');
      break;
  }
}
