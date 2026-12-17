# Regras de Engenharia, Balanceamento e Qualidade — Sweet Cannon: Candy Defense

Este documento define as regras obrigatórias que governam alterações no projeto, garantindo estabilidade de gameplay, economia justa, UI legível e preparação contínua para o port Android (Kotlin).

---

## Regra 1 — Separação Estrita de Camadas (Android-Ready)
1. **Modelos (`src/game/types.ts`)**: Apenas interfaces, tipos e contratos puros; zero lógica executável e zero dependência de DOM.
2. **Dados & Tema (`balance.ts`, `catalog.ts`, `theme.ts`, `story.ts`)**: Única fonte de verdade para constantes, custos, metas, recompensas e paletas. **Proibido espalhar números mágicos** em componentes React (`src/components/*`) ou na engine (`src/game/engine.ts`).
3. **Regras Puras & Progressão (`rules.ts`, `progression.ts`)**: Funções determinísticas, sem efeitos colaterais ou `window`/`document`, sempre cobertas por testes unitários em `node:test`.
4. **Simulação (`engine.ts`)**: Fixed-timestep `60Hz`, pools pré-alocados (Zero-GC nos hot paths) e telemetria fiel de partida (ex.: `heroHitsTakenInRun`).
5. **Renderização (`src/game/renderers/*`)**: Consome apenas interfaces estreitas de leitura (`renderTypes.ts`), sem alterar estado da simulação.
6. **Shell UI (`src/App.tsx`, `src/components/*`)**: Nunca duplica fórmulas de dano, custo, XP ou elegibilidade de conquista — sempre delega para `progression.ts` / `rules.ts` / `balance.ts`.

---

## Regra 2 — Integridade de Economia, Conquistas e Missões
1. **Conquistas Verdadeiras & Sequenciais**: Toda conquista deve validar o evento real da partida (ex.: `ach_rea_7` exige `heroHitsTakenInRun === 0`, nunca suposição por HP fixo), seguir a ordem sequencial (`requiresAchievementId`) sem estourar recompensas automáticas na Fase `1-1`, e creditar prêmios apenas após resgate manual no Mural (`claimAchievementReward`).
2. **Ciclos Temporais Completos**: Toda missão com cadência (`diária` ou `semanal`) precisa ter chave explícita de reset no save (`lastDailyResetDate`, `lastWeeklyResetDate`) e migração retrocompatível em `storage.ts`.
3. **Missões Sempre Alcançáveis**: Missões rotativas devem respeitar `minWorld` compatível com `highestWorldUnlocked` para não travar jogadores iniciantes em mecânicas ainda bloqueadas.
4. **Economia Consistente entre Telas**: Custos de boosts, skins, evoluções e revanche turbo devem vir de `BALANCE` ou `SHOP_ITEMS`, sem discrepâncias ocultas.
5. **Economia de Cristais Saudável**: Cristais de Caramelo são recurso nobre, mas devem possuir múltiplas vias claras (vitórias em fases/chefes, login diário dias 4–7, missões e conquistas de marco).

---

## Regra 3 — UI/UX de Jogos (Clareza em 1 Segundo)
1. **Zero Pílulas Estáticas Supérfluas**: Metadados de cards (categoria, tier, recompensa) usam texto limpo com separador (`·`), evitando poluição visual.
2. **Transparência de Recompensas**: Se uma ação concede Moedas e Cristais (conquistas, missões, calendário de login), ambos os valores devem aparecer claramente na UI e nos toasts.
3. **Alvos de Toque e Responsividade**: Controles interativos com altura mínima confortável (`>= 40px`), zero overflow horizontal em `390px` (mobile) e `1440px` (desktop), e numerals tabulares (`tabular-nums`).

---

## Regra 4 — Portão Obrigatório de Qualidade (Definition of Done)
Nenhuma alteração é considerada concluída sem passar por todos os passos abaixo na ordem:
1. Atualizar `docs/INVENTARIO_DO_JOGO.md` sempre que regras, valores ou catálogos mudarem.
2. Rodar `npx --yes tsx --test src/game/*.test.ts` com 100% de aprovação (incluindo novos testes para cada bug corrigido).
3. Rodar `compile_applet` e `lint_applet` (`tsc --noEmit`) com zero erros.
4. Reiniciar o servidor de desenvolvimento e validar visualmente no navegador real (desktop + mobile) com zero erros no console.
