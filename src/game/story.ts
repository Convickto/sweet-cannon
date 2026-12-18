import { BALANCE } from './balance';
import { STAGES } from './catalog';
import type {
  DialogueLine,
  DialogueMood,
  DialogueSequence,
  DialogueSpeakerId,
  WaveMutatorId,
} from './types';

export interface StoryCharacterMeta {
  id: DialogueSpeakerId;
  name: string;
  roleTitle: string;
  faction: 'doce' | 'veneno';
  accentColor: string;
  bgColor: string;
}

export const STORY_CHARACTERS: Record<DialogueSpeakerId, StoryCharacterMeta> = {
  hero: {
    id: 'hero',
    name: 'Chef Pipoca',
    roleTitle: 'Guardiã do Açúcar Puro',
    faction: 'doce',
    accentColor: '#ff4f9a',
    bgColor: '#fff0f6',
  },
  brocolis: {
    id: 'brocolis',
    name: 'Soldado Brócolis',
    roleTitle: 'Vanguarda Fibrosa',
    faction: 'veneno',
    accentColor: '#4d7c0f',
    bgColor: '#ecfccb',
  },
  quiabo: {
    id: 'quiabo',
    name: 'Quiabo Ligeiro',
    roleTitle: 'Batedor Viscoso',
    faction: 'veneno',
    accentColor: '#65a30d',
    bgColor: '#f7fee7',
  },
  jilo: {
    id: 'jilo',
    name: 'Atirador Jiló',
    roleTitle: 'Franco-Atirador Amargo',
    faction: 'veneno',
    accentColor: '#7e22ce',
    bgColor: '#f3e8ff',
  },
  couve_bomba: {
    id: 'couve_bomba',
    name: 'Couve-Bomba',
    roleTitle: 'Fanático Explosivo',
    faction: 'veneno',
    accentColor: '#ea580c',
    bgColor: '#ffedd5',
  },
  espinafre: {
    id: 'espinafre',
    name: 'Espinafre Espectral',
    roleTitle: 'Sombra Suga-Glicose',
    faction: 'veneno',
    accentColor: '#0f766e',
    bgColor: '#ccfbf1',
  },
  boss_1: {
    id: 'boss_1',
    name: 'Barão Brócolis',
    roleTitle: 'Guardião da Horta',
    faction: 'veneno',
    accentColor: '#3f6212',
    bgColor: '#ecfccb',
  },
  boss_2: {
    id: 'boss_2',
    name: 'General Couve',
    roleTitle: 'Comandante Explosivo',
    faction: 'veneno',
    accentColor: '#c2410c',
    bgColor: '#ffedd5',
  },
  boss_3: {
    id: 'boss_3',
    name: 'Duque Jiló',
    roleTitle: 'Atirador Amargo',
    faction: 'veneno',
    accentColor: '#6b21a8',
    bgColor: '#f3e8ff',
  },
  boss_4: {
    id: 'boss_4',
    name: 'Espectro Espinafre',
    roleTitle: 'Sombra da Vitamina',
    faction: 'veneno',
    accentColor: '#115e59',
    bgColor: '#ccfbf1',
  },
  boss_5: {
    id: 'boss_5',
    name: 'Imperador Brócolis',
    roleTitle: 'Tirano Clorofilado',
    faction: 'veneno',
    accentColor: '#be123c',
    bgColor: '#ffe4e6',
  },
  boss_6: {
    id: 'boss_6',
    name: 'Alquimista Abacate',
    roleTitle: 'Soberano Ácido',
    faction: 'veneno',
    accentColor: '#15803d',
    bgColor: '#dcfce7',
  },
};

export interface WorldChronicle {
  worldId: number;
  actLabel: string;
  title: string;
  synopsis: string;
  bossId: DialogueSpeakerId;
}

export const STORY_WORLD_CHRONICLES: WorldChronicle[] = [
  {
    worldId: 1,
    actLabel: 'Ato I · Vila Baunilha',
    title: 'A Fome que Brota da Terra',
    synopsis:
      'Em Confeitlândia, cada cidadão carrega calda pura nas veias. Quando a Praga da Clorofila despertou as hortas proibidas, vegetais venenosos passaram a marchar em transe obsessivo — famintos para sugar até a última gota da doçura da Chef Pipoca.',
    bossId: 'boss_1',
  },
  {
    worldId: 2,
    actLabel: 'Ato II · Floresta de Algodão-Doce',
    title: 'Pólvora Verde entre Nuvens Doces',
    synopsis:
      'Os bosques cor-de-rosa exalam fumaça amarga. O General Couve alistou verduras suicidas que se detonam no glacê apenas para rachar a armadura açucarada da confeiteira.',
    bossId: 'boss_2',
  },
  {
    worldId: 3,
    actLabel: 'Ato III · Rio de Calda',
    title: 'Veneno Sob a Maré Dourada',
    synopsis:
      'Sobre as comportas de caramelo, o aristocrata Duque Jiló dispara projéteis de amargor concentrado. Cada gota que acerta Chef Pipoca tenta coagular seu açúcar em fel.',
    bossId: 'boss_3',
  },
  {
    worldId: 4,
    actLabel: 'Ato IV · Caverna de Cristal',
    title: 'Sussurros na Escuridão Clorofilada',
    synopsis:
      'Nas grutas de açúcar cristalizado, Espinafres Espectrais atravessam a ponte quase invisíveis. Eles não querem apenas derrotar o herói: querem beber sua alma doce pela raiz.',
    bossId: 'boss_4',
  },
  {
    worldId: 5,
    actLabel: 'Ato V · Castelo do Imperador',
    title: 'O Trono de Raízes e Ferrugem',
    synopsis:
      'O Imperador Brócolis ergueu muralhas de casca blindada para extinguir toda sobremesa existente. Se o Castelo de Açúcar cair hoje, o mundo nunca mais saberá o gosto de baunilha.',
    bossId: 'boss_5',
  },
  {
    worldId: 6,
    actLabel: 'Ato VI · Laboratório Ácido',
    title: 'A Destilaria do Caroço Eterno',
    synopsis:
      'No coração tóxico da horta, o Alquimista Abacate ferve poções ácidas para converter a própria glicose da Chef Pipoca em veneno imortal. O duelo final decide se o mundo será doce ou amargo para sempre.',
    bossId: 'boss_6',
  },
];

