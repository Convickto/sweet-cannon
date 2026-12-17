# Inventário Completo & Arquitetura Android — Sweet Cannon: Candy Defense

Este documento é a **fonte de verdade técnica e de balanceamento** do jogo, levantada diretamente do código-fonte antes dos ajustes em conquistas, desafios/missões e recompensas. Ele também documenta a **separação modular em camadas** preparada para portar o projeto para **Android (Kotlin + Jetpack Compose + Android Canvas)** parte por parte, sem reescrever regras do zero.

---

## 1. Mapa de Arquitetura & Portabilidade para Android (Kotlin)

Após a refatoração do **Passo 3**, o código em `src/game/` e `src/components/` está organizado em 6 camadas bem definidas. Cada módulo possui fronteiras explícitas entre **lógica pura**, **tema/dados**, **simulação**, **renderização 2D** e **plataforma Web**:

| Camada | Arquivos Atuais (Web / TS) | Responsabilidade | Destino no Port Android (Kotlin) | Esforço de Conversão |
| :--- | :--- | :--- | :--- | :--- |
| **1. Modelos & Contratos** | `src/game/types.ts`<br>`src/game/renderers/renderTypes.ts` | Tipos puros de estado, catálogos, save, HUD, resumo de partida e contratos de desenho | `domain/model/*.kt` (`@Serializable data class`, `enum class`) | **1:1 Direto** (zero DOM) |
| **2. Dados, Tema & Narrativa** | `src/game/balance.ts`<br>`src/game/theme.ts`<br>`src/game/catalog.ts`<br>`src/game/story.ts`<br>`src/game/artGuide.ts` | Constantes físicas, paleta (`PALETTE`), geometria da câmara (`CHAMBER_GEOMETRY`), 10 doces, 6 mundos, 18 fases, 45 conquistas em 5 trilhas, 13 missões, 15 evoluções e diálogos | `domain/data/*.kt` ou JSON em `assets/` + `ui/theme/CandyTheme.kt` | **1:1 Direto** (zero DOM) |
| **3. Regras Puras & Progressão** | `src/game/rules.ts`<br>`src/game/progression.ts` | Dano, colisões, labirinto, previsão de mira, geração de portões/trancas/canudos, salvos, estrelas, XP, conquistas, missões e compras | `domain/usecase/*.kt` com testes unitários em `junit` | **1:1 Direto** (100% testado) |
| **4. Núcleo de Simulação** | `src/game/engine.ts`<br>`src/game/eventBus.ts` | Loop *fixed-timestep* (`60Hz`), pools pré-alocados (Zero-GC), física de balas/canudos/inimigos/chefes, estado de onda e emissão de eventos | `engine/GameSimulation.kt` + `MutableStateFlow` / `SharedFlow` rodando em `Choreographer` / thread de jogo | **Conversão Limpa** (substituir `requestAnimationFrame` e DOM input por comandos abstratos) |
| **5. Renderização 2D Desacoplada** | `src/game/renderers/sceneRenderer.ts`<br>`src/game/renderers/chamberRenderer.ts`<br>`src/game/renderers/cannonAndHeroRenderer.ts`<br>`src/game/renderers/combatRenderer.ts`<br>`src/game/canvasIcons.ts`<br>`src/game/candyVectors.ts`<br>`src/game/heroSprites.ts`<br>`src/game/enemySprites.ts` | Pintura da ponte, câmara, canudos, herói, canhão, projéteis, inimigos, chefes e VFX consumindo apenas snapshots tipados (`RenderTypes`) | `rendering/*.kt` usando `android.graphics.Canvas` ou Compose `DrawScope` + `Bitmap` / `Paint` / `Path` | **Tradução 1:1 de API** (`ctx.roundRect` → `canvas.drawRoundRect`, `Path`, `LinearGradient`) |
| **6. Shell de Plataforma & UI** | `src/App.tsx`<br>`src/components/*.tsx`<br>`src/game/storage.ts`<br>`src/game/audio.ts`<br>`src/game/logger.ts` | Telas/modais React+Tailwind, IndexedDB/localStorage, Web Audio procedural, atalhos de teclado/mouse | **Jetpack Compose** (`Screens`, `Modals`), **DataStore / Room** (save), **SoundPool + MediaPlayer/Oboe** (áudio), `Log.d/w/e` | **Reescrita Nativa** (camada específica de plataforma) |

