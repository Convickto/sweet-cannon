# Orquestração de Subagentes e Habilidades — Sweet Cannon

Para manter produtividade alta e padrão profissional sem regressões, toda demanda passa pelos **4 subagentes especializados** abaixo, cada um operando com sua própria habilidade em `.agents/skills/`:

| Subagente | Habilidade (`SKILL.md`) | Escopo de Atuação | Critério de Aprovação |
| :--- | :--- | :--- | :--- |
| **1. Agente de Economia & Progressão** | `.agents/skills/economy-progression/SKILL.md` | `catalog.ts`, `balance.ts`, `progression.ts`, `storage.ts`, `types.ts` | Fórmulas equilibradas, resets diário/semanal idempotentes, zero números mágicos e save retrocompatível. |
| **2. Agente de Simulação & Regras Puras** | `.agents/skills/gameplay-simulation/SKILL.md` | `rules.ts`, `engine.ts`, `renderers/*` | Telemetria fiel (`heroHitsTakenInRun`), zero DOM em regras puras, portabilidade 1:1 para Kotlin. |
| **3. Agente de UI/UX & Acabamento** | `.agents/skills/ui-ux-polish/SKILL.md` | `src/App.tsx`, `src/components/*` | Zero overflow mobile/desktop, recompensas claras, filtros limpos, contraste AA e zero textos enganosos. |
| **4. Agente de QA & Verificação** | `.agents/skills/qa-verification/SKILL.md` | `*.test.ts`, `tsc`, build, Playwright | Testes unitários cobrindo casos de borda, build/lint limpos e inspeção visual real sem erros de console. |

## Fluxo de Trabalho Padrão
1. **Diagnosticar & Definir Regra**: Registrar regra afetada em `docs/REGRAS_DO_PROJETO.md`.
2. **Executar em Camadas**:
   - Primeiro **Agente 1 + Agente 2** (contratos, dados, regras puras e engine).
   - Depois **Agente 3** (UI consumindo os novos contratos sem lógica duplicada).
3. **Validar e Documentar**:
   - **Agente 4** executa testes unitários, `compile_applet` + `lint_applet`, `restart_dev_server` e captura telas desktop/mobile via `playwright-cli`.
   - Atualizar `docs/INVENTARIO_DO_JOGO.md` mantendo a documentação 100% sincronizada com o código.