interface StageScript {
  tone: 'divertido' | 'tenebroso' | 'epico';
  title: string;
  startLines: DialogueLine[];
  waveLines: Record<number, DialogueLine[]>;
  victoryLines: DialogueLine[];
}

export const STAGE_SCRIPTS: Record<string, StageScript> = {
  '1-1': {
    tone: 'divertido',
    title: 'Prólogo: Cheiro de Salada no Ar',
    startLines: [
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Calda no ponto, canhão aquecido e chapéu engomado. Só falta entender quem deixou a porta da horta aberta!',
      },
      {
        speaker: 'brocolis',
        mood: 'creepy',
        text: 'Sssssugar... Nós sentimos o aroma de baunilha nas suas veias, humana. Vamos sugar cada gotinha doce até você murchar!',
      },
      {
        speaker: 'hero',
        mood: 'funny',
        text: 'Eca, brócolis falante com fome de sobremesa! Vamos ver se você gosta de jujuba multiplicada ×3 na testa!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'brocolis',
          mood: 'angry',
          text: 'Mais floretes para a ponte! Nem tente desviar — seu açúcar pertence às nossas raízes!',
        },
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Só no seu sonho de salada! Canhão nos dutos, cobertura neles!',
        },
      ],
      3: [
        {
          speaker: 'brocolis',
          mood: 'creepy',
          text: 'Você sente nossas folhas tremendo? É a última onda... abra esse portão doce agora!',
        },
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Segura firme, Castelo de Biscoito! Ninguém estraga o turno da confeitaria!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'brocolis',
        mood: 'defeated',
        text: 'Argh... açúcar demais... minha clorofila está cristalizando!',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Voltem para a saladeira! E avisem ao chefão de vocês que aqui só entra quem tem paladar doce.',
      },
    ],
  },
  '1-2': {
    tone: 'divertido',
    title: 'Ponte Manchada de Fel',
    startLines: [
      {
        speaker: 'quiabo',
        mood: 'creepy',
        text: 'Hehehe... escorregamos pelo glacê enquanto você dormia! O chão já tem gosto de caldo amargo!',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Meleca de quiabo no meu piso de morango e hortelã?! Cada tiro meu vai limpar essa ponte de volta!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'quiabo',
          mood: 'funny',
          text: 'Zigue-zague! Ninguém acerta um quiabo liso! Só queremos um gole do seu sangue de caramelo!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'O glacê já está brilhando de novo! Mais uma rajada e essa horta inteira evapora!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Ponte brilhando como vitrine de padaria! Nem uma manchinha verde sobrou.',
      },
    ],
  },
  '1-3': {
    tone: 'epico',
    title: 'As Portas do Barão',
    startLines: [
      {
        speaker: 'boss_1',
        mood: 'creepy',
        text: 'Você ousa bater à minha fortaleza cheirando a suspiro fresco? Meus soldados estão famintos pela sua essência doce!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Então manda o aperitivo, Barão! Quando eu terminar com sua escolta, vou caramelizar essa sua coroa de árvore!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'brocolis',
          mood: 'angry',
          text: 'Protejam o Barão! Cada gota de açúcar daquela garota cura mil brotos!',
        },
      ],
      3: [
        {
          speaker: 'boss_1',
          mood: 'angry',
          text: 'Incompetentes! Abram alas na ponte... vou extrair a doçura dela com minhas próprias mãos!',
        },
      ],
    },
    victoryLines: [],
  },
  '2-1': {
    tone: 'divertido',
    title: 'O Forno Real Desperta',
    startLines: [
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'A floresta de algodão-doce está escurecendo... Hora de carregar o Super Forno Real usando os funis!',
      },
      {
        speaker: 'couve_bomba',
        mood: 'funny',
        text: 'TICK-TACK, CONFEITEIRA! Se você não explodir primeiro, eu me detono no seu avental e sugo suas migalhas!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Essas couves têm pavio curto literalmente! Fogo nos funis para encher o Forno mais rápido!',
        },
      ],
      3: [
        {
          speaker: 'couve_bomba',
          mood: 'angry',
          text: 'NÃO DEIXEM AQUECER O FORNO! O cheiro de caramelo queimado dá azia no General!',
        },
      ],
      4: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Termômetro quase no máximo! Só mais um pouco de energia açucarada!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'BOOOM dourado! Cheirinho de bolo assado por toda a floresta!',
      },
    ],
  },
  '2-2': {
    tone: 'tenebroso',
    title: 'Fenda da Raiz Faminta',
    startLines: [
      {
        speaker: 'jilo',
        mood: 'creepy',
        text: 'Veja a fenda verde na ponta da ponte... Enquanto o Portal respirar, a horta nunca deixará de desejar seu açúcar.',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Então eu não vou só espantar vocês — vou bombardear esse portal até fechar a última raiz!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'jilo',
          mood: 'angry',
          text: 'Mantenham a linha! Se nossos tiros amargos atingirem o coração doce dela, ela cai de joelhos!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'O portal está rachando! Abram caminho nas faixas e mirem fundo!',
        },
      ],
      4: [
        {
          speaker: 'couve_bomba',
          mood: 'creepy',
          text: 'O portal sangra seiva... SE NÃO PUDERMOS BEBER SUA DOÇURA, VAMOS EXPLODIR COM VOCÊ!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Portal selado com caramelo sólido! Podem bater na porta que hoje não abre.',
      },
    ],
  },
  '2-3': {
    tone: 'epico',
    title: 'Bunker do General Couve',
    startLines: [
      {
        speaker: 'boss_2',
        mood: 'angry',
        text: 'ATENÇÃO, VERDURAS! A menina do merengue invadiu o quartel! Quero o açúcar dela drenado em baldes até o pôr do sol!',
      },
      {
        speaker: 'hero',
        mood: 'funny',
        text: 'Que general mais estressado... Relaxa, Couve! Uma bala de goma bem servida resolve sua pressão alta.',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'couve_bomba',
          mood: 'funny',
          text: 'AVANÇAR EM PINÇA! Se a gente morder o chapéu dela já tem recheio de marshmallow!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Cada explosão de vocês só deixa meu combo mais crocante!',
        },
      ],
      4: [
        {
          speaker: 'boss_2',
          mood: 'angry',
          text: 'CHEGA DE RECRUTAS! EU MESMO VOU ACENDER MEU PAVIO E VARRER ESSA PONTE!',
        },
      ],
    },
    victoryLines: [],
  },
  '3-1': {
    tone: 'divertido',
    title: 'Corredeiras do Rio de Calda',
    startLines: [
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'O calor do Rio de Calda está fazendo até os funis flutuarem! E sinto alguém me observando pela mira...',
      },
      {
        speaker: 'jilo',
        mood: 'creepy',
        text: 'Observando e salivando, confeiteira. Um único disparo amargo basta para envenenar sua glicose.',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'jilo',
          mood: 'funny',
          text: 'Pule entre as faixas o quanto quiser. O amargor sempre encontra a língua!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Esses snipers acham que eu não sei dançar nas três pistas? A ponte está voltando a brilhar!',
        },
      ],
      4: [
        {
          speaker: 'brocolis',
          mood: 'creepy',
          text: 'Beba o rio... afogue o açúcar dela na maré verde!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Rio limpinho, calda dourada correndo livre — e zero gosto de jiló na boca!',
      },
    ],
  },
  '3-2': {
    tone: 'tenebroso',
    title: 'As Sombras da Comporta',
    startLines: [
      {
        speaker: 'espinafre',
        mood: 'creepy',
        text: 'Não faça barulho... nós deslizamos pela fumaça, quase invisíveis. Só queremos sentir o calor do seu açúcar por dentro...',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Arrepiei até os granulados! Espinafres fantasmas... Vou precisar do Forno Real aceso no máximo para espantar essas sombras!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'Tiros comuns atravessam nossa névoa... você não pode fugir do que não consegue tocar.',
        },
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Então vou iluminar o forno inteiro e mostrar que doce quente queima fantasma também!',
        },
      ],
      3: [
        {
          speaker: 'jilo',
          mood: 'angry',
          text: 'A calda do forno está aquecendo demais! Drenem a energia da ponte!',
        },
      ],
      4: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Última carga! Segurem a respiração que o clarão vai derreter até sombra!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'espinafre',
        mood: 'defeated',
        text: 'Luz... doce... demais... estamos evaporando...',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Fantasmas de salada não têm vez contra um bom forno pré-aquecido!',
      },
    ],
  },
  '3-3': {
    tone: 'epico',
    title: 'Torre do Duque Jiló',
    startLines: [
      {
        speaker: 'boss_3',
        mood: 'creepy',
        text: 'Que elegância patética, pequenina. Venha até minha torre: vou extrair seu xarope vital e servi-lo em taças de cristal amargo.',
      },
      {
        speaker: 'hero',
        mood: 'funny',
        text: 'Nossa, Duque, quantos poemas para um legume que todo mundo tira do prato! Prepara o monóculo que lá vai chumbo doce!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'jilo',
          mood: 'angry',
          text: 'Pelotão de escolta, formem barreira na frente! O Duque ordenou que a açúcar dela não toque o chão!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Esses tiros vêm de todo lado! Mas cada bônus na ponte me dá mais fôlego!',
        },
      ],
      4: [
        {
          speaker: 'boss_3',
          mood: 'angry',
          text: 'Basta dessa brincadeira açucarada. Limpem minha linha de visão — eu mesmo vou perfurar essa criança!',
        },
      ],
    },
    victoryLines: [],
  },
  '4-1': {
    tone: 'tenebroso',
    title: 'Ecos na Gruta de Cristal',
    startLines: [
      {
        speaker: 'espinafre',
        mood: 'creepy',
        text: 'Escuta os cristais cantando? Cada estalactite guarda o último suspiro de um doce que secamos...',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Que lugar macabro... Se aquele Portal de Cristal continuar aberto, eles vão devorar a caverna inteira. Preciso selar aquilo já!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'Suas mãos tremem? Venha, deixe a clorofila beber só um pouquinho da sua energia...',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Tirem essas folhas geladas de perto do meu canhão! O portal já está trincando!',
        },
      ],
      4: [
        {
          speaker: 'jilo',
          mood: 'angry',
          text: 'Ela está quebrando os cristais do portal! Cerquem todas as três faixas!',
        },
      ],
      5: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Última investida! Um bom pirulito perfurante resolve qualquer fantasma!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Portal de Cristal estilhaçado! Até os ecos voltaram a ter som de sino doce.',
      },
    ],
  },
  '4-2': {
    tone: 'divertido',
    title: 'Salão de Quartzo & Calda',
    startLines: [
      {
        speaker: 'couve_bomba',
        mood: 'creepy',
        text: 'A gruta inteira cheira a veneno! Vamos transformar o seu glacê em lodo pantanoso, passo por passo!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Vocês sujam, eu limpo! Hoje essa caverna vai ficar tão purificada que vai dar reflexo no avental!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'A escuridão cresce... cada metro pisado por nós apaga o brilho da ponte.',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'funny',
          text: 'Apaga nada! Olha o brilho dos funis girando — parece pista de festa!',
        },
      ],
      4: [
        {
          speaker: 'quiabo',
          mood: 'angry',
          text: 'Deslizem mais rápido! Suguem o chão antes que ela alcance a saída!',
        },
      ],
      5: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Falta só limpar a última ponta da ponte! Tudo no máximo!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Caverna purificada! Agora sim dá para chamar de Cristal de Açúcar.',
      },
    ],
  },
  '4-3': {
    tone: 'tenebroso',
    title: 'Santuário do Espectro Espinafre',
    startLines: [
      {
        speaker: 'boss_4',
        mood: 'creepy',
        text: 'Sinto seu coração bater como um sino de caramelo, Chef... Venha alimentar nossa fome ancestral.',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Essa voz gelada quase apagou a chama do meu fogão... Calma, Pipoca. Respira fundo e segura a mira!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'O Mestre Espinafre já sente o cheiro da sua rendição...',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Se eu continuar acertando os funis transmutadores, nem vocês conseguem me ignorar!',
        },
      ],
      4: [
        {
          speaker: 'jilo',
          mood: 'angry',
          text: 'O Espectro está despertando entre as sombras!',
        },
      ],
      5: [
        {
          speaker: 'boss_4',
          mood: 'creepy',
          text: 'Aproxime-se, gota de mel... Não dói quando toda a sua doçura vira cinza.',
        },
      ],
    },
    victoryLines: [],
  },
  '5-1': {
    tone: 'epico',
    title: 'Muralhas do Tirano',
    startLines: [
      {
        speaker: 'brocolis',
        mood: 'angry',
        text: 'Alto lá! Aqui começa o Castelo do Imperador Brócolis! Nenhum açúcar entra vivo neste salão!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Que ironia — vocês passaram o caminho todo querendo me devorar, e agora trancam a porta? O Forno Real vai abrir esse portão à força!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'couve_bomba',
          mood: 'angry',
          text: 'Guarda Imperial em marcha! Segurem os escudos de casca!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Eles estão mais resistentes que nunca... Azedinha e Pirulito vão fazer mágica aqui!',
        },
      ],
      4: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'O Imperador prometeu dividir sua glicose entre todos nós quando você cair...',
        },
      ],
      5: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Forno rugindo! Última carga para iluminar esse castelo sombrio!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Muralha estourada em chuva de açúcar! O caminho para a sala do trono está livre!',
      },
    ],
  },
  '5-2': {
    tone: 'tenebroso',
    title: 'O Portal do Cerco Real',
    startLines: [
      {
        speaker: 'boss_5',
        mood: 'creepy',
        text: 'Você chegou mais longe que qualquer doce antes de você, confeiteira. Mas atrás daquele portal pulsa toda a praga vegetal.',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Então é só destruir aquele portal que a raiz do problema seca! Segura firme, Castelo!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'jilo',
          mood: 'creepy',
          text: 'A cada segundo que hesita, nossos esporos envenenam o ar da ponte.',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Desvia dos tiros, dispara pelos funis dourados e explode o Portal!',
        },
      ],
      4: [
        {
          speaker: 'couve_bomba',
          mood: 'angry',
          text: 'PROTEJAM O PORTAL DO IMPERADOR A QUALQUER CUSTO!',
        },
      ],
      5: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'O núcleo verde está rachando! Mais uma salva!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Portal Imperial reduzido a adubo! Agora só falta o Imperador em pessoa!',
      },
    ],
  },
  '5-3': {
    tone: 'epico',
    title: 'Sala do Trono Clorofilado',
    startLines: [
      {
        speaker: 'boss_5',
        mood: 'angry',
        text: 'EU SOU O IMPERADOR BRÓCOLIS! E hoje vou arrancar o açúcar deste mundo pela raiz, começando pelo seu coração doce!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Tenta a sorte, Sua Majestade Brócolis! Vou derreter essa sua armadura imperial até não sobrar nem um cabinho verde!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'brocolis',
          mood: 'angry',
          text: 'Vanguarda real, esmaguem a ponte! Pelo Imperador!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'funny',
          text: 'Vocês não cansam de apanhar de bala e pirulito, né?',
        },
      ],
      4: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'O trono treme... a fome do Imperador é infinita...',
        },
      ],
      5: [
        {
          speaker: 'boss_5',
          mood: 'creepy',
          text: 'AJOELHE-SE! Toda sua doçura será colhida na minha próxima marcha!',
        },
      ],
    },
    victoryLines: [],
  },
  '6-1': {
    tone: 'tenebroso',
    title: 'O Laboratório Proibido',
    startLines: [
      {
        speaker: 'boss_6',
        mood: 'creepy',
        text: 'Fascinante... você derrotou até o Imperador. Mas lá fora eles eram apenas feras famintas. Aqui dentro, eu destilo a sua doçura em ácido eterno.',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'O chão inteiro borbulha com poções verdes! Se o veneno tocar minha ponte, preciso purificar cada centímetro!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'Cuidado onde pisa... o ácido dissolve até o açúcar mais duro.',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Espinhos verdes na pista?! Só pular para a faixa limpa e responder com fogo doce!',
        },
      ],
      4: [
        {
          speaker: 'jilo',
          mood: 'creepy',
          text: 'Os tubos do Alquimista estão quase cheios de fel!',
        },
      ],
      5: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Mais um empurrão e esse laboratório vira cozinha de caramelo!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Primeira ala do laboratório descontaminada! Nem um pingo de ácido no meu glacê!',
      },
    ],
  },
  '6-2': {
    tone: 'epico',
    title: 'Reator de Fel & Glicose',
    startLines: [
      {
        speaker: 'boss_6',
        mood: 'creepy',
        text: 'Minha obra-prima está quase pronta: um reator alimentado por pânico doce. Entre no laboratório, Chef... você é o ingrediente secreto!',
      },
      {
        speaker: 'hero',
        mood: 'funny',
        text: 'Ingrediente secreto coisa nenhuma! Se esse reator quer açúcar, vou explodir ele com um Super Forno Real lotado até a tampa!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'couve_bomba',
          mood: 'angry',
          text: 'Experimentos mutantes em todas as faixas! Não deixem a energia dela carregar!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Alerta no painel! Muitas tropas de elite — hora de usar os funis ao máximo!',
        },
      ],
      4: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'Sua doçura está vazando... nós podemos sentir o perfume do fim...',
        },
      ],
      5: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Pressão crítica no Forno! Vamos estourar esse laboratório de veneno!',
        },
      ],
    },
    victoryLines: [
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Reator ácido neutralizado! Só resta você agora, Alquimista Abacate!',
      },
    ],
  },
  '6-3': {
    tone: 'epico',
    title: 'O Juízo Final: Veneno vs Açúcar',
    startLines: [
      {
        speaker: 'boss_6',
        mood: 'creepy',
        text: 'Bem-vinda à câmara do Caroço Eterno, Chef Pipoca. Cada gota do seu sangue açucarado vai tornar os vegetais imortais e amargos para sempre!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Enquanto eu tiver uma jujuba no bolso e um canhão aceso, nenhum veneno vai apagar a alegria de Confeitlândia. Vamos terminar isso agora!',
      },
    ],
    waveLines: {
      2: [
        {
          speaker: 'brocolis',
          mood: 'creepy',
          text: 'Todos os horrores da horta convergem aqui! Drenem a última confeiteira!',
        },
      ],
      3: [
        {
          speaker: 'hero',
          mood: 'alert',
          text: 'Estou vendo ácido nas faixas e tropa pesada... Mantenha a cabeça fria e colete cada bônus!',
        },
      ],
      4: [
        {
          speaker: 'jilo',
          mood: 'angry',
          text: 'Nenhuma sobremesa sairá viva desta sala!',
        },
      ],
      5: [
        {
          speaker: 'espinafre',
          mood: 'creepy',
          text: 'O Alquimista despertou o soro proibido... o ar está ficando verde...',
        },
      ],
      6: [
        {
          speaker: 'hero',
          mood: 'confident',
          text: 'Falta só o chefe dos chefes! Canhão carregado, coração doce em chamas!',
        },
      ],
    },
    victoryLines: [],
  },
};

