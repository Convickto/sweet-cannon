---
name: economy-progression
description: Especialista em economia, conquistas, missões rotativas, recompensas e persistência retrocompatível do Sweet Cannon.
---

# Habilidades do Agente de Economia & Progressão

1. **Auditoria Matemática de Economia**:
   - Comparar fontes (runs, conquistas, missões diárias/semanais, calendário de login) contra sumidouros (Arsenal, Árvore de Evolução, Loja, Revanche).
   - Garantir que Cristais de Caramelo tenham progressão alcançável sem travar a Árvore de Evolução.
2. **Missões Rotativas Determinísticas**:
   - Calcular chaves de dia (`YYYY-MM-DD`) e semana ISO (`YYYY-Www`) de forma pura e testável.
   - Selecionar missões diárias e semanais respeitando `minWorld` do jogador e garantindo variedade de métricas (`candies_fired`, `enemies_killed`, `funnel_hits`, `max_combo`, objetivos de fase).
3. **Migração Segura de Save**:
   - Todo novo campo em `SaveProgressData` deve ser opcional ou inicializado com fallback seguro em `storage.ts` (`loadSaveData`).
   - Nunca invalidar saves antigos dos jogadores.
4. **Fonte Única de Custos**:
   - Centralizar custos em `BALANCE` (`balance.ts`) e catálogos (`catalog.ts`). Proibido duplicar valores numéricos em componentes React.
