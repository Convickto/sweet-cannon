export const ENEMY_ART_GUIDE_MARKDOWN = `# Guia Visual e Bestiário — Sweet Cannon: Candy Defense

## Direção de Arte e Especificações Técnicas
* **Premissa Visual:** Mundo de doces colorido (*Confeitlândia*) invadido por vegetais vivos, venenosos e obcecados por drenar a doçura da **Chef Pipoca**. O contraste visual ideal é **pastel doce e vibrante** (herói/cenário) contra **verde tóxico, roxo amargo, ferrugem e neon ácido** (inimigos).
* **Estilo:** Cartoon 2D expressivo com **traço/contorno escuro grosso** (\`#1f2b14\` nas tropas e chefes, espessura consistente), sombreamento cel-shaded limpo e leitura instantânea em tamanhos pequenos na ponte.
* **Orientação:** Todos os inimigos e chefes marcham da **direita para a esquerda** (olhando e apontando armas para a **esquerda**, em direção à Chef Pipoca e ao Castelo).
* **Estados Úteis para Sprite Sheets (se for animar):**
  * **Idle / Marcha** (3–4 frames com balanço de passos)
  * **Telégrafo / Ataque** (brilho nos olhos, mira armada, pavio aceso ou carga de disparo)
  * **Dano / Casca Rachada** (expressão furiosa ou armadura quebrando)
* **Formato recomendado:** PNG com fundo transparente, centralizado, mantendo a proporção de escala relativa abaixo (tropas comuns ~\`26–34 px\` de raio lógico; chefes ~\`72 px\` de diâmetro, mais de \`2×\` maiores que um soldado comum).

---

## 1. Tropas Regulares (5 Tipos)

### 1. Brócolis Soldado (\`brocolis\`)
* **Título Narrativo:** *Vanguarda Fibrosa*
* **Função & Comportamento:** Tanque de linha de frente; marcha firme e constante absorvendo dano para escoltar inimigos mais frágeis atrás.
* **Estatísticas Base:** HP \`58\` · Velocidade \`33\` · Raio \`17\` (o maior dos comuns) · Recompensa \`100 pts / 8 moedas\`
* **Personalidade:** Soldado bruto, disciplinado e faminto por calda de baunilha.
* **Silhueta & Detalhes Visuais:**
  * Corpo em forma de **talo fibroso afunilado**, robusto e musculoso.
  * **Botas de raiz marchando** na base (\`#365314\`).
  * **Ombreiras de folha** fazendo papel de armadura lateral.
  * **Coroa volumosa de 5 floretes esmeralda** no topo da cabeça com brilho sutil na borda superior.
  * Olhos brancos semicerrados com sobrancelhas grossas de raiva e **careta dura/carrancuda**.
* **Paleta Principal:**
  * Floretes / Ombreiras: \`#467a32\` e \`#2d521e\`
  * Talo / Torso: \`#a3d977\`
  * Botas de raiz: \`#365314\`
  * Contorno: \`#1f2b14\`

---

### 2. Quiabo Ligeiro / Quiabo Voador (\`quiabo\`)
* **Título Narrativo:** *Batedor Viscoso*
* **Função & Comportamento:** Batedor ágil; avança rapidamente em **zigue-zague** entre as faixas para driblar tiros retos e alcançar a heroína.
* **Estatísticas Base:** HP \`34\` · Velocidade \`50\` (o mais rápido) · Raio \`13\` (o menor) · Recompensa \`120 pts / 9 moedas\`
* **Personalidade:** Sorrateiro, debochado, escorregadio e irritante.
* **Silhueta & Detalhes Visuais:**
  * Corpo em **vagem aerodinâmica alongada**, inclinada para a esquerda em pose de corrida/voo rasante.
  * **Pezinhos ágeis** correndo rápido abaixo do corpo (ou impulso viscoso).
  * **Barbatanas/aletas de folha varridas para trás** na parte traseira como estabilizadores de velocidade.
  * Vinco longitudinal luminoso ao longo da casca.
  * **Olhos estreitos maliciosos** e sorriso travesso/debochado; leve brilho viscoso na pele.
* **Paleta Principal:**
  * Corpo da vagem: \`#5a8f3d\`
  * Aletas e detalhes claros: \`#a6d474\`
  * Pés: \`#3f6212\`
  * Contorno: \`#1f2b14\`

---

### 3. Jiló Sniper (\`jilo\`)
* **Título Narrativo:** *Franco-Atirador Amargo*
* **Função & Comportamento:** Atirador de longa distância; avança com cautela e dispara **projéteis de vitamina amarga** pela faixa contra a Chef Pipoca.
* **Estatísticas Base:** HP \`40\` · Velocidade \`36\` · Raio \`14\` · Recompensa \`140 pts / 11 moedas\`
* **Personalidade:** Frio, calculista, snobe e obcecado por precisão amarga.
* **Silhueta & Detalhes Visuais:**
  * Corpo ovalado de **jiló brilhante com nervuras verticais** e reflexo especular nítido (aparência envernizada).
  * **Coroa de cálice folhudo pontiagudo** no topo com talo retorcido.
  * **Cano de rifle acoplado ao focinho**, apontado para a esquerda, com ponta brilhando em verde-limão (\`#bef264\`) — ou magenta (\`#f0abfc\`) quando prestes a atirar (telégrafo).
  * **Monóculo de franco-atirador dourado** (\`#fbbf24\`) com lente verde translúcida sobre o olho frontal.
* **Paleta Principal:**
  * Corpo: \`#637a2b\` (tom amargo)
  * Cálice / Folhas: \`#9db844\`
  * Cano da arma: \`#365314\` · Lente/Mira: \`#fbbf24\` + \`#bef264\`
  * Acento narrativo (retrato): Roxo amargo (\`#7e22ce\` / \`#f3e8ff\`)

---

### 4. Couve-de-Bruxelas Bomba (\`couve_bomba\`)
* **Título Narrativo:** *Fanático Explosivo*
* **Função & Comportamento:** Camikaze veloz; corre pressionado e **causa dano duplo** se explodir ao encostar na heroína ou no Castelo (exibe halo laranja pulsante antes de detonar).
* **Estatísticas Base:** HP \`46\` · Velocidade \`46\` · Raio \`15\` · Recompensa \`150 pts / 12 moedas\`
* **Personalidade:** Histérico, maníaco, grita "TICK-TACK!" querendo explodir no avental da confeiteira.
* **Silhueta & Detalhes Visuais:**
  * Núcleo esférico pesado de **mini-repolho/couve pressurizada**.
  * **Duas folhas externas enroladas e nervuradas** abraçando as laterais do corpo como placas de contenção.
  * **Colar de ferro cinza-azulado** (\`#475569\`) no topo da cabeça com **pavio grosso aceso** soltando **faíscas amarelo-fogo e núcleo vermelho** (\`#fbbf24\` / \`#ef4444\`).
  * **Olhos amarelos febris** (\`#fef08a\`) com pupilas vermelho-sangue (\`#7f1d1d\`) e expressão maníaca.
* **Paleta Principal:**
  * Núcleo verde escuro: \`#3e6e2c\`
  * Folhas laterais / Fogo: \`#d96b27\` (laranja explosivo)
  * Metal do colar: \`#475569\` · Faísca: \`#fbbf24\` / \`#ef4444\`

---

### 5. Espinafre Espectral (\`espinafre\`)
* **Título Narrativo:** *Sombra Suga-Glicose*
* **Função & Comportamento:** Unidade fantasmagórica (surge a partir do Mundo 3-2 / Mundo 4); possui **transparência variável e resistência parcial a disparos retos**, exigindo doces perfurantes, teleguiados ou transmutados.
* **Estatísticas Base:** HP \`50\` · Velocidade \`40\` · Raio \`16\` · Recompensa \`180 pts / 14 moedas\`
* **Personalidade:** Sombrio, sussurrante e parasitário; trata a doçura da heroína como seiva vital a ser drenada.
* **Silhueta & Detalhes Visuais:**
  * **Sem pés nem sombra sólida no chão** — flutua com **manto em formato de folha pontuda de espinafre** que termina em **3 pontas/caudas espectrais onduladas** na base.
  * **Nervura central e veias brilhantes** desenhadas no manto como um padrão etéreo.
  * **Esporos/orbes espirituais** (\`#a7f3d0\`) orbitando ao redor do corpo.
  * **Olhos ocos brilhantes** em verde-lima/ciano neon (\`#a3e635\`) inclinados, sem pupilas comuns.
* **Paleta Principal:**
  * Manto escuro esverdeado: \`#2e5947\`
  * Veias e brilho espectral: \`#7ef7c9\` e \`#a7f3d0\`
  * Olhos luminosos: \`#a3e635\`

---

## 2. Chefes dos Mundos (6 Chefões — 3 Fases Cada)

> **Regra visual comum aos chefes:** Todos possuem o **dobro do tamanho** das tropas (\`raio 36\`), **capa esvoaçante atrás dos ombros**, **ombreiras imponentes**, **canhão de vitamina** apontado para a esquerda, **cinturão com fivela dourada** (exceto o Alquimista Abacate), **sorriso/dentes serrados** e um **escudo visual de casca/armadura em arco ao redor do corpo** quando sua barra de casca está ativa.

### Chefe 1 · Barão Brócolis (*Guardião da Horta*)
* **Aparição:** Mundo 1 · Fase \`1-3\` (*Forte do Barão Brócolis*)
* **Status:** HP \`420\` · Casca Blindada \`95\`
* **Personalidade:** Nobre arrogante e guloso; acredita que o açúcar da Vila Baunilha pertence por direito à horta.
* **Visual & Equipamento:**
  * Versão colossal e blindada do Brócolis Soldado, com **capa roxo-real escura** (\`#3b0764\`).
  * **Coroa de 5 grandes floretes** verde-oliva/lima (\`#9ce046\`), ladeada por **dois chifres dourados curvados** (\`#fbbf24\`).
  * Ombreiras douradas, cinturão de couro com fivela de ouro, canhão pesado de vitamina verde-musgo e armadura de casca marrom-amadeirada (\`#78350f\`) envolvendo o corpo.
* **Comportamento em Batalha:** Marcha imponente protegida pela casca dura, alternando rajadas de projéteis de vitamina nas faixas (sempre deixando espaço para desvio) e invocando escoltas de Brócolis e Quiabos.

---

### Chefe 2 · General Couve (*Comandante Explosivo*)
* **Aparição:** Mundo 2 · Fase \`2-3\` (*Quartel do General Couve*)
* **Status:** HP \`640\` · Casca Blindada \`155\`
* **Personalidade:** Militar histérico, gritão e piromaníaco; comanda batalhões suicidas entre nuvens de algodão-doce.
* **Visual & Equipamento:**
  * Corpo robusto verde-oliva (\`#3f6212\`) com **capa laranja-queimado/ferrugem** (\`#7c2d12\`).
  * **Capacete militar de latão/bronze em cúpula** (\`#d97706\`) sobre uma base de folhas de couve (\`#65a30d\`).
  * **Pavio gigante fumegante e pulsante no topo do capacete**, com chama laranja viva (\`#f97316\`) e faíscas amarelas.
  * Canhão frontal robusto, ombreiras e fivela douradas.
* **Comportamento em Batalha:** Pressão agressiva nas faixas, descargas de tiros amargos mais rápidas nas Fases 2 e 3 e escolta constante de Couves-Bomba e Jilós.

---

### Chefe 3 · Duque Jiló (*Atirador Amargo*)
* **Aparição:** Mundo 3 · Fase \`3-3\` (*Torre do Duque Jiló*)
* **Status:** HP \`880\` · Casca Blindada \`210\`
* **Personalidade:** Aristocrata sádico e refinado; fala em misturar o sangue doce da heroína ao veneno do Rio de Calda.
* **Visual & Equipamento:**
  * Silhueta **mais esguia e vertical** (\`oval alongada\`) em **roxo-amargo escuro** (\`#4c1d95\`) com **capa índigo-nobre** (\`#312e81\`).
  * **Topete aristocrático pontiagudo** em lavanda/lilás (\`#a78bfa\`).
  * **Monóculo dourado refinado** sobre o olho esquerdo e **rifle sniper de cano extralongo metálico** (\`#1e293b\`).
  * Ombreiras douradas e olhar feroz amarelo-avermelhado.
* **Comportamento em Batalha:** Disparos de longo alcance de alta precisão e rajadas em múltiplas faixas sincronizadas com os funis móveis do Rio de Calda.

---

### Chefe 4 · Espectro Espinafre (*Sombra da Vitamina*)
* **Aparição:** Mundo 4 · Fase \`4-3\` (*Altar do Espectro Espinafre*)
* **Status:** HP \`1.180\` · Casca Blindada \`270\`
* **Personalidade:** Sombrio, hipnótico e macabro; quer literalmente beber a alma açucarada da confeiteira.
* **Visual & Equipamento:**
  * Corpo **semitransparente** (~86% opacidade) em verde-abissal (\`#134e4a\`) com **capa esfarrapada em pontas** (\`#115e59\`).
  * **Capuz de folha serrilhada pontiagudo** em ciano-menta (\`#2dd4bf\`), **ombreiras ciano** e escudo espectral brilhante (\`#2dd4bf\`).
  * **Dois orbes/fogos-fátuos luminosos** (\`#a7f3d0\`) orbitando constantemente ao redor do corpo.
  * Olhos amarelos com pupilas ciano brilhantes (\`#2dd4bf\`).
* **Comportamento em Batalha:** Resiste a projéteis comuns sem transmutação, dispara rajadas sombrias e pressiona com ondas de Espinafres Espectrais na Caverna de Cristal.

---

### Chefe 5 · Imperador Brócolis (*Tirano Clorofilado*)
* **Aparição:** Mundo 5 · Fase \`5-3\` (*Trono do Imperador Brócolis*)
* **Status:** HP \`1.550\` · Casca Blindada \`360\`
* **Personalidade:** Monarca tirânico e megalomaníaco; pretende transformar toda Confeitlândia em uma horta eterna.
* **Visual & Equipamento:**
  * Forma imperial monumental em verde-floresta profundo (\`#2f5e1e\`) com **manto imperial vermelho-carmesim** (\`#7f1d1d\`).
  * **Floretes verde-limão brilhante** (\`#84cc16\`), **dois grandes chifres rubi/carmesim** (\`#f43f5e\`) e **ombreiras rubi combinando**.
  * **Coroa real de ouro pontiaguda** (\`#ffd63b\`) cravada no topo da cabeça entre os chifres.
  * Cinturão pesado, fivela dourada e casca de armadura densa.
* **Comportamento em Batalha:** Cerco completo com todos os 5 tipos de tropas escoltando, alta resistência de casca e padrão intenso de projéteis nas 3 fases.

---

### Chefe 6 · Alquimista Abacate (*Soberano Ácido*)
* **Aparição:** Mundo 6 · Fase \`6-3\` (*Trono do Alquimista Abacate*)
* **Status:** HP \`2.100\` · Casca Blindada \`460\`
* **Personalidade:** Cientista louco final; vê o açúcar da Chef Pipoca como o ingrediente perfeito para tornar todos os vegetais imortais no seu laboratório ácido.
* **Visual & Equipamento:**
  * Corpo ovalado largo em **verde-abacate escuro** (\`#166534\`) com **capa verde-laboratório** (\`#14532d\`).
  * **Sem cinturão** — no centro do peito exibe um **enorme caroço dourado-bronze exposto** (\`#ca8a04\`) como núcleo de energia.
  * **Frasco de vidro borbulhante com líquido ácido verde-neon** (\`#a3e635\` com gargalo azulado \`#e0f2fe\`) segurado na mão/lado esquerdo.
  * **Óculos/visor retangular de proteção alquímica azul-elétrico** (\`#38bdf8\`) cobrindo os olhos com pupilas verde-ácido (\`#84cc16\`).
  * Escudo de casca espesso verde-musgo (\`#3f6212\`) e canhão químico acoplado.
* **Comportamento em Batalha:** Chefe final supremo em 7 ondas; combina perigos ácidos nas faixas, mutadores climáticos, tropas de elite e barragens químicas nas 3 fases.

---

## 3. Variações Visuais Globais em Combate (Para Referência do Agente)
1. **Tropas de Elite (\`isElite\`):** Aura/anel tracejado dourado giratório (\`#ffd63b\`) ao redor do corpo.
2. **Defesa Quebrada (\`Azedinha Cítrica\`):** Anel verde-limão cítrico (\`#b8e829\`) indicando vulnerabilidade (+40% dano).
3. **Desgaste de HP:** Abaixo de 68% HP o corpo amarela levemente (\`#c9a62c\`) e abaixo de 35% fica avermelhado (\`#d9483b\`).
4. **Telégrafo de Ataque:** \`Jiló Sniper\` e \`Couve-Bomba\` emitem brilho/anel pulsante (\`#d946ef\` magenta para sniper, \`#f97316\` laranja para bomba) antes de disparar ou detonar.
`;