interface BossScript {
  bossId: DialogueSpeakerId;
  intro: DialogueLine[];
  phase2: DialogueLine[];
  phase3: DialogueLine[];
  defeat: DialogueLine[];
  heroDefeatTaunt: DialogueLine[];
}

export const BOSS_SCRIPTS: Record<number, BossScript> = {
  1: {
    bossId: 'boss_1',
    intro: [
      {
        speaker: 'boss_1',
        mood: 'angry',
        text: 'BASTA! Eu sou o Barão Brócolis! Minha casca é dura como tronco e minhas raízes estão sedentas pelo seu caramelo!',
      },
      {
        speaker: 'hero',
        mood: 'funny',
        text: 'Tronco de brócolis? Com uma pitada de açúcar caramelizado até você vira prato gourmet, Barão!',
      },
    ],
    phase2: [
      {
        speaker: 'boss_1',
        mood: 'angry',
        text: 'Rachou minha casca?! Maldita confeiteira! Experimente uma chuva de vitaminas amargas!',
      },
    ],
    phase3: [
      {
        speaker: 'boss_1',
        mood: 'creepy',
        text: 'Não vou cair! Venha aqui... deixe eu morder só um pedacinho do seu chapéu doce!',
      },
    ],
    defeat: [
      {
        speaker: 'boss_1',
        mood: 'defeated',
        text: 'Impossível... açúcar... demais... minhas folhas viraram algodão-doce...!',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Vila Baunilha salva! A primeira mordida foi sua derrota, Barão!',
      },
    ],
    heroDefeatTaunt: [
      {
        speaker: 'boss_1',
        mood: 'creepy',
        text: 'Hahaha! Sinta suas forças escorrerem... cada gota da sua doçura agora alimenta minha horta sombria!',
      },
      {
        speaker: 'hero',
        mood: 'hurt',
        text: 'Argh... fiquei sem caldo... mas eu volto com mais açúcar e um canhão ainda maior!',
      },
    ],
  },
  2: {
    bossId: 'boss_2',
    intro: [
      {
        speaker: 'boss_2',
        mood: 'angry',
        text: 'GENERAL COUVE NO COMANDO! Minhas bombas vão pulverizar essa ponte cor-de-rosa e sugar sua essência dos escombros!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Você faz muito barulho para uma folha redonda! Segura esse ricochete de bala!',
      },
    ],
    phase2: [
      {
        speaker: 'boss_2',
        mood: 'angry',
        text: 'PAVIO ACESO NO MODO TURBO! Esquadrão suicida, lancem-se sobre ela!',
      },
    ],
    phase3: [
      {
        speaker: 'boss_2',
        mood: 'creepy',
        text: 'Se eu explodir, levo cada cristal do seu sangue junto comigo!!',
      },
    ],
    defeat: [
      {
        speaker: 'boss_2',
        mood: 'defeated',
        text: 'Meu... capacete... está cheio de pipoca caramelada... B-BOOOOM!',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Acho que o General acabou de virar couve gratinada. Próxima parada: Rio de Calda!',
      },
    ],
    heroDefeatTaunt: [
      {
        speaker: 'boss_2',
        mood: 'funny',
        text: 'MISSÃO CUMPRIDA! A garota do merengue murchou! Recolham a calda antes que seque no chão!',
      },
      {
        speaker: 'hero',
        mood: 'hurt',
        text: 'Essas bombas passaram perto demais... hora de evoluir minha armadura de glacê!',
      },
    ],
  },
  3: {
    bossId: 'boss_3',
    intro: [
      {
        speaker: 'boss_3',
        mood: 'creepy',
        text: 'Permita-me apresentar-me: Duque Jiló. Cada bala minha carrega o amargor capaz de envenenar até o coração mais puro.',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Ele mira entre as faixas rápido demais! Preciso desviar das rajadas e devolver com juros!',
      },
    ],
    phase2: [
      {
        speaker: 'boss_3',
        mood: 'angry',
        text: 'Insolente! Como ousa sujar meu fraque com doce de leite?! Atire sem trégua!',
      },
    ],
    phase3: [
      {
        speaker: 'boss_3',
        mood: 'creepy',
        text: 'Meu monóculo trincou... Agora verei sua doçura sangrar em três faixas ao mesmo tempo!',
      },
    ],
    defeat: [
      {
        speaker: 'boss_3',
        mood: 'defeated',
        text: 'Ugh... que sabor doce insuportavelmente refinado... estou... derretendo em compota...',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Até um Duque amargo se rende quando a receita vai direto no ponto!',
      },
    ],
    heroDefeatTaunt: [
      {
        speaker: 'boss_3',
        mood: 'creepy',
        text: 'Um tiro preciso, uma gota de veneno... e toda sua doçura já me pertence. Saúde!',
      },
      {
        speaker: 'hero',
        mood: 'hurt',
        text: 'O gosto amargo venceu dessa vez... mas vou voltar pronta para quebrar esse monóculo!',
      },
    ],
  },
  4: {
    bossId: 'boss_4',
    intro: [
      {
        speaker: 'boss_4',
        mood: 'creepy',
        text: 'Eu sou o Espectro Espinafre... Sombra da Vitamina. Pisco entre faixas para beber o último calor doce da sua alma...',
      },
      {
        speaker: 'hero',
        mood: 'alert',
        text: 'Ele desaparece de uma faixa e surge em outra! Olhos abertos na ponte inteira!',
      },
    ],
    phase2: [
      {
        speaker: 'boss_4',
        mood: 'creepy',
        text: 'Sente o frio na espinha? Estou atrás dos seus olhos... drenando sua cor...',
      },
    ],
    phase3: [
      {
        speaker: 'boss_4',
        mood: 'angry',
        text: 'SEUS DOCES BRILHAM DEMAIS! APAGUEM ESSA LUZ DE AÇÚCAR!!',
      },
    ],
    defeat: [
      {
        speaker: 'boss_4',
        mood: 'defeated',
        text: 'A sombra se desfaz... finalmente... o sabor amargo descansou...',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Nenhum fantasma de horta assombra meus cristais! Agora o caminho vai direto ao Imperador!',
      },
    ],
    heroDefeatTaunt: [
      {
        speaker: 'boss_4',
        mood: 'creepy',
        text: 'Shhh... não resta mais açúcar em você. Agora sua sombra marchará faminta junto com a horta...',
      },
      {
        speaker: 'hero',
        mood: 'hurt',
        text: 'Frio... tão amargo... Preciso de doces magnéticos ou cítricos para dissipar essa névoa!',
      },
    ],
  },
  5: {
    bossId: 'boss_5',
    intro: [
      {
        speaker: 'boss_5',
        mood: 'angry',
        text: 'EU REINO SOBRE TODA CLOROFILA! Nenhuma confeiteira subirá viva por este tapete vermelho! Entregue sua doçura ao trono!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Seu reinado de verdura azeda acaba hoje, Imperador! Prepara a coroa que lá vem chuva de açúcar!',
      },
    ],
    phase2: [
      {
        speaker: 'boss_5',
        mood: 'angry',
        text: 'CASCA IMPERIAL ATIVADA! Minhas folhas se fecham em aço verde — tente quebrar isso agora!',
      },
    ],
    phase3: [
      {
        speaker: 'boss_5',
        mood: 'creepy',
        text: 'NÃO! MEU IMPÉRIO NÃO PODE TER GOSTO DE BALA! EU VOU DEVORAR VOCÊ INTEIRA!',
      },
    ],
    defeat: [
      {
        speaker: 'boss_5',
        mood: 'defeated',
        text: 'Minha coroa... caiu... como pude ser vencido por... açúcar refinado...?!',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'O Imperador tombou! Só falta o cientista louco no Laboratório Ácido para selar essa praga de vez!',
      },
    ],
    heroDefeatTaunt: [
      {
        speaker: 'boss_5',
        mood: 'angry',
        text: 'Ajoelhe-se diante da Horta Suprema! Sua essência doce banhará os jardins do meu castelo!',
      },
      {
        speaker: 'hero',
        mood: 'hurt',
        text: 'A casca imperial dele é brutal... vou voltar com Azedinha e os funis evoluídos para derreter esse tirano!',
      },
    ],
  },
  6: {
    bossId: 'boss_6',
    intro: [
      {
        speaker: 'boss_6',
        mood: 'creepy',
        text: 'A experiência definitiva começa, Chef Pipoca! Ácido nas faixas, tropas mutantes e meu frasco mortal — hoje seu açúcar vira veneno puro!',
      },
      {
        speaker: 'hero',
        mood: 'confident',
        text: 'Pode misturar todos os seus ácidos, Alquimista Abacate! A receita da doçura nunca se rende ao veneno!',
      },
    ],
    phase2: [
      {
        speaker: 'boss_6',
        mood: 'angry',
        text: 'Desestabilizando o laboratório! Piso ácido liberado — vamos ver você dançar enquanto derrete!',
      },
    ],
    phase3: [
      {
        speaker: 'boss_6',
        mood: 'creepy',
        text: 'MEUS FRASCOS ESTÃO FERVIDOS NO LIMITE! SE EU NÃO BEBER SUA DOÇURA, TUDO VAI QUEIMAR EM ÁCIDO!',
      },
    ],
    defeat: [
      {
        speaker: 'boss_6',
        mood: 'defeated',
        text: 'Não... meu caroço... rachou... toda a fórmula ácida virou... sorvete de abacate com mel?! NÃO!!',
      },
      {
        speaker: 'hero',
        mood: 'victorious',
        text: 'Até o pior veneno virou sobremesa! Confeitlândia está salva, doce e invencível para sempre!',
      },
    ],
    heroDefeatTaunt: [
      {
        speaker: 'boss_6',
        mood: 'creepy',
        text: 'Perfeito! A última gota de açúcar foi destilada no meu frasco. Confeitlândia agora pertence ao amargor eterno...',
      },
      {
        speaker: 'hero',
        mood: 'hurt',
        text: 'O veneno dele quase me secou... mas uma verdadeira confeiteira sempre recomeça a fornada!',
      },
    ],
  },
};

