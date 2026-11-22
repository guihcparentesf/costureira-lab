# Validação do Costureira Lab v0.1

**DEMONSTRAÇÃO — NÃO USAR PARA CORTAR**

Execução verificada no Windows, no PowerShell, com Node.js 24.22.1, pnpm 11.25.0 e Codex CLI 0.169.0-alpha.11.1.

| Checagem | Evidência |
|---|---|
| Instalação congelada | `pnpm.cmd --dir costureira-lab install --frozen-lockfile` resolveu o lock. |
| Motor | `pnpm.cmd --dir costureira-lab test` passou 8 testes. O teste de falhas rejeitou um cruzamento, uma borda pareada com diferença de 3 mm e uma margem adulterada. |
| Geração e comparação | `pnpm.cmd --dir costureira-lab piloto` e `pnpm.cmd --dir costureira-lab comparar A B` geraram e reabriram as versões. Cada abertura de manga foi de 38,0 a 46,0 cm. Gola, decote, fenda, axila e laterais coincidiram. |
| Revisão | O comando `revisar B B2 fenda 2` em pasta temporária produziu 13,5 cm de fenda a partir de 11,5 cm. A gola coincidiu e o PDF anterior foi preservado no teste automatizado. |
| PDF vetorial | `auditar-pdf.py` leu os operadores de desenho em cada PDF. Verificou 21 páginas A4 em cada arquivo, quadrado de 50,000 × 50,000 mm, e 26 pares de folhas com sobreposição de 10 mm, cruzes coincidentes e traçado comum. |
| Leitura visual | Poppler renderizou a página 1 e as páginas 14 e 15 (C4.3/C4.4) de cada molde e as três páginas do kit. Inkscape renderizou o SVG de comparação. Calibração, traços de corte e costura, cruzes, títulos e mapa foram inspecionados. |
| Codex | `pnpm.cmd --dir costureira-lab build` montou o pacote local. O marketplace local foi registrado e `codex plugin add costureira-lab@costureira-lab-local` instalou a v0.1.0. O serviço do Codex reconheceu o plugin habilitado e as seis ferramentas. O MCP da cópia instalada respondeu a `estado_local` e `comparar`. |

Impressão física e prova no tecido estão pendentes. O primeiro passo é medir o corte existente. As medidas pessoais já fornecidas estão em arquivos locais ignorados pelo Git. O ponto de origem da manga, a largura útil e os contornos medidos ainda precisam ser preenchidos.