### Regra de Ouro para o Futuro Port Android
- **Nunca coloque regra de jogo ou fórmula matemática dentro de componentes React (`src/components/*`) ou dentro dos renderers (`src/game/renderers/*`).**
- **Nunca faça `renderers/*` acessarem `window`, `document` ou campos privados da engine** — eles recebem apenas objetos de leitura (`EngineRenderView` e sub-estruturas).

---

## 2. Economia, Moedas, XP e Fórmulas Atuais

### 2.1 Recursos Principais
1. **Moedas de Açúcar (`sugarCoins`)**: Recurso principal. Inicia com **45 Moedas** no save novo (`createDefaultSave`). Compra doces, evoluções, skins, boosts e revanche turbo.
2. **Cristais de Caramelo (`caramelCrystals`)**: Recurso raro. Inicia com **0 Cristais**. Exigido nos nós avançados da árvore de evolução (**25 Cristais no total** para maximizar toda a árvore).
3. **XP & Nível (`xp`, `level`)**: Inicia no Nível **1**. Desbloqueia acesso a novos Doces no Arsenal (níveis 1 a 7).

### 2.2 Curva de XP por Nível
- Fórmula (`xpRequiredForLevel` em `src/game/rules.ts`):
  - Nível 1 → 2: `130 XP`
  - Nível `N` → `N+1`: `round(130 × 1.26^(N - 1))`
- Tabela resumida (Níveis 1 a 10):
  - Nv 1→2: **130 XP** | Nv 2→3: **164 XP** | Nv 3→4: **206 XP** | Nv 4→5: **260 XP** | Nv 5→6: **328 XP**
  - Nv 6→7: **413 XP** | Nv 7→8: **520 XP** | Nv 8→9: **655 XP** | Nv 9→10: **826 XP**

### 2.3 Recompensas ao Final de Cada Partida (`finalizeRun` + `applyRunEndToSave`)
- **Multiplicador de Dificuldade (`rewardMult`)**:
  - `sweet` (Doce): **1.00×**
  - `bitter` (Amargo): **1.75×**
  - `acidic` (Ácido): **2.50×**
  - `nightmare` (Pesadelo): **3.50×**
- **Peso da Fase (`stageWeight`)**: `world.difficulty + stageInWorld × 0.25` (varia de `1.25` na 1-1 até `6.75` na 6-3).
- **XP Base da Run**: `round((score × 0.04 + (vitória ? 85 × stageWeight : 28)) × rewardMult)`
  - Multiplicador de Evolução (`ast_xp`): `× (1 + rank × 0.20)` (até `+60%`).
- **Moedas Base da Run**: `round((enemiesKilled × 6 + funnelHits × 4 + (vitória ? 55 × stageWeight + stage.rewardCoinsBonus : 18)) × rewardMult)`
  - Também recebe `× (1 + ast_xp_rank × 0.20)` e `× 2` se o boost **Calda Dourada (`double_coins`)** estiver ativo!
- **Cristais de Caramelo da Run**:
  - Derrota: **0**
  - Vitória: `(stage.isBossStage ? 2 : 1) + modeCrystalBonus + luckyCrystals`
    - `modeCrystalBonus`: `sweet = 0`, `bitter = +1`, `acidic = +2`, `nightmare = +3`
    - `luckyCrystals`: `+rank` de `ast_crystal_luck` (se fase for de chefe **ou** dificuldade `!= sweet`)
- **Estrelas da Fase (`computeStageStarsEarned`)**:
  - Derrota: `0 ★`
  - Vitória com Herói cheio (`heroHp >= heroMaxHp`) e Castelo com `> 50%` (`castleHp >= ceil(castleMaxHp * 0.5)`): **3 ★**
  - Vitória com Herói `>= 2 HP` (ou cheio com castelo baixo) e Castelo `>= 2 HP`: **2 ★**
  - Demais vitórias: **1 ★**