export const MUTATOR_DIALOGUES: Record<Exclude<WaveMutatorId, 'normal'>, DialogueLine> = {
  turbo_march: {
    speaker: 'quiabo',
    mood: 'funny',
    text: 'Clima de Marcha Turbo! Estamos correndo na pista para sugar sua glicose em tempo recorde!',
  },
  iron_rind: {
    speaker: 'brocolis',
    mood: 'angry',
    text: 'Casca Blindada ativada! Tente amassar nossas fibras com essa balinha mole agora!',
  },
  acid_rain: {
    speaker: 'boss_6',
    mood: 'creepy',
    text: 'Chuva Ácida no convés! Olhe para os seus pés, confeiteira... o chão vai ferver!',
  },
  bonus_shower: {
    speaker: 'hero',
    mood: 'victorious',
    text: 'Chuva de Bônus na ponte! Cápsulas de disparo especial estão caindo — hora de virar o jogo!',
  },
};

export function getStageStartDialogue(stageId: string): DialogueSequence {
  const script = STAGE_SCRIPTS[stageId] ?? STAGE_SCRIPTS['1-1'];
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  return {
    id: `stage_start_${stageId}`,
    trigger: 'stage_start',
    tone: script.tone,
    blocking: true,
    title: script.title,
    objectiveTitle: stage.objectiveTitle,
    objectiveDescription: stage.objectiveDescription,
    lines: script.startLines,
  };
}

