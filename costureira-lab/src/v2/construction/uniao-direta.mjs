const cm = mm => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export const CONFERENCIA_FRANCESA = 'Antes de aparar, confirme o caimento da região. Se houver dúvida, prenda na linha final com alfinetes de segurança e confira esse trecho. Se precisar da sobra para ajustar, faça a prova localizada antes de fechar a francesa.';

export function uniaoDireta(politica, francesa) {
  const margem = politica.distanciaTotalCorteMm;
  if (!francesa) return `Junte direito com direito e costure a ${cm(margem)} cm da borda crua. Preserve a sobra até conferir no corpo.`;
  return `Junte avesso com avesso e costure a ${cm(margem - 10)} cm da borda crua. Apare deixando 3 mm junto aos pontos. Vire direito com direito, vinque e costure a 1 cm da dobra.`;
}
