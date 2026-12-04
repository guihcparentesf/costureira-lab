const cm = mm => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' cm';

export function guiaDeLinhasDoMolde(lateral, { aparoFrancesa = false } = {}) {
  const distanciaDaBordaMm = lateral?.distanciaTotalCorteMm ?? 0;
  const margemAposProvaMm = lateral?.margemTecnicaMm ?? distanciaDaBordaMm;
  const temSobra = distanciaDaBordaMm > margemAposProvaMm;
  const distanciaDaBorda = distanciaDaBordaMm > 0 ? cm(distanciaDaBordaMm) : null;
  const margemAposProva = temSobra ? cm(margemAposProvaMm) : null;
  const sobra = temSobra ? cm(distanciaDaBordaMm - margemAposProvaMm) : null;

  const instrucoes = [
    {
      linha: 'corte',
      titulo: 'Corte pela linha lisa de fora.',
      texto: 'É por onde passa a tesoura no papel e no tecido.',
    },
    {
      linha: 'costura',
      titulo: 'Os tracinhos mostram a linha da costura pronta.',
      texto: distanciaDaBorda
        ? `Na lateral, ela fica a ${distanciaDaBorda} da borda cortada. Se for prender para provar, siga essa linha.`
        : 'Se for prender para provar, siga essa linha. Use as medidas da etapa que você está fazendo.',
    },
  ];

  if (temSobra || !distanciaDaBorda) {
    instrucoes.push({
      linha: 'margemTecnica',
      titulo: aparoFrancesa ? 'Os pontinhos marcam a margem técnica.' : 'Se houver pontinhos, apare só depois de provar.',
      texto: aparoFrancesa
        ? 'Na francesa, confira a união. Depois, apare a 3 mm da primeira passada.'
        : temSobra
        ? `Na lateral, a sobra é de ${sobra}. Depois da prova, deixe ${margemAposProva} da costura até a nova borda.`
        : 'Os pontinhos indicam até onde tirar a sobra depois de vestir e conferir o caimento.',
    });
  }

  return { distanciaDaBorda, margemAposProva, distanciaDaBordaMm, margemAposProvaMm, instrucoes };
}