export function getWaveShiftDialogue(
  stageId: string,
  waveIndex: number,
  mutatorId: WaveMutatorId,
  worldId: number
): DialogueSequence | null {
  const script = STAGE_SCRIPTS[stageId];
  const waveLines = script?.waveLines[waveIndex];

  if (mutatorId !== 'normal') {
    const mutLine = MUTATOR_DIALOGUES[mutatorId];
    const followLine = waveLines?.[0];
    return {
      id: `wave_${stageId}_${waveIndex}_${mutatorId}`,
      trigger: 'wave_shift',
      tone: mutatorId === 'acid_rain' ? 'tenebroso' : 'divertido',
      blocking: false,
      title: `Onda ${waveIndex}`,
      lines: followLine && followLine.speaker !== mutLine.speaker ? [mutLine, followLine] : [mutLine],
    };
  }

  if (waveLines && waveLines.length > 0) {
    return {
      id: `wave_${stageId}_${waveIndex}`,
      trigger: 'wave_shift',
      tone: script.tone,
      blocking: false,
      title: `Onda ${waveIndex}`,
      lines: waveLines,
    };
  }

  if (waveIndex >= 2) {
    const fallbackEnemy: DialogueSpeakerId =
      worldId >= 4 ? 'espinafre' : worldId === 3 ? 'jilo' : worldId === 2 ? 'couve_bomba' : 'brocolis';
    return {
      id: `wave_${stageId}_${waveIndex}_fallback`,
      trigger: 'wave_shift',
      tone: worldId >= 4 ? 'tenebroso' : 'divertido',
      blocking: false,
      title: `Onda ${waveIndex}`,
      lines: [
        {
          speaker: fallbackEnemy,
          mood: 'creepy',
          text: `Onda ${waveIndex} avançando! Ninguém sai da ponte com uma gota de açúcar intacta!`,
        },
      ],
    };
  }

  return null;
}

