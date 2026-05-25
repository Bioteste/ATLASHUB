# Central Financeira / DRE avançada

Este pacote avançou a Central Financeira para trabalhar como painel de conferência antes da geração oficial da DRE.

## Principais recursos adicionados

- Aba **Relatório completo** com resumo executivo, checklist, alertas, resultado diário, pendências por unidade e possíveis duplicidades.
- Aba **Conciliação** comparando DRE, Caixa Geral e Bancos.
- Aba **Lançamentos** com listagem detalhada dos movimentos que entram na DRE.
- Impressão de relatório completo da DRE em folha A4.
- Exportação CSV dos lançamentos detalhados da DRE.
- Backend ampliado para retornar:
  - detalhamento por categoria e grupo DRE;
  - resultado por unidade;
  - origem dos lançamentos;
  - formas de pagamento;
  - bancos vinculados;
  - lançamentos sem categoria;
  - lançamentos fora da DRE;
  - possíveis duplicidades;
  - conciliação do Caixa Geral e bancos.

## Atenção operacional

Antes de gerar a DRE oficial do mês, confira:

1. Se existem caixas gerais abertos.
2. Se há lançamentos sem categoria.
3. Se há possíveis duplicidades.
4. Se há diferença entre Caixa Geral, Bancos e Resultado DRE.
5. Se o período escolhido é realmente a competência desejada.

A geração oficial continua sendo feita pela rota `financeCenter.dre.generate`, que recria os `dre_entries` a partir dos lançamentos válidos do Caixa Geral.
