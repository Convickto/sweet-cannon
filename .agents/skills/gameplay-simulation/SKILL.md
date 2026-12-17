---
name: gameplay-simulation
description: Especialista em simulação 60Hz, telemetria de combate, física da câmara e regras puras portáveis para Android/Kotlin.
---

# Habilidades do Agente de Simulação & Regras Puras

1. **Telemetria Real de Partida**:
   - Contabilizar eventos reais na fonte (ex.: `heroHitsTakenInRun` em `damageHero`) em vez de inferir por estado final aproximado.
   - Resetar todos os contadores de partida explicitamente dentro de `startRun()`.
2. **Pureza e Determinismo**:
   - Manter cálculos geométricos, de dano, ondas e seleção fora da UI e com assinaturas fáceis de traduzir para `domain/` em Kotlin.
3. **Disciplina Zero-GC**:
   - Reaproveitar pools na `engine.ts` e evitar alocações desnecessárias por frame no loop de 60Hz.