export function getBossIntroDialogue(worldId: number): DialogueSequence {
  const bossScript = BOSS_SCRIPTS[worldId] ?? BOSS_SCRIPTS[1];
  return {
    id: `boss_intro_w${worldId}`,
    trigger: 'boss_intro',
    tone: 'epico',
    blocking: true,
    title: `${STORY_CHARACTERS[bossScript.bossId].name} entrou na Ponte!`,
    lines: bossScript.intro,
  };
}

export function getBossPhaseDialogue(worldId: number, phase: 2 | 3): DialogueSequence {
  const bossScript = BOSS_SCRIPTS[worldId] ?? BOSS_SCRIPTS[1];
  return {
    id: `boss_phase_${worldId}_p${phase}`,
    trigger: 'boss_phase',
    tone: phase === 3 ? 'tenebroso' : 'epico',
    blocking: false,
    title: phase === 3 ? 'Fúria Final do Chefe!' : 'Contra-Ataque do Chefe!',
    lines: phase === 3 ? bossScript.phase3 : bossScript.phase2,
  };
}

export function getRunEndDialogue(params: {
  victory: boolean;
  stageId: string;
  worldId: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  defeatReason?: 'hero' | 'castle';
}): DialogueSequence {
  const bossScript = BOSS_SCRIPTS[params.worldId] ?? BOSS_SCRIPTS[1];
  const stageScript = STAGE_SCRIPTS[params.stageId];

  if (params.victory) {
    if (params.bossDefeated) {
      return {
        id: `boss_defeat_w${params.worldId}`,
        trigger: 'boss_defeat',
        tone: 'epico',
        blocking: true,
        title: 'Chefe Derrotado!',
        lines: bossScript.defeat,
      };
    }
    return {
      id: `stage_victory_${params.stageId}`,
      trigger: 'stage_victory',
      tone: 'divertido',
      blocking: true,
      title: 'Ponte Protegida!',
      lines:
        stageScript && stageScript.victoryLines.length > 0
          ? stageScript.victoryLines
          : [
              {
                speaker: 'hero',
                mood: 'victorious',
                text: 'Mais uma vitória doce! A horta vai pensar duas vezes antes de tentar sugar minha energia!',
              },
            ],
    };
  }

  // Defeat branch
  if (params.bossSpawned) {
    return {
      id: `hero_defeat_boss_w${params.worldId}`,
      trigger: 'hero_defeat',
      tone: 'tenebroso',
      blocking: true,
      title:
        params.defeatReason === 'castle'
          ? 'O Castelo Caiu Diante do Chefe!'
          : 'O Chefe Drenou Sua Doçura!',
      lines: bossScript.heroDefeatTaunt,
    };
  }

  const mobSpeaker: DialogueSpeakerId =
    params.worldId >= 4
      ? 'espinafre'
      : params.worldId === 3
        ? 'jilo'
        : params.worldId === 2
          ? 'couve_bomba'
          : 'brocolis';

  return {
    id: `hero_defeat_mob_${params.stageId}_${params.defeatReason ?? 'hero'}`,
    trigger: 'hero_defeat',
    tone: 'tenebroso',
    blocking: true,
    title: params.defeatReason === 'castle' ? 'O Castelo Foi Invadido!' : 'Energia Doce Esgotada!',
    lines:
      params.defeatReason === 'castle'
        ? [
            {
              speaker: mobSpeaker,
              mood: 'creepy',
              text: 'Os portões de biscoito ruíram! O aroma doce do castelo finalmente se mistura ao nosso veneno!',
            },
            {
              speaker: 'hero',
              mood: 'hurt',
              text: 'Não... deixei eles passarem pelas faixas! Vou reconstruir cada parede e voltar mais rápida!',
            },
          ]
        : [
            {
              speaker: mobSpeaker,
              mood: 'creepy',
              text: 'Tão doce... e agora tão fraca... Sugamos até sua última gota de glacê!',
            },
            {
              speaker: 'hero',
              mood: 'hurt',
              text: 'Ai... minha reserva de açúcar acabou... Hora de evoluir no menu do Herói e dar o troco!',
            },
          ],
  };
}