### 2.4 Custo Total da Economia Permanente (Visão Macro)
| Categoria | Itens | Custo Total em Moedas | Custo Total em Cristais |
| :--- | :--- | :---: | :---: |
| **Arsenal (Doces)** | 7 doces desbloqueáveis | **3.550 Moedas** | 0 |
| **Árvore de Evolução** | 15 nós (42 níveis somados) | **11.922 Moedas** | **25 Cristais** |
| **Loja (Skins)** | 3 skins permanentes | **1.000 Moedas** | 0 |
| **Total Permanente** | Tudo desbloqueado/maximizado | **16.472 Moedas** | **25 Cristais** |

---

## 3. Inventário Completo de Conquistas — Mural Progressivo (45 Conquistas em 5 Trilhas)

> **Novo Sistema Sequencial e Resgate Manual (`Mural da Confeitaria`):**
> - Cada trilha possui **9 etapas sequenciais** (`requiresAchievementId`). Apenas a **etapa ativa atual** de cada trilha é avaliada, exibida com meta/barra e **revela a próxima (`N+1` em prévia parcial + etapas seguintes seladas)** apenas após o jogador clicar em **Carimbar & Resgatar** (`claimAchievementReward`).
> - A Fase `1-1` avança parcialmente as etapas iniciais sem disparar conquistas automáticas em cascata.
> - **Prêmios Equivalentes:** além de **15.385 Moedas** e **88 Cristais**, o Mural concede **11 níveis diretos de Evolução**, **Ferramentas de Batalha (`ownedBoosts`)**, **2 Doces Exclusivos** (`suspiro_relampago`, `macaron_prisma`) e **3 Skins Exclusivas de Canhão** (`golden_chef`, `ruby_royal`, `crystal_void`).

### 3.1 Trilha 1 — Alquimia dos Funis (9 Etapas)
| Etapa | ID | Título | Meta (`target`) | Métrica | Recompensa |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ach_fun_1` | Olho no Funil | `25` | `totalFunnelHits` | 80M + 1× Atração de Funil |
| 2 | `ach_fun_2` | Sequência Caramelada | `18` | `bestFunnelStreak` | 120M + 1C + 2× Atração de Funil |
| 3 | `ach_fun_3` | Engenheiro da Calda | `120` | `totalFunnelHits` | 150M + **+1 Nível Funis Hipnóticos** |
| 4 | `ach_fun_4` | Chuva em Série | `35` | `bestFunnelStreak` | 200M + 1C + 2× Cápsula Bônus Inicial |
| 5 | `ach_fun_5` | Mestre das Cápsulas | `25` | `fireModeBonusesCollected` | 220M + **+1 Nível Sabor Duradouro** |
| 6 | `ach_fun_6` | Sinfonia dos Tubos | `350` | `totalFunnelHits` | 280M + 2C + **Doce: Suspiro Relâmpago** |
| 7 | `ach_fun_7` | Frenesi do Confeiteiro | `30` | `maxComboEver` | 320M + 2C + 3× Cápsula Bônus Inicial |
| 8 | `ach_fun_8` | Artífice Impecável | `65` | `bestFunnelStreak` | 420M + 3C + **+1 Nível Calda Turbinada** |
| 9 | `ach_fun_9` | Lenda da Tubulação Real | `800` | `totalFunnelHits` | 600M + 4C + **Skin: Canhão Chef Dourado** |

### 3.2 Trilha 2 — Guardião do Arsenal (9 Etapas)
| Etapa | ID | Título | Meta (`target`) | Métrica | Recompensa |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ach_grd_1` | Primeira Fornada | `3` | `runsCompleted` | 80M + 1× Camada de Chantilly |
| 2 | `ach_grd_2` | Vitrine Doce | `3` | `unlockedCandies.length` | 110M + **+1 Nível Silo de Açúcar** |
| 3 | `ach_grd_3` | Faxina de Glacê | `3` | `bridgesPurified` | 160M + 1C + 2× Calda Dourada |
| 4 | `ach_grd_4` | Artilharia de Glicose | `1.200` | `totalCandiesFired` | 200M + **+1 Nível Tambor Confeiteiro** |
| 5 | `ach_grd_5` | Selador de Portais | `4` | `portalsDestroyed` | 240M + 2C + 2× Camada de Chantilly |
| 6 | `ach_grd_6` | Padeiro do Forno Real | `5` | `ovensCharged` | 280M + 2C + **+1 Nível Muralha de Biscoito** |
| 7 | `ach_grd_7` | Coleção de Ouro | `6` | `unlockedCandies.length` | 340M + 2C + **Doce: Macaron Prisma** |
| 8 | `ach_grd_8` | Tempestade Açucarada | `4.000` | `totalCandiesFired` | 450M + 3C + **+1 Nível Pressão do Bico** |
| 9 | `ach_grd_9` | Enciclopédia Completa | `10` | `unlockedCandies.length` | 750M + 4C + **Skin: Canhão Cristal Etéreo** |

### 3.3 Trilha 3 — Caçador da Horta (9 Etapas)
| Etapa | ID | Título | Meta (`target`) | Métrica | Recompensa |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ach_cac_1` | Poda Inicial | `60` | `totalKills` | 85M + 1× Calda Dourada |
| 2 | `ach_cac_2` | Terror dos Brócolis | `80` | `broccoliKills` | 130M + **+1 Nível Açúcar Refinado** |
| 3 | `ach_cac_3` | Horta Varrida | `300` | `totalKills` | 180M + 1C + 2× Atração de Funil |
| 4 | `ach_cac_4` | Paladar Amargo | `2` | `bitterClears` | 230M + 2C + 2× Camada de Chantilly |
| 5 | `ach_cac_5` | Batalhão Esmagado | `750` | `totalKills` | 300M + 2C + **+1 Nível Caramelo Explosivo** |
| 6 | `ach_cac_6` | Resistente ao Ácido | `2` | `acidicClears` | 360M + 2C + 3× Calda Dourada |
| 7 | `ach_cac_7` | Exterminador Clorofilado | `1.600` | `totalKills` | 450M + 3C + **+1 Nível Glacê Protetor** |
| 8 | `ach_cac_8` | Sobrevivente do Pesadelo | `1` | `nightmareClears` | 550M + 3C + 3× Cápsula Bônus Inicial |
| 9 | `ach_cac_9` | Lenda Anti-Vegetal | `3.000` | `totalKills` | 800M + 5C + **Skin: Canhão Rubi Imperial** |

### 3.4 Trilha 4 — Oficina do Chef (9 Etapas)
| Etapa | ID | Título | Meta (`target`) | Métrica | Recompensa |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ach_chf_1` | Aprendiz de Cozinha | `3` | `save.level` | 90M + **+1 Nível Açúcar Refinado** |
| 2 | `ach_chf_2` | Brotos de Poder | `5` | soma de `evolutionRanks` | 140M + 1C + 1× Calda Dourada |
| 3 | `ach_chf_3` | Constelação Inicial | `12` | soma de `stageStars` | 180M + 1C + 2× Camada de Chantilly |
| 4 | `ach_chf_4` | Mestre Cuca | `5` | `save.level` | 220M + 2C + **+1 Nível Receita Secreta** |
| 5 | `ach_chf_5` | Árvore Florescendo | `15` | soma de `evolutionRanks` | 280M + 2C + 2× Cápsula Bônus Inicial |
| 6 | `ach_chf_6` | Confeiteiro 3 Estrelas | `30` | soma de `stageStars` | 350M + 2C + **+1 Nível Pudim Extra** |
| 7 | `ach_chf_7` | Grão-Mestre Confeiteiro | `8` | `save.level` | 440M + 3C + 3× Calda Dourada |
| 8 | `ach_chf_8` | Pomar Dourado | `28` | soma de `evolutionRanks` | 550M + 3C + **+1 Nível Cristalização Rara** |
| 9 | `ach_chf_9` | Perfeição Açucarada | `54` | soma de `stageStars` | 900M + 5C + 4× Cápsula Bônus + 4× Calda |