export function getDialogueMoodLabel(mood: DialogueMood): string {
  switch (mood) {
    case 'confident':
      return 'Confiante';
    case 'alert':
      return 'Em Alerta';
    case 'hurt':
      return 'Sem Açúcar';
    case 'victorious':
      return 'Triunfante';
    case 'creepy':
      return 'Sombrio';
    case 'funny':
      return 'Provocação';
    case 'angry':
      return 'Furioso';
    case 'defeated':
      return 'Derrotado';
  }
}

export type WaveBannerZone = 'below_portal_right' | 'above_bridge_sky' | 'below_bridge_center';

export interface WaveBannerPlacement {
  zone: WaveBannerZone;
  topPx: number;
  rightPx: number | null;
  widthPx: number;
  maxHeightPx: number;
  bridgeTopViewportY: number;
  bridgeBottomViewportY: number;
}

/**
 * Computes a guaranteed-safe screen placement for non-blocking mid-battle speech banners
 * (wave shifts & boss phase changes) so they NEVER cover the Hero, Enemies, or Battle Lanes.
 */
export function computeWaveBannerPlacement(
  viewportW: number,
  viewportH: number
): WaveBannerPlacement {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(480, viewportH);
  const topBarH = safeW < 640 ? 52 : 52;
  const bottomDockH = safeW < 768 ? 48 : 50;
  const canvasH = Math.max(220, safeH - topBarH - bottomDockH);

  const viewTop = 74;
  const viewHeight = 790;
  const baseScale = Math.min(safeW / BALANCE.LOGICAL_WIDTH, canvasH / viewHeight);
  const logicalViewHeight = Math.max(viewHeight, canvasH / baseScale);
  const laneOffsetY = (logicalViewHeight - viewHeight) * 0.45 - viewTop;

  const bridgeTopViewportY = topBarH + (BALANCE.BATTLE_LANE_TOP + laneOffsetY) * baseScale;
  const bridgeBottomViewportY = topBarH + (BALANCE.BATTLE_LANE_BOTTOM + laneOffsetY) * baseScale;
  const chamberRightViewportX = safeW / 2 + (584 - BALANCE.LOGICAL_WIDTH / 2) * baseScale;

  const rightFlankWidth = Math.max(0, safeW - chamberRightViewportX - 18);
  const lowerAreaHeight = Math.max(0, safeH - bottomDockH - (bridgeBottomViewportY + 12) - 8);
  const skyHeadroom = Math.max(0, bridgeTopViewportY - topBarH - 8);

  if (rightFlankWidth >= 230 && lowerAreaHeight >= 86) {
    return {
      zone: 'below_portal_right',
      topPx: Math.round(bridgeBottomViewportY + 12),
      rightPx: 12,
      widthPx: Math.min(390, Math.floor(rightFlankWidth)),
      maxHeightPx: Math.min(130, Math.floor(lowerAreaHeight)),
      bridgeTopViewportY,
      bridgeBottomViewportY,
    };
  }

  if (skyHeadroom >= 78) {
    return {
      zone: 'above_bridge_sky',
      topPx: topBarH + 4,
      rightPx: null,
      widthPx: Math.min(420, Math.floor(safeW - 16)),
      maxHeightPx: Math.floor(skyHeadroom - 2),
      bridgeTopViewportY,
      bridgeBottomViewportY,
    };
  }

  return {
    zone: 'below_bridge_center',
    topPx: Math.round(bridgeBottomViewportY + 10),
    rightPx: null,
    widthPx: Math.min(460, Math.floor(safeW - 20)),
    maxHeightPx: Math.max(76, Math.floor(lowerAreaHeight)),
    bridgeTopViewportY,
    bridgeBottomViewportY,
  };
}