### 3.5 Trilha 5 — Proezas Reais & Chefões (9 Etapas)
| Etapa | ID | Título | Meta (`target`) | Métrica | Recompensa |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | `ach_rea_1` | Quebra-Casca | `1` | `bossesDefeated` | 130M + 1C + 1× Camada de Chantilly |
| 2 | `ach_rea_2` | Gatilho de Ouro *(Especial)* | `1` | `manualWins` | 180M + 1C + **+1 Nível Imã de Calda** |
| 3 | `ach_rea_3` | Mira de Cirurgião *(Especial)* | `18` | `bestRunFunnelHits` | 220M + 2C + 2× Atração de Funil |
| 4 | `ach_rea_4` | Caçador de Colheitas | `5` | `bossesDefeated` | 280M + 2C + **+1 Nível Digestão Doce** |
| 5 | `ach_rea_5` | Hiperglicemia Pura *(Especial)* | `35` | `maxComboEver` | 340M + 2C + 3× Cápsula Bônus Inicial |
| 6 | `ach_rea_6` | Rei do Açúcar | `1` | `(worldStars[5] ?? 0) > 0` | 500M + 3C + 3× Camada de Chantilly |
| 7 | `ach_rea_7` | Barriga Intacta | `1` | `noHitBossCleared` (`heroHitsTakenInRun === 0`) | 550M + 3C + **+1 Nível Glacê Protetor** |
| 8 | `ach_rea_8` | Mestre Alquimista | `1` | `(worldStars[6] ?? 0) > 0` | 750M + 4C + **+1 Nível Calda Turbinada** |
| 9 | `ach_rea_9` | Pesadelo Supremo | `1` | `nightmareBossesDefeated` | 1.200M + 6C + 5× Cápsula Bônus + 5× Calda |

**Soma Total de Todas as 45 Conquistas:** **15.385 Moedas de Açúcar**, **88 Cristais de Caramelo**, **2 Doces Exclusivos**, **3 Skins Exclusivas**, **11 Níveis de Evolução** e pacotes de **Ferramentas (Boosts)**.

---

## 4. Desafios / Missões Rotativas (10 Diárias + 3 Semanais) & Calendário Diário

### 4.1 Missões Diárias (Pool de 10 · 4 Ativas por Dia) e Semanais (Pool de 3 · 1 Ativa por Semana)
> **Comportamento Atual:** As diárias reiniciam na troca de dia (`YYYY-MM-DD`) e selecionam deterministicamente **4 missões distintas** elegíveis pelo `minWorld <= highestWorldUnlocked`. A épica semanal reinicia toda segunda-feira ISO (`lastWeeklyResetDate`: `YYYY-Www`) e alterna entre 3 objetivos semanais.

| ID | Título | Tipo | Mundo Mín. | Métrica | Meta | Moedas | Cristais |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: |
| `m_daily_fire` | Lance 50 doces | Diária | 1 | `candies_fired` | `50` | 90 | 0 |
| `m_daily_kills` | Abata 35 vegetais amargos | Diária | 1 | `enemies_killed` | `35` | 100 | 0 |
| `m_daily_funnels` | Acerte 20 funis multiplicadores | Diária | 1 | `funnel_hits` | `20` | 110 | 0 |
| `m_daily_combo` | Alcance combo 20× | Diária | 1 | `max_combo` | `20` | 140 | 0 |
| `m_daily_purify` | Purifique a Ponte Doce 1 vez | Diária | 1 | `bridges_purified` | `1` | 140 | 0 |
| `m_daily_world` | Vença 1 fase completa | Diária | 1 | `worlds_cleared` | `1` | 130 | **1** |
| `m_daily_oven` | Carregue o Forno Real 1 vez | Diária | 2 | `ovens_charged` | `1` | 150 | 0 |
| `m_daily_portal` | Destrua 1 Portal Vegetal | Diária | 2 | `portals_destroyed` | `1` | 160 | **1** |
| `m_daily_funnels_pro` | Acerte 45 funis em partidas | Diária | 2 | `funnel_hits` | `45` | 165 | **1** |
| `m_daily_kills_elite` | Abata 75 vegetais amargos | Diária | 3 | `enemies_killed` | `75` | 170 | **1** |
| `m_weekly_boss` | Épica Semanal: Derrote 3 chefões | **Semanal** | 1 | `bosses_defeated` | `3` | 450 | **3** |
| `m_weekly_kills` | Épica Semanal: Abata 250 vegetais | **Semanal** | 1 | `enemies_killed` | `250` | 420 | **3** |
| `m_weekly_funnels` | Épica Semanal: Acerte 120 funis | **Semanal** | 1 | `funnel_hits` | `120` | 400 | **3** |

### 4.2 Calendário de Login Diário (Ciclo de 7 Dias)
Fórmula (`claimDailyReward` em `src/game/progression.ts`):
- `coinsAwarded = 60 + dia * 25`
- `crystalsAwarded = dia === 7 ? 2 : dia >= 4 ? 1 : 0`

| Dia | Moedas | Cristais |
| :---: | :---: | :---: |
| Dia 1 | 85 | 0 |
| Dia 2 | 110 | 0 |
| Dia 3 | 135 | 0 |
| Dia 4 | 160 | **1** |
| Dia 5 | 185 | **1** |
| Dia 6 | 210 | **1** |
| Dia 7 | 235 | **2** |
| **Total do Ciclo (7 dias)** | **1.120 Moedas** | **5 Cristais** |

---

## 5. Catálogo Completo de Jogabilidade

### 5.1 Arsenal de Doces (10 Doces)
| ID | Nome | Papel | Dano | Cadência | Vel. | Padrão | Perf. | Quique | Splash | Poça / Shred | Nível Mín. | Custo / Origem |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `jujuba` | Jujuba Clássica | Equilibrado | 14 | 0,78s | 260 | `straight` | 1 | 0 | 12 | — | 1 | Grátis |
| `chiclete` | Chiclete Elástico | Multi-faixas | 16 | 0,82s | 250 | `ricochet` | 1 | 3 | 0 | — | 1 | 130 |
| `bala_goma` | Bala de Goma Explosiva | Área | 25 | 1,08s | 220 | `straight` | 1 | 0 | 74 | — | 2 | 240 |
| `pirulito` | Pirulito Perfurante | Fura-tanque | 19 | 0,88s | 295 | `straight` | 3 | 0 | 0 | — | 3 | 350 |
| `chocolate_quente` | Chocolate Quente | Controle | 15 | 0,94s | 235 | `sine` | 1 | 0 | 34 | Poça 3,2s | 4 | 480 |
| `doce_leite` | Doce de Leite Magnético | Teleguiado | 20 | 0,85s | 245 | `homing` | 1 | 0 | 16 | — | 5 | 620 |
| `azedinha` | Azedinha Cítrica | Quebra Defesa | 16 | 0,78s | 270 | `sine` | 2 | 0 | 24 | Shred 3,2s (+40%) | 6 | 780 |
| `estrela_acucar` | Estrela de Açúcar *(Ult)* | Chuva Celestial | 78 | 1,35s | 340 | `homing` | 5 | 1 | 96 | Shred 3,0s | 7 | 950 |
| `suspiro_relampago` | Suspiro Relâmpago | Arco Elétrico | 21 | 0,72s | 325 | `straight` | 2 | 1 | 54 | Shred 1,5s | 1 | Mural (`ach_fun_6`) |
| `macaron_prisma` | Macaron Prisma | Feixe Prisma | 26 | 0,86s | 285 | `homing` | 4 | 1 | 38 | Shred 2,4s | 1 | Mural (`ach_grd_7`) |

### 5.2 Modos de Disparo da Chef Pipoca (5 Modos)
- `cadenciado` (Padrão): 1× a cada `0,22s` · spread `0,14` · dano `1,00×` · vel `1,00×`
- `cone` (Bônus de ponte): 4× a cada `0,36s` · spread `0,62` · dano `1,02×` · vel `1,04×`
- `metralhadora` (Bônus de ponte): 1× a cada `0,082s` · spread `0,16` · dano `1,00×` · vel `1,10×`
- `concentrado` (Bônus de ponte): 5× a cada `0,44s` · spread `0,04` · dano `1,24×` · vel `1,16×`
- `furia_doce` (Bônus raro): 3× a cada `0,14s` · spread `0,34` · dano `1,12×` · vel `1,16×`
- Duração dos bônus coletados: `11,5s + 2,5s × rank(ast_bonus_dur)` (máx. `19,0s`).

### 5.3 Mundos (6) & Fases da Campanha (18)
| Mundo | Nome | Chefão | HP / Casca Chefe | Vel. Funis | Fases & Objetivos | Bônus Vitória |
| :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| **1** | Vila Baunilha | Barão Brócolis | 420 / 95 | 1,00× | `1-1` Defender Castelo (3 ondas)<br>`1-2` Purificar Ponte (3 ondas)<br>`1-3` Chefe (3 ondas) | +35 / +55 / +90 |
| **2** | Floresta de Algodão-Doce | General Couve | 640 / 155 | 1,18× | `2-1` Forno Real 100% (4 ondas)<br>`2-2` Selar Portal 620 HP (4 ondas)<br>`2-3` Chefe (4 ondas) | +75 / +95 / +130 |
| **3** | Rio de Calda | Duque Jiló | 880 / 210 | 1,32× | `3-1` Purificar Ponte (4 ondas, móveis)<br>`3-2` Forno Real 100% (4 ondas, móveis)<br>`3-3` Chefe (4 ondas, móveis) | +115 / +135 / +170 |
| **4** | Caverna de Cristal de Açúcar | Espectro Espinafre | 1.180 / 270 | 1,46× | `4-1` Selar Portal 920 HP (5 ondas)<br>`4-2` Purificar Ponte (5 ondas)<br>`4-3` Chefe (5 ondas) | +155 / +180 / +220 |
| **5** | Castelo do Imperador Brócolis | Imperador Brócolis | 1.550 / 360 | 1,58× | `5-1` Forno Real 100% (5 ondas)<br>`5-2` Selar Portal 1.250 HP (5 ondas)<br>`5-3` Chefe (6 ondas) | +210 / +240 / +320 |
| **6** | Laboratório Ácido | Alquimista Abacate | 2.100 / 460 | 1,68× | `6-1` Purificar Ponte (6 ondas)<br>`6-2` Selar Portal 1.550 HP (6 ondas)<br>`6-3` Chefe (7 ondas) | +290 / +340 / +450 |

### 5.4 Inimigos (5 Comuns + Chefões) & Dificuldades (4)
- **Brócolis Soldado**: 58 HP · Vel 33 · Raio 17 · 100 pts / 8 moedas (Tanque)
- **Quiabo Voador**: 34 HP · Vel 50 · Raio 13 · 120 pts / 9 moedas (Zigue-zague)
- **Jiló Sniper**: 40 HP · Vel 36 · Raio 14 · 140 pts / 11 moedas (Atira vitamina)
- **Couve-de-Bruxelas Bomba**: 46 HP · Vel 46 · Raio 15 · 150 pts / 12 moedas (Dano duplo)
- **Espinafre Espectral**: 50 HP · Vel 40 · Raio 16 · 180 pts / 14 moedas (35% resistência a tiros retos sem Azedinha/Doce de Leite/Estrela)

| Dificuldade | HP Inimigo | Vel. Inimigo | Cadência Spawn | Recompensa | Chance Elite | Perigos de Faixa |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Doce** | 1,00× | 1,00× | 1,00× | **1,00×** | 5% | Não |
| **Amargo** | 1,50× | 1,20× | 1,25× | **1,75×** | 20% | A cada 12,0s (1 faixa) |
| **Ácido** | 2,10× | 1,36× | 1,48× | **2,50×** | 36% | A cada 8,8s (1 faixa) |
| **Pesadelo** | 2,85× | 1,52× | 1,72× | **3,50×** | 54% | A cada 6,5s (2 faixas) |

### 5.5 Funis & Labirinto da Câmara
- **7 Tipos de Funil**: `x2` (2×, 1.0 dano), `x3` (3×, 1.0 dano), `x4` (4×, 1.05 dano), `transmuter` ("EVOLUI!", 2×, 1.20 dano), `golden` (2×, 1.45 dano), `legendary` (4×, 1.35 dano), `candy_swap` ("TROCA!", 2×, 1.15 dano).
- **4 Padrões de Labirinto**: `twin_ramps`, `s_curve_vault`, `pinball_diamond`, `cascading_shelves`.
- **Limites Base de Reserva**: Canhão **6** doces · Herói **20** doces · Retorno automático da faixa manual **3,2s**.

### 5.6 Árvore de Evolução (15 Nós · 3 Ramos)
| Ramo | ID | Nome | Níveis | Req. | Custo Base Moedas (×1.45/nv) | Cristais / Nível | Soma Moedas | Soma Cristais |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Doçura | `doc_power` | Açúcar Refinado | 4 | — | 90 | 0 | 684 | 0 |
| Doçura | `doc_cadence` | Pressão do Bico | 3 | `doc_power` | 140 | 0 | 637 | 0 |
| Doçura | `doc_magazine` | Tambor Confeiteiro | 3 | `doc_power` | 120 | 0 | 546 | 0 |
| Doçura | `doc_crit` | Caramelo Explosivo | 3 | `doc_cadence` | 220 | 1 | 1.002 | 3 |
| Doçura | `doc_overdrive` | Calda Turbinada | 3 | `doc_crit` | 380 | 2 | 1.730 | 6 |
| Gordura | `gor_shield` | Pudim Extra | 2 | — | 160 | 0 | 392 | 0 |
| Gordura | `gor_castle_wall` | Muralha de Biscoito | 3 | `gor_shield` | 260 | 1 | 1.184 | 3 |
| Gordura | `gor_regen` | Digestão Doce | 2 | `gor_shield` | 240 | 1 | 588 | 2 |
| Gordura | `gor_vitamin` | Glacê Protetor | 2 | `gor_regen` | 300 | 2 | 735 | 4 |
| Astúcia | `ast_funnel` | Funis Hipnóticos | 3 | — | 100 | 0 | 455 | 0 |
| Astúcia | `ast_magnet` | Imã de Calda | 2 | `ast_funnel` | 180 | 0 | 441 | 0 |
| Astúcia | `ast_xp` | Receita Secreta | 3 | `ast_magnet` | 260 | 1 | 1.184 | 3 |
| Astúcia | `ast_storage` | Silo de Açúcar | 4 | — | 95 | 0 | 723 | 0 |
| Astúcia | `ast_bonus_dur` | Sabor Duradouro | 3 | `ast_storage` | 130 | 0 | 592 | 0 |
| Astúcia | `ast_crystal_luck` | Cristalização Rara | 2 | `ast_xp` | 420 | 2 | 1.029 | 4 |

### 5.7 Loja do Confeiteiro (10 Itens) & Revanche Turbo
- **Skins de Loja:** `caramel_gold` (**260**), `mint_frost` (**320**), `berry_royal` (**420**).
- **Skins Exclusivas do Mural:** `golden_chef` (`ach_fun_9`), `ruby_royal` (`ach_cac_9`), `crystal_void` (`ach_grd_9`).
- **Boosts Consumíveis (1 run):** `double_coins` (**90**), `start_shield` (**95**), `funnel_magnet` (**100**), `start_fire_mode` (**120**).
- **Revanche Turbo (`BALANCE.TURBO_REMATCH_COST`):** Concede `start_shield` imediato por **70 Moedas** após derrota (desconto rápido de revanche em relação aos 95 da Loja).

---

## 6. Status da Auditoria & Correções Aplicadas

Todas as pendências mapeadas nas auditorias foram corrigidas conforme `docs/REGRAS_DO_PROJETO.md`:

1. **[Corrigido] Cristais e Prêmios Equivalentes:** As 45 conquistas concedem **88 Cristais**, **15.385 Moedas**, **11 níveis de Evolução**, **Ferramentas**, **2 Doces Exclusivos** e **3 Skins Exclusivas**.
2. **[Corrigido] Fim das Conquistas Automáticas na 1-1:** Etapas iniciais calibradas e sistema estritamente sequencial (`requiresAchievementId`) com **resgate manual** (`Carimbar & Resgatar` via `achievementsClaimed`).
3. **[Corrigido] Mural da Confeitaria Progressivo:** Interface temática em 5 trilhas revelando 1 etapa ativa, 1 prévia (`N+1`) e medalhões selados até serem desbloqueados passo a passo.
4. **[Corrigido] Reset da Missão Semanal e Pool Rotativo:** `lastWeeklyResetDate` (`YYYY-Www`) + 10 diárias e 3 épicas semanais respeitando `minWorld`.
5. **[Corrigido] "Barriga Intacta" (`ach_rea_7`):** Valida `heroHitsTakenInRun === 0` emitido diretamente pela engine em `damageHero`/`finalizeRun`.
6. **[Corrigido] Revanche Turbo vs. Loja:** Preço da Loja alinhado para **95 Moedas** e Revanche Turbo centralizada em `BALANCE.TURBO_REMATCH_COST = 70`.

---

## 7. Próximo Horizonte: Portabilidade Android (Kotlin)
- Com a arquitetura em 6 camadas (`docs/REGRAS_DO_PROJETO.md`) e o sistema de subagentes (`.agents/subagents.md`), os módulos `types.ts`, `balance.ts`, `catalog.ts`, `theme.ts`, `rules.ts` e `progression.ts` estão prontos para conversão direta para `domain/` em Kotlin quando iniciarmos o port nativo.
