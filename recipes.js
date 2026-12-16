'use strict';
/*
 * Recetario para el planificador semanal (comida y cena, plato Harvard).
 * Ideas recogidas de menús semanales tipo plato de Harvard publicados en prensa y webs de cocina
 * (que.es, Directo al Paladar, Consumer); recetas, cantidades y pasos escritos para esta app.
 *
 * Cada receta:
 *   id, name, slots: ['COM'] | ['CEN'] | ['COM','CEN']
 *   time: minutos totales · level: 1 fácil, 2 media
 *   groups: grupos del menú ideal que cubre (los de plan.js)
 *   ing: [nombre, cantidad por ración de adulto, unidad, sección]  (cantidad 0 = al gusto)
 *   steps: pasos · baby: cómo adaptarla para el bebé · tip: opcional
 *   red: lleva carne roja (microbiota: como mucho una vez por semana) · micro: consejo de microbiota propio
 * En la cena, como pide la nutricionista: huevo o pescado y, de hidrato, patata, boniato o pan integral.
 */

const SHOP_SECTIONS = [
  { key: 'fruta', label: '🥬 Frutería' },
  { key: 'pesc', label: '🐟 Pescadería' },
  { key: 'carn', label: '🍗 Carnicería' },
  { key: 'lact', label: '🥚 Huevos y lácteos' },
  { key: 'cons', label: '🥫 Legumbres y conservas' },
  { key: 'pan', label: '🍞 Pan, pasta y cereales' },
  { key: 'cong', label: '🧊 Congelados' },
  { key: 'desp', label: '🧂 Despensa (comprueba que tienes)' }
];

const TIME_BUCKETS = [
  { max: 5, label: "≤5'" },
  { max: 10, label: "≤10'" },
  { max: 20, label: "≤20'" },
  { max: 30, label: "≤30'" },
  { max: 999, label: "+30'" }
];

const BABY_RULES = [
  'Separa su ración antes de echar sal o especias picantes.',
  'Chafa, desmenuza o corta en tiras blandas según lo que ya mastique.',
  'Huevo siempre bien cuajado; pescado y carne bien hechos y sin espinas.',
  'Nada de pez espada, atún rojo, tiburón (cazón) ni lucio (AESAN, hasta los 10 años).',
  'Frutos secos solo molidos o en crema; nada entero.',
  'Espinacas o acelgas: como mucho una ración al día.',
  'Embutidos, conservas saladas y boquerones en vinagre: mejor no.'
];

const RECIPES = [
  // ───────────── ≤ 5 minutos: montar con bases ya hechas ─────────────
  {
    id: 'ens-garbanzos-atun', name: 'Ensalada de garbanzos con atún, tomate y pepino', slots: ['COM'], time: 5, level: 1,
    groups: ['LEGUMBRE', 'PESCADO', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Atún al natural (lata)', 1, 'ud', 'cons'], ['Tomate', 1, 'ud', 'fruta'],
      ['Pepino', 0.5, 'ud', 'fruta'], ['Pimiento verde', 0.25, 'ud', 'fruta'], ['Pan integral', 40, 'g', 'pan'],
      ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Vinagre', 0, '', 'desp']],
    steps: ['Escurre y lava los garbanzos bajo el grifo.', 'Trocea tomate, pepino y pimiento.',
      'Mezcla con los garbanzos y el atún escurrido.', 'Aliña con aceite, vinagre y una pizca de sal. Acompaña con pan integral.'],
    baby: 'Chafa unos garbanzos con tomate pelado y un poco de aceite. Atún en lata, como mucho una vez por semana: mejor dale solo garbanzos.'
  },
  {
    id: 'bowl-lentejas-arroz', name: 'Bowl de lentejas con arroz integral y verduras', slots: ['COM'], time: 5, level: 1,
    groups: ['LEGUMBRE', 'CHO', 'VERDURA'],
    ing: [['Lentejas cocidas (bote)', 130, 'g', 'cons'], ['Vasito de arroz integral', 1, 'ud', 'pan'],
      ['Verdura micro 3 vegetales', 0.5, 'bolsa', 'cong'], ['Tomates cherry', 6, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp'],
      ['Comino', 0, '', 'desp']],
    steps: ['Calienta la bolsa de verdura y el vasito de arroz en el microondas (lo que diga el envase).',
      'Lava las lentejas y caliéntalas 1 minuto con un chorrito de agua.', 'Monta el bowl: mitad verdura, un cuarto arroz, un cuarto lentejas, y los cherry partidos.',
      'Aceite en crudo y una pizca de comino.'],
    baby: 'Chafa lentejas y arroz juntos con la verdura; sin sal.'
  },
  {
    id: 'ens-pimiento-sardinillas', name: 'Ensalada de pimiento rojo con patata y sardinillas', slots: ['CEN'], time: 5, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'], nutri: true,
    ing: [['Pimiento rojo asado (bote)', 100, 'g', 'cons'], ['Patata cocida envasada', 150, 'g', 'fruta'],
      ['Sardinillas en aceite de oliva (lata)', 1, 'ud', 'cons'], ['Cebolleta', 0.25, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Corta la patata en rodajas (si es cruda: 6–8 min al microondas tapada con un poco de agua).',
      'Pon encima el pimiento en tiras y la cebolleta muy picada.', 'Corona con las sardinillas y un hilo de su aceite.'],
    baby: 'Patata y pimiento chafados. Las sardinillas en lata llevan sal: mejor dale pescado blanco cocido o sardina fresca sin espinas.',
    tip: 'Cena que recomienda tu nutricionista.'
  },
  {
    id: 'ens-pimiento-boquerones', name: 'Ensalada de pimiento rojo con patata y boquerones', slots: ['CEN'], time: 10, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'], nutri: true,
    ing: [['Pimiento rojo asado (bote)', 100, 'g', 'cons'], ['Patata', 170, 'g', 'fruta'], ['Boquerones limpios', 120, 'g', 'pesc'],
      ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cuece la patata en rodajas al microondas, tapada, 7 min.',
      'Haz los boquerones a la plancha 1–2 min por lado, con ajo y perejil.', 'Monta patata, pimiento en tiras y boquerones encima; aceite en crudo.'],
    baby: 'Boquerones a la plancha bien hechos, sin espinas y desmenuzados con la patata. Nunca en vinagre.',
    tip: 'Cena que recomienda tu nutricionista.'
  },
  {
    id: 'crema-huevo-duro', name: 'Crema de verduras con 2 huevos duros y pan integral', slots: ['CEN'], time: 12, level: 1,
    groups: ['VERDURA', 'HUEVO', 'CHO'], nutri: true,
    ing: [['Crema de verduras (brik)', 300, 'ml', 'cons'], ['Huevos', 2, 'ud', 'lact'], ['Pan integral', 40, 'g', 'pan']],
    steps: ['Cuece los huevos 10 min desde que hierva el agua; enfríalos en agua fría.', 'Calienta la crema.',
      'Sirve la crema con los huevos picados por encima y el pan integral aparte.'],
    baby: 'La crema de brik lleva sal: dale poca, o tritura verdura cocida sin sal. Yema y clara bien cocidas, chafadas.',
    tip: 'Cena que recomienda tu nutricionista. Cuece huevos de más: aguantan 4–5 días en la nevera.'
  },
  {
    id: 'ens-lentejas-sardinillas', name: 'Ensalada de lentejas con sardinillas y pimiento', slots: ['COM'], time: 5, level: 1,
    groups: ['LEGUMBRE', 'PESCADO', 'VERDURA', 'CHO'],
    ing: [['Lentejas cocidas (bote)', 120, 'g', 'cons'], ['Sardinillas en aceite de oliva (lata)', 1, 'ud', 'cons'],
      ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Cebolleta', 0.25, 'ud', 'fruta'], ['Tomate', 1, 'ud', 'fruta'], ['Pan integral', 40, 'g', 'pan'],
      ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Vinagre', 0, '', 'desp']],
    steps: ['Lava y escurre las lentejas.', 'Pica pimiento, cebolleta y tomate en dados pequeños.',
      'Mezcla todo, pon las sardinillas encima y aliña.'],
    baby: 'Lentejas chafadas con tomate pelado y aceite. Sardina fresca cocida en lugar de la de lata.'
  },
  {
    id: 'wrap-pollo-aguacate', name: 'Wrap integral de pollo, aguacate y lechuga', slots: ['COM'], time: 10, level: 1,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Pechuga de pollo en filetes', 120, 'g', 'carn'], ['Tortillas de trigo integral', 2, 'ud', 'pan'], ['Aguacate', 0.5, 'ud', 'fruta'],
      ['Lechuga', 0.25, 'ud', 'fruta'], ['Tomate', 1, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Haz el pollo a la plancha 3–4 min por lado y córtalo en tiras.', 'Ralla la zanahoria y corta lechuga y tomate.',
      'Chafa el aguacate sobre la tortilla, añade verdura y pollo, y enrolla.'],
    baby: 'Tiras de pollo blandas, aguacate en trozos y tomate pelado. Tortilla en trocitos.'
  },

  // ───────────── ≤ 10 minutos ─────────────
  {
    id: 'francesa-judias', name: 'Tortilla francesa con judías verdes y patata', slots: ['CEN'], time: 10, level: 1,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Judías verdes (bolsa microondas)', 0.5, 'bolsa', 'cong'], ['Patata', 150, 'g', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en dados al microondas, tapada con un poco de agua, 6–7 min. Judías en su bolsa a la vez o después.',
      'Saltea judías y patata 2 min con un ajo laminado.', 'Bate los huevos y cuaja la francesa en la sartén.'],
    baby: 'Tortilla bien cuajada en tiras; judías muy tiernas y patata chafada.'
  },
  {
    id: 'revuelto-gambas-champi', name: 'Revuelto de gambas y champiñones con pan integral', slots: ['CEN'], time: 10, level: 1,
    groups: ['HUEVO', 'PESCADO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Gambas peladas', 80, 'g', 'cong'], ['Champiñones laminados', 150, 'g', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Pan integral', 40, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Ensalada verde (bolsa)', 0.25, 'bolsa', 'fruta']],
    steps: ['Saltea el ajo y los champiñones a fuego fuerte 4 min.', 'Añade las gambas y 1 min más.',
      'Echa los huevos batidos, baja el fuego y remueve hasta que cuajen.', 'Con ensalada verde y pan integral.'],
    baby: 'Revuelto bien hecho, gambas picadas muy finas (si ya ha probado marisco sin reacción).'
  },
  {
    id: 'salmon-plancha-boniato', name: 'Salmón a la plancha con verduras y boniato', slots: ['CEN', 'COM'], time: 12, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Salmón (lomo)', 130, 'g', 'pesc'], ['Boniato', 150, 'g', 'fruta'], ['Verdura micro 3 vegetales', 0.5, 'bolsa', 'cong'],
      ['Limón', 0.25, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pincha el boniato y hazlo al microondas 7–8 min (o en dados, tapado, 6 min).', 'Calienta la verdura en su bolsa.',
      'Plancha el salmón por la piel 4 min y 1–2 min por el otro lado.', 'Limón y aceite en crudo.'],
    baby: 'Salmón desmigado sin espinas y boniato chafado: le va muy bien.'
  },
  {
    id: 'merluza-plancha-patata', name: 'Merluza a la plancha con ensalada y patata cocida', slots: ['CEN', 'COM'], time: 10, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Merluza (lomos)', 150, 'g', 'pesc'], ['Patata', 150, 'g', 'fruta'], ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'],
      ['Tomate', 1, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en rodajas al microondas, tapada, 7 min.', 'Merluza a la plancha 3 min por lado.',
      'Por encima, un majado de ajo, perejil y aceite.', 'Con la ensalada y el tomate.'],
    baby: 'Merluza desmigada con patata y un chorrito de aceite: clásico.'
  },
  {
    id: 'tofu-wok-arroz', name: 'Salteado de tofu con verduras y arroz integral', slots: ['COM'], time: 10, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Tofu firme', 120, 'g', 'lact'], ['Verduras para wok (congeladas)', 200, 'g', 'cong'], ['Vasito de arroz integral', 1, 'ud', 'pan'],
      ['Salsa de soja baja en sal', 0, '', 'desp'], ['Jengibre', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Seca el tofu con papel y córtalo en dados.', 'Dóralo en sartén muy caliente 4 min.',
      'Añade las verduras congeladas y saltea 5 min.', 'Un chorrito de soja y jengibre; con el arroz calentado.'],
    baby: 'Separa su ración antes de la soja (lleva mucha sal). Tofu en dados blandos.'
  },
  {
    id: 'garbanzos-espinacas-huevo', name: 'Garbanzos salteados con espinacas y huevo', slots: ['COM'], time: 10, level: 1,
    groups: ['LEGUMBRE', 'HUEVO', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Espinacas frescas', 100, 'g', 'fruta'], ['Huevos', 1, 'ud', 'lact'],
      ['Ajo', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'], ['Comino', 0, '', 'desp'], ['Pan integral', 40, 'g', 'pan'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Dora el ajo, añade las espinacas y deja que se reduzcan.', 'Añade los garbanzos lavados, pimentón y comino; 3 min.',
      'Haz un hueco, casca el huevo, tapa y deja que cuaje (o revuélvelo).'],
    baby: 'Huevo bien cuajado. Garbanzos chafados. Espinacas: no le des más ese día.'
  },
  {
    id: 'quesadilla-alubias', name: 'Quesadilla integral de alubias, pimiento y queso', slots: ['COM'], time: 10, level: 1,
    groups: ['LEGUMBRE', 'LACTEO', 'VERDURA', 'CHO'],
    ing: [['Alubias rojas cocidas (bote)', 100, 'g', 'cons'], ['Tortillas de trigo integral', 2, 'ud', 'pan'], ['Pimiento rojo', 0.25, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Queso rallado', 25, 'g', 'lact'], ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'],
      ['Comino', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha cebolla y pimiento picados 4 min.', 'Añade las alubias lavadas y chafa la mitad con el tenedor; comino.',
      'Rellena una tortilla, queso por encima, tapa con otra y dora 2 min por lado.', 'Con ensalada.'],
    baby: 'Relleno chafado y en trocitos; poco queso (lleva sal).'
  },
  {
    id: 'quinoa-pollo-aguacate', name: 'Ensalada templada de quinoa, pollo y aguacate', slots: ['COM'], time: 10, level: 1,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Vasito de quinoa', 1, 'ud', 'pan'], ['Pechuga de pollo en filetes', 120, 'g', 'carn'], ['Aguacate', 0.5, 'ud', 'fruta'],
      ['Tomates cherry', 6, 'ud', 'fruta'], ['Canónigos o rúcula', 0.5, 'bolsa', 'fruta'], ['Limón', 0.25, 'ud', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pollo a la plancha y en tiras.', 'Calienta la quinoa.', 'Monta: hojas, quinoa, pollo, aguacate y cherry.',
      'Aliña con limón y aceite.'],
    baby: 'Pollo desmenuzado con quinoa y aguacate chafado. Cherry siempre en cuartos.'
  },
  {
    id: 'huevos-pisto-patata', name: 'Huevos a la plancha con pisto y patata', slots: ['CEN'], time: 10, level: 1,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Pisto (bote o brik)', 150, 'g', 'cons'], ['Patata', 150, 'g', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en dados al microondas, tapada, 7 min; dórala 2 min en la sartén.', 'Calienta el pisto.',
      'Huevos a la plancha con una gota de aceite y tapa.'],
    baby: 'El pisto de bote lleva sal: poca cantidad. Huevo con la yema bien hecha.'
  },
  {
    id: 'ens-patata-bonito', name: 'Ensalada de patata, bonito y huevo', slots: ['CEN', 'COM'], time: 12, level: 1,
    groups: ['PESCADO', 'HUEVO', 'VERDURA', 'CHO'],
    ing: [['Patata', 170, 'g', 'fruta'], ['Bonito del norte (lata)', 0.5, 'ud', 'cons'], ['Huevos', 1, 'ud', 'lact'],
      ['Tomate', 1, 'ud', 'fruta'], ['Cebolleta', 0.25, 'ud', 'fruta'], ['Pimiento verde', 0.25, 'ud', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Vinagre', 0, '', 'desp']],
    steps: ['Cuece la patata en dados (microondas 7 min) y el huevo 10 min.', 'Pica tomate, cebolleta y pimiento.',
      'Mezcla todo con el bonito y aliña.'],
    baby: 'Patata y huevo chafados. Bonito de lata solo de vez en cuando (sal).'
  },

  // ───────────── ≤ 20 minutos ─────────────
  {
    id: 'pasta-atun-calabacin', name: 'Pasta integral con atún, tomate y calabacín', slots: ['COM'], time: 15, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Pasta integral', 70, 'g', 'pan'], ['Atún al natural (lata)', 1, 'ud', 'cons'], ['Calabacín', 0.5, 'ud', 'fruta'],
      ['Tomate triturado', 100, 'g', 'cons'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Orégano', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pon la pasta a cocer.', 'Mientras, pocha cebolla y calabacín en dados 5 min.',
      'Añade el tomate y deja 5 min; al final el atún y orégano.', 'Mezcla con la pasta escurrida.'],
    baby: 'Pasta pequeña o cortada, con la salsa antes del atún (o con muy poco).'
  },
  {
    id: 'pollo-limon-brocoli', name: 'Pollo al limón con brócoli y arroz integral', slots: ['COM'], time: 20, level: 1,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Pechuga de pollo', 130, 'g', 'carn'], ['Brócoli', 150, 'g', 'fruta'], ['Vasito de arroz integral', 1, 'ud', 'pan'],
      ['Limón', 0.5, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Brócoli en ramilletes al vapor o microondas con un poco de agua, 5 min.', 'Pollo en dados dorado con ajo 6–7 min.',
      'Añade el zumo de limón y un poco de ralladura; 1 min.', 'Sirve con el arroz caliente.'],
    baby: 'Pollo bien hecho en tiras finas, brócoli muy tierno en ramilletes que pueda coger.'
  },
  {
    id: 'lentejas-rojas-expres', name: 'Lentejas rojas exprés con verduras', slots: ['COM'], time: 20, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Lentejas rojas (secas)', 70, 'g', 'cons'], ['Zanahoria', 1, 'ud', 'fruta'], ['Cebolla', 0.5, 'ud', 'fruta'],
      ['Tomate triturado', 80, 'g', 'cons'], ['Espinacas frescas', 50, 'g', 'fruta'], ['Comino', 0, '', 'desp'],
      ['Cúrcuma', 0, '', 'desp'], ['Pan integral', 40, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha cebolla y zanahoria picadas 5 min con comino y cúrcuma.', 'Añade lentejas lavadas, tomate y agua que cubra el doble.',
      'Cuece 12–15 min hasta que se deshagan.', 'Al final, las espinacas 1 min. Con pan integral.'],
    baby: 'Perfecta tal cual, sin sal: queda como un puré.'
  },
  {
    id: 'shakshuka', name: 'Shakshuka: huevos en salsa de tomate y pimiento', slots: ['CEN'], time: 20, level: 1,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Tomate triturado', 150, 'g', 'cons'], ['Pimiento rojo', 0.5, 'ud', 'fruta'],
      ['Cebolla', 0.5, 'ud', 'fruta'], ['Comino', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'], ['Pan integral', 40, 'g', 'pan'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha cebolla y pimiento en tiras 8 min.', 'Añade tomate, comino y pimentón; 5 min.',
      'Haz huecos, casca los huevos, tapa y cuaja 5–6 min.', 'Con pan integral para mojar.'],
    baby: 'Su huevo más rato, con la yema cuajada; salsa sin picante.'
  },
  {
    id: 'dorada-papillote', name: 'Dorada en papillote al microondas con patata', slots: ['CEN', 'COM'], time: 15, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Dorada en filetes', 150, 'g', 'pesc'], ['Patata', 150, 'g', 'fruta'], ['Calabacín', 0.5, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Limón', 0.25, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en rodajas finas al microondas, tapada, 5 min.', 'En un recipiente con tapa: patata, calabacín y cebolla finos, el pescado encima, limón y aceite.',
      'Microondas tapado 4–5 min a máxima potencia.', 'Reposa 1 min y sirve con su jugo.'],
    baby: 'Desmiga la dorada con mucho cuidado de las espinas.'
  },
  {
    id: 'tacos-alubias', name: 'Tacos de alubias negras con aguacate y verduras', slots: ['COM'], time: 15, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Alubias negras cocidas (bote)', 120, 'g', 'cons'], ['Tortillas de maíz', 3, 'ud', 'pan'], ['Aguacate', 0.5, 'ud', 'fruta'],
      ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Cebolla morada', 0.25, 'ud', 'fruta'], ['Lombarda rallada', 50, 'g', 'fruta'],
      ['Lima o limón', 0.25, 'ud', 'fruta'], ['Comino', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Saltea cebolla y pimiento 5 min, añade alubias lavadas y comino; 3 min.', 'Calienta las tortillas en sartén seca.',
      'Rellena con alubias, lombarda y aguacate. Unas gotas de lima.'],
    baby: 'Alubias chafadas con aguacate: le encanta untado en trocitos de tortilla.'
  },
  {
    id: 'bacalao-pisto', name: 'Bacalao con pisto y patata', slots: ['CEN', 'COM'], time: 20, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Bacalao desalado (lomos)', 150, 'g', 'cong'], ['Pisto (bote o brik)', 150, 'g', 'cons'], ['Patata', 150, 'g', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en rodajas al microondas, tapada, 7 min.', 'Calienta el pisto en una sartén amplia.',
      'Pon el bacalao encima, tapa y cuece 6–8 min a fuego suave.', 'Sirve sobre la patata.'],
    baby: 'Aunque esté desalado, el bacalao conserva sal: ración pequeña o merluza para él.'
  },
  {
    id: 'pavo-mostaza', name: 'Solomillo de pavo a la mostaza con judías verdes y quinoa', slots: ['COM'], time: 20, level: 2,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Solomillo de pavo', 130, 'g', 'carn'], ['Judías verdes (bolsa microondas)', 0.5, 'bolsa', 'cong'], ['Vasito de quinoa', 1, 'ud', 'pan'],
      ['Mostaza', 0, '', 'desp'], ['Leche', 50, 'ml', 'lact'], ['Romero', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Corta el solomillo en medallones y dóralos 2 min por lado.', 'Añade 1 cucharadita de mostaza por ración, la leche y romero; 5 min a fuego suave.',
      'Judías y quinoa al microondas.', 'Sirve con la salsa por encima.'],
    baby: 'Separa su pavo antes de la mostaza; en tiras finas y muy tierno.'
  },
  {
    id: 'fideos-arroz-tofu', name: 'Fideos de arroz con tofu, pimiento y brotes', slots: ['COM'], time: 15, level: 2,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Noodles de arroz', 60, 'g', 'pan'], ['Tofu firme', 120, 'g', 'lact'], ['Pimiento rojo', 0.5, 'ud', 'fruta'],
      ['Zanahoria', 1, 'ud', 'fruta'], ['Cebolleta', 0.5, 'ud', 'fruta'], ['Brotes de soja', 50, 'g', 'fruta'],
      ['Salsa de soja baja en sal', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Hidrata los noodles en agua caliente lo que diga el paquete.', 'Dora el tofu en dados.',
      'Saltea pimiento, zanahoria y cebolleta en tiras 4 min; añade brotes.', 'Junta todo con los noodles y un chorrito de soja.'],
    baby: 'Su ración sin soja; noodles cortados cortos.'
  },
  {
    id: 'chow-mein-pollo', name: 'Chow mein de pollo y verduras con noodles integrales', slots: ['COM'], time: 20, level: 2,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Noodles integrales', 70, 'g', 'pan'], ['Pechuga de pollo', 120, 'g', 'carn'], ['Repollo o col china', 100, 'g', 'fruta'],
      ['Zanahoria', 1, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Jengibre', 0, '', 'desp'], ['Salsa de soja baja en sal', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cuece los noodles y escúrrelos.', 'Saltea el pollo en tiras 5 min y sácalo.',
      'Saltea cebolla, zanahoria y col en tiras finas 4 min, con jengibre.', 'Vuelve a poner pollo y noodles, soja y 1 min más.'],
    baby: 'Su ración antes de la soja, con la col muy hecha.'
  },
  {
    id: 'tortilla-calabacin', name: 'Tortilla de calabacín y cebolla con ensalada', slots: ['CEN'], time: 20, level: 2,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Calabacín', 0.5, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'], ['Pan integral', 40, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha cebolla y calabacín en dados 10 min a fuego medio.', 'Mezcla con los huevos batidos.',
      'Cuaja en la sartén 3 min, da la vuelta con un plato y 2 min más.', 'Con ensalada y pan integral.'],
    baby: 'Su trozo bien cuajado por dentro, en tiras.'
  },
  {
    id: 'boniato-lentejas-calabacin', name: 'Salteado de boniato, lentejas y calabacín', slots: ['COM'], time: 20, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Boniato', 150, 'g', 'fruta'], ['Lentejas cocidas (bote)', 120, 'g', 'cons'], ['Calabacín', 0.5, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Pimentón dulce', 0, '', 'desp'], ['Comino', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Boniato en dados al microondas, tapado, 5 min.', 'Dóralo en la sartén con la cebolla 5 min.',
      'Añade calabacín en dados, 4 min; luego lentejas lavadas, pimentón y comino, 2 min.'],
    baby: 'Todo blandito: chafado o en dados que pueda coger.'
  },
  {
    id: 'crema-calabaza-garbanzos', name: 'Crema de calabaza con garbanzos tostados y pan integral', slots: ['COM'], time: 25, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Calabaza en dados', 250, 'g', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Garbanzos cocidos (bote)', 100, 'g', 'cons'], ['Pan integral', 40, 'g', 'pan'], ['Pimentón dulce', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha la cebolla, añade calabaza y zanahoria y cubre justo de agua.', 'Cuece 15 min y tritura.',
      'Mientras, dora los garbanzos secos en sartén con pimentón 5 min.', 'Sirve la crema con los garbanzos encima.'],
    baby: 'La crema sin sal; garbanzos chafados dentro, no tostados enteros.'
  },

  // ───────────── ≤ 30 minutos ─────────────
  {
    id: 'salmon-horno-brocoli', name: 'Salmón al horno con brócoli y patata', slots: ['CEN', 'COM'], time: 30, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Salmón (lomo)', 130, 'g', 'pesc'], ['Brócoli', 150, 'g', 'fruta'], ['Patata', 150, 'g', 'fruta'],
      ['Limón', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Eneldo o perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Horno a 200 °C. Patata en gajos finos con aceite: 15 min.', 'Añade el brócoli en ramilletes y el salmón con ajo y eneldo.',
      '12 min más.', 'Limón al servir.'],
    baby: 'Salmón desmigado y brócoli tierno: dale la parte de dentro del ramillete.'
  },
  {
    id: 'merluza-ajada', name: 'Merluza al horno con ajada y patatas panadera', slots: ['CEN', 'COM'], time: 30, level: 2,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Merluza (lomos)', 150, 'g', 'pesc'], ['Patata', 170, 'g', 'fruta'], ['Cebolla', 0.5, 'ud', 'fruta'], ['Pimiento verde', 0.5, 'ud', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'], ['Limón', 0.25, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata, cebolla y pimiento finos al microondas 8 min tapados (así el horno es más corto).',
      'A la bandeja con aceite, horno 200 °C 10 min.', 'Merluza encima, 8–10 min.',
      'Ajada: dora 2 ajos laminados en aceite, fuera del fuego pimentón, y por encima con unas gotas de limón.'],
    baby: 'Su merluza y patata antes de la ajada.'
  },
  {
    id: 'curry-garbanzos', name: 'Curry suave de garbanzos y verduras con arroz integral', slots: ['COM'], time: 30, level: 2,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Coliflor', 120, 'g', 'fruta'], ['Espinacas frescas', 50, 'g', 'fruta'],
      ['Cebolla', 0.5, 'ud', 'fruta'], ['Tomate triturado', 80, 'g', 'cons'], ['Leche de coco ligera', 60, 'ml', 'cons'],
      ['Curry suave', 0, '', 'desp'], ['Vasito de arroz integral', 1, 'ud', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha la cebolla 5 min con 1 cucharadita de curry.', 'Añade coliflor en ramilletes pequeños y tomate; 10 min tapado.',
      'Añade garbanzos y leche de coco; 8 min.', 'Espinacas al final. Con arroz.'],
    baby: 'Curry suave sin picante: está bien. Chafa los garbanzos.'
  },
  {
    id: 'bolonesa-lentejas', name: 'Pasta integral con boloñesa de lentejas', slots: ['COM'], time: 30, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Pasta integral', 70, 'g', 'pan'], ['Lentejas cocidas (bote)', 100, 'g', 'cons'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Apio', 0.5, 'rama', 'fruta'], ['Tomate triturado', 150, 'g', 'cons'], ['Orégano', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pica muy fino cebolla, zanahoria y apio; pocha 10 min.', 'Añade tomate y orégano; 10 min.',
      'Añade lentejas y chafa un poco; 5 min.', 'Mezcla con la pasta cocida.'],
    baby: 'Ideal: pasta pequeña con la salsa sin sal.'
  },
  {
    id: 'frittata', name: 'Frittata de verduras y patata al horno', slots: ['CEN'], time: 30, level: 1,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Patata', 100, 'g', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Calabacín', 0.25, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Tomates cherry', 4, 'ud', 'fruta'], ['Queso rallado', 15, 'g', 'lact'],
      ['Ensalada verde (bolsa)', 0.25, 'bolsa', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Horno a 190 °C. Patata en dados finos al microondas 5 min.', 'Saltea cebolla, pimiento y calabacín 5 min.',
      'En una fuente: verduras y patata, huevos batidos por encima, cherry y queso.', 'Hornea 15–18 min hasta que cuaje.'],
    baby: 'Se corta en tiras perfectas para que coma solo. Cherry en cuartos.',
    tip: 'Sobra bien: vale como comida del día siguiente.'
  },
  {
    id: 'trucha-horno', name: 'Trucha al horno con tomate y patatas', slots: ['CEN', 'COM'], time: 30, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Trucha limpia', 1, 'ud', 'pesc'], ['Patata', 150, 'g', 'fruta'], ['Tomate', 1, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Limón', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Ensalada verde (bolsa)', 0.25, 'bolsa', 'fruta']],
    steps: ['Horno a 200 °C. Patata y cebolla en rodajas finas con aceite: 12 min.',
      'Pon la trucha encima con rodajas de tomate, ajo y limón.', '15 min más.', 'Con ensalada.'],
    baby: 'Trucha sin espinas (las tiene finas: revísala bien).'
  },
  {
    id: 'magro-ajillo', name: 'Magro de cerdo al ajillo con brócoli y arroz integral', slots: ['COM'], time: 25, level: 1, red: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Magro o lomo de cerdo en dados', 130, 'g', 'carn'], ['Brócoli', 150, 'g', 'fruta'], ['Vasito de arroz integral', 1, 'ud', 'pan'],
      ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Dora la carne a fuego fuerte 6–8 min.', 'Añade ajo laminado y perejil, 1 min, y un chorrito de agua para la salsa.',
      'Brócoli al microondas 5 min y arroz calentado.'],
    baby: 'Carne en trocitos muy pequeños o picada; brócoli tierno.'
  },
  {
    id: 'hamburguesa-ternera', name: 'Hamburguesa casera de ternera con ensalada y patata asada', slots: ['COM'], time: 25, level: 1, red: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Carne picada de ternera', 120, 'g', 'carn'], ['Patata', 150, 'g', 'fruta'], ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'],
      ['Tomate', 1, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en gajos al microondas 6 min y luego dorada en sartén o airfryer 10 min.',
      'Mezcla la carne con cebolla rallada, ajo y perejil; forma hamburguesas.', 'Plancha 3–4 min por lado.', 'Con ensalada y tomate.'],
    baby: 'Su hamburguesa pequeña y bien hecha por dentro, desmigada.'
  },
  {
    id: 'lubina-horno', name: 'Lubina al horno con verduras', slots: ['CEN', 'COM'], time: 30, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Lubina (filetes)', 150, 'g', 'pesc'], ['Patata', 120, 'g', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Calabacín', 0.25, 'ud', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Limón', 0.25, 'ud', 'fruta']],
    steps: ['Horno a 200 °C. Verduras y patata en tiras finas con aceite: 15 min.', 'Filetes encima, 8–10 min.', 'Limón al servir.'],
    baby: 'Lubina desmigada con las verduras chafadas.'
  },

  // ───────────── + 30 minutos: fin de semana o para dejar hecho ─────────────
  {
    id: 'pollo-horno-boniato', name: 'Pollo al horno con boniato, cebolla y manzana', slots: ['COM'], time: 50, level: 1,
    groups: ['CARNE', 'VERDURA', 'CHO', 'FRUTA'],
    ing: [['Contramuslos de pollo sin piel', 2, 'ud', 'carn'], ['Boniato', 150, 'g', 'fruta'], ['Cebolla', 0.5, 'ud', 'fruta'],
      ['Manzana', 0.5, 'ud', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Tomillo', 0, '', 'desp'], ['Ajo', 0, '', 'desp'],
      ['Ensalada verde (bolsa)', 0.25, 'bolsa', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Horno a 200 °C.', 'Bandeja con boniato, cebolla, pimiento y manzana en trozos, ajo, tomillo y aceite.',
      'Pollo encima y 40–45 min, dándole la vuelta a mitad.', 'Con ensalada.'],
    baby: 'Pollo desmigado (sin huesos) con boniato y manzana asada chafados.',
    tip: 'Haz doble bandeja: el pollo sobrante va a un wrap o ensalada.'
  },
  {
    id: 'albondigas-pavo', name: 'Albóndigas de pavo en salsa de tomate con arroz integral', slots: ['COM'], time: 40, level: 2,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Carne picada de pavo', 120, 'g', 'carn'], ['Huevos', 0.25, 'ud', 'lact'], ['Pan rallado integral', 10, 'g', 'pan'],
      ['Tomate triturado', 150, 'g', 'cons'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Arroz integral', 60, 'g', 'pan'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pon el arroz integral a cocer (25–30 min).', 'Mezcla la carne con huevo, pan rallado, ajo y perejil; forma bolitas.',
      'Dóralas y sácalas.', 'En la misma sartén pocha cebolla y zanahoria, añade tomate, vuelve a meter las albóndigas y 15 min tapado.'],
    baby: 'Albóndigas pequeñas, bien hechas y partidas. Muy buena para él.',
    tip: 'Congela la mitad: sale una comida exprés otro día.'
  },
  {
    id: 'lentejas-guisadas', name: 'Lentejas guisadas con verduras', slots: ['COM'], time: 45, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Lentejas pardinas (secas)', 70, 'g', 'cons'], ['Zanahoria', 1, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Pimiento verde', 0.25, 'ud', 'fruta'], ['Tomate', 0.5, 'ud', 'fruta'], ['Patata', 60, 'g', 'fruta'], ['Ajo', 0, '', 'desp'],
      ['Laurel', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Sofríe cebolla, pimiento, ajo y zanahoria picados 8 min; añade tomate rallado y pimentón.',
      'Añade lentejas lavadas, patata en cachelos, laurel y agua que cubra dos dedos.',
      'Cuece 35–40 min a fuego suave (12 min en olla exprés).'],
    baby: 'Sin sal y pasado por el pasapurés o chafado.',
    tip: 'Haz el doble y congela en raciones.'
  },
  {
    id: 'garbanzos-bacalao', name: 'Potaje de garbanzos con bacalao y espinacas', slots: ['COM'], time: 35, level: 2,
    groups: ['LEGUMBRE', 'PESCADO', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Bacalao desalado (migas)', 70, 'g', 'cong'], ['Espinacas frescas', 80, 'g', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Tomate', 0.5, 'ud', 'fruta'], ['Huevos', 0.5, 'ud', 'lact'], ['Ajo', 0, '', 'desp'],
      ['Pimentón dulce', 0, '', 'desp'], ['Pan integral', 30, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cuece un huevo 10 min.', 'Sofríe cebolla y ajo, añade tomate rallado y pimentón.',
      'Añade garbanzos lavados y agua o caldo que cubra; 10 min.', 'Mete bacalao y espinacas, 5 min, y el huevo picado por encima.'],
    baby: 'Ración pequeña de bacalao (sal) o sin él; garbanzos chafados con su caldo.'
  },
  {
    id: 'estofado-ternera', name: 'Estofado de ternera con verduras y patata', slots: ['COM'], time: 75, level: 2, red: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Ternera para guisar', 120, 'g', 'carn'], ['Patata', 120, 'g', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Cebolla', 0.5, 'ud', 'fruta'], ['Guisantes', 40, 'g', 'cong'], ['Tomate triturado', 60, 'g', 'cons'], ['Laurel', 0, '', 'desp'],
      ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Dora la carne en tandas y sácala.', 'Sofríe cebolla, ajo y zanahoria 10 min; añade tomate.',
      'Vuelve la carne, laurel y agua que cubra: 60 min a fuego suave (20–25 en olla exprés).', 'Añade patata y guisantes los últimos 20 min (5 en exprés).'],
    baby: 'Carne deshilachada muy tierna con patata y verdura chafadas.',
    tip: 'Mejor de un día para otro: ideal para el domingo.'
  },
  {
    id: 'alubias-verduras', name: 'Alubias blancas estofadas con verduras', slots: ['COM'], time: 30, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Alubias blancas cocidas (bote)', 130, 'g', 'cons'], ['Calabaza en dados', 100, 'g', 'fruta'], ['Puerro', 0.5, 'ud', 'fruta'],
      ['Zanahoria', 1, 'ud', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Pan integral', 30, 'g', 'pan'],
      ['Pimentón dulce', 0, '', 'desp'], ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Sofríe puerro, ajo, zanahoria y pimiento 8 min.', 'Añade calabaza, pimentón y agua o caldo; 12 min.',
      'Añade las alubias lavadas y chafa unas pocas para espesar; 5 min.'],
    baby: 'Sin sal y chafado.'
  },
  {
    id: 'arroz-sepia-verduras', name: 'Arroz integral con sepia y verduras', slots: ['COM'], time: 45, level: 2,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Arroz integral', 70, 'g', 'pan'], ['Sepia limpia en dados', 120, 'g', 'cong'], ['Pimiento rojo', 0.25, 'ud', 'fruta'],
      ['Judías verdes planas', 60, 'g', 'fruta'], ['Tomate triturado', 50, 'g', 'cons'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Pimentón dulce', 0, '', 'desp'], ['Ajo', 0, '', 'desp'], ['Caldo de pescado', 250, 'ml', 'cons'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Dora la sepia 5 min y sácala.', 'Sofríe cebolla, pimiento, ajo y judías; añade tomate y pimentón.',
      'Añade el arroz, la sepia y el caldo caliente (3 veces el volumen de arroz).', '30–35 min a fuego medio hasta que esté tierno.'],
    baby: 'Arroz con verduras chafado; la sepia muy picada o fuera (es dura para él).'
  },
  {
    id: 'pizza-integral-verduras', name: 'Pizza integral casera de verduras, atún y mozzarella', slots: ['COM'], time: 30, level: 1,
    groups: ['PESCADO', 'LACTEO', 'VERDURA', 'CHO'],
    ing: [['Base de pizza integral', 0.5, 'ud', 'pan'], ['Tomate triturado', 50, 'g', 'cons'], ['Mozzarella fresca', 50, 'g', 'lact'],
      ['Atún al natural (lata)', 0.5, 'ud', 'cons'], ['Champiñones laminados', 60, 'g', 'fruta'], ['Pimiento verde', 0.25, 'ud', 'fruta'],
      ['Cebolla morada', 0.25, 'ud', 'fruta'], ['Rúcula', 0.25, 'bolsa', 'fruta'], ['Orégano', 0, '', 'desp']],
    steps: ['Horno a 220 °C.', 'Extiende el tomate, reparte verduras finas, atún y mozzarella troceada.',
      'Hornea 12–15 min.', 'Rúcula por encima al sacarla.'],
    baby: 'Un trozo de la parte de solo verdura y mozzarella, cortado en tiras.'
  }
];

const RECIPE = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// ───────────── Microbiota: prebióticos y fermentados ─────────────
RECIPES.push(
  {
    id: 'tempeh-brocoli-puerro', name: 'Tempeh salteado con brócoli, puerro y arroz integral', slots: ['COM'], time: 15, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Tempeh', 100, 'g', 'lact'], ['Brócoli', 150, 'g', 'fruta'], ['Puerro', 0.5, 'ud', 'fruta'], ['Vasito de arroz integral', 1, 'ud', 'pan'],
      ['Ajo', 0, '', 'desp'], ['Sésamo', 0, '', 'desp'], ['Salsa de soja baja en sal', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Corta el tempeh en tiras finas y dóralo 3 min por lado.', 'Brócoli en ramilletes al microondas 4 min con un poco de agua.',
      'Saltea el puerro en rodajas y el ajo 4 min; añade brócoli y tempeh.', 'Un chorrito de soja, sésamo por encima y el arroz.'],
    baby: 'Tempeh desmenuzado y brócoli tierno, sin soja. El sésamo, solo molido.',
    micro: 'El tempeh es soja fermentada: legumbre y probiótico a la vez.'
  },
  {
    id: 'lentejas-arroz-frio-encurtidos', name: 'Ensalada fría de lentejas y arroz integral con encurtidos', slots: ['COM'], time: 10, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Lentejas cocidas (bote)', 100, 'g', 'cons'], ['Vasito de arroz integral', 1, 'ud', 'pan'], ['Pepinillos en vinagre', 30, 'g', 'cons'],
      ['Aceitunas', 20, 'g', 'cons'], ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Cebolleta', 0.25, 'ud', 'fruta'], ['Tomate', 1, 'ud', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp'], ['Vinagre', 0, '', 'desp']],
    steps: ['Calienta el arroz 1 min para soltarlo y déjalo enfriar (mejor si lo haces la noche antes y lo guardas en la nevera).',
      'Lava las lentejas.', 'Pica pimiento, cebolleta, tomate, pepinillos y aceitunas.', 'Mezcla todo frío y aliña.'],
    baby: 'Lentejas y arroz chafados con tomate pelado; sin encurtidos ni aceitunas (sal).',
    micro: 'Arroz y legumbre fríos dan almidón resistente; los encurtidos ponen el fermentado.'
  },
  {
    id: 'garbanzos-alcachofas-setas', name: 'Garbanzos con alcachofas y setas', slots: ['COM'], time: 20, level: 1,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Corazones de alcachofa (bote o congelados)', 100, 'g', 'cons'],
      ['Setas variadas', 100, 'g', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'],
      ['Pan integral', 30, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pocha cebolla y ajo 5 min.', 'Añade las setas troceadas a fuego fuerte 5 min.',
      'Añade alcachofas en cuartos y pimentón, 3 min, y un vaso pequeño de agua.', 'Añade los garbanzos lavados y deja 5 min.'],
    baby: 'Garbanzos chafados con la salsa; alcachofa y setas muy picadas.',
    micro: 'Legumbre, alcachofa, cebolla, ajo y setas: casi todos los tipos de prebiótico en un plato.'
  },
  {
    id: 'pollo-kefir-cebada', name: 'Pollo marinado en kéfir con cebada y verduras', slots: ['COM'], time: 45, level: 2,
    groups: ['CARNE', 'VERDURA', 'CHO', 'LACTEO'],
    ing: [['Contramuslos de pollo sin piel', 2, 'ud', 'carn'], ['Kéfir natural', 60, 'ml', 'lact'], ['Cebada perlada', 60, 'g', 'pan'],
      ['Puerro', 0.5, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'], ['Calabacín', 0.5, 'ud', 'fruta'], ['Limón', 0.25, 'ud', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Comino', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Marina el pollo en kéfir con ajo, comino y limón (desde la noche antes o 30 min).',
      'Cuece la cebada en agua 35 min y escúrrela.', 'Horno o sartén: el pollo escurrido 20–25 min hasta que esté dorado.',
      'Saltea puerro, zanahoria y calabacín 8 min y mézclalos con la cebada.'],
    baby: 'Pollo en hebras con cebada blandita y verduras chafadas.',
    micro: 'El kéfir de la marinada se cocina (pierde las bacterias vivas): toma otro poco crudo de postre. La cebada da betaglucanos y fructanos.'
  },
  {
    id: 'ens-patata-fria-salmon', name: 'Ensalada de patata fría con salmón y pepinillos', slots: ['CEN'], time: 15, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Patata', 150, 'g', 'fruta'], ['Salmón (lomo)', 120, 'g', 'pesc'], ['Pepinillos en vinagre', 30, 'g', 'cons'],
      ['Cebolleta', 0.25, 'ud', 'fruta'], ['Canónigos o rúcula', 0.5, 'bolsa', 'fruta'], ['Yogur natural', 0.5, 'ud', 'lact'],
      ['Eneldo o perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cuece la patata el día antes (o al microondas 7 min) y déjala enfriar en la nevera.',
      'Salmón a la plancha 4 min por la piel y 1–2 por el otro lado; desmígalo.',
      'Salsa: yogur natural, eneldo, un poco de aceite y pepinillo picado.', 'Mezcla patata en dados, cebolleta, hojas y salmón con la salsa.'],
    baby: 'Patata y salmón chafados con un poco de yogur natural; sin pepinillo.',
    micro: 'Patata enfriada (almidón resistente) + yogur crudo y pepinillos (fermentados).'
  },
  {
    id: 'alcachofas-patata-huevo', name: 'Alcachofas salteadas con patata y huevo', slots: ['CEN'], time: 20, level: 1,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Corazones de alcachofa (bote o congelados)', 120, 'g', 'cons'], ['Patata', 130, 'g', 'fruta'], ['Huevos', 2, 'ud', 'lact'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en dados al microondas, tapada, 6 min.', 'Saltea cebolla y ajo 3 min, añade alcachofas en cuartos y la patata; 6 min.',
      'Casca los huevos encima, tapa y cuaja 4–5 min (o revuélvelos).', 'Perejil al servir.'],
    baby: 'Huevo bien cuajado; alcachofa muy tierna y picada, patata chafada.'
  },
  {
    id: 'revuelto-setas-trigueros', name: 'Revuelto de setas y espárragos trigueros con pan integral', slots: ['CEN'], time: 12, level: 1,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Setas variadas', 100, 'g', 'fruta'], ['Espárragos trigueros', 0.5, 'manojo', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Pan integral', 40, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Trocea los trigueros (quita la parte dura) y saltéalos 4 min con el ajo.', 'Añade las setas a fuego fuerte 4 min.',
      'Echa los huevos batidos y remueve a fuego suave hasta que cuajen.', 'Con pan integral.'],
    baby: 'Revuelto bien hecho; setas y espárragos picados muy finos.'
  },
  {
    id: 'merluza-puerros-yogur', name: 'Merluza con puerros y patata, salsa de yogur', slots: ['CEN', 'COM'], time: 20, level: 1,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Merluza (lomos)', 150, 'g', 'pesc'], ['Puerro', 1, 'ud', 'fruta'], ['Patata', 150, 'g', 'fruta'], ['Yogur natural', 0.5, 'ud', 'lact'],
      ['Limón', 0.25, 'ud', 'fruta'], ['Eneldo o perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en rodajas al microondas, tapada, 7 min.', 'Pocha el puerro en rodajas finas 8 min a fuego suave.',
      'Merluza a la plancha 3 min por lado y ponla sobre el puerro y la patata.', 'Salsa en crudo: yogur, limón y eneldo.'],
    baby: 'Merluza desmigada con puerro y patata chafados; un poco de yogur natural.',
    micro: 'Puerro (fructanos) y yogur sin cocinar (probiótico).'
  }
);

// ───────────── Thermomix TM21 ─────────────
// Mandos de la TM21: temperatura 40°–100° y Varoma, velocidades 1–9 y Turbo, sin giro a la izquierda.
// active: minutos que estás tú; el resto cocina sola. Pasos en formato "tiempo / temperatura / velocidad". El calor solo funciona con el temporizador puesto.
const TMX_NOTES = [
  'El calor solo funciona con el temporizador en marcha: pon siempre el tiempo.',
  'La TM21 no tiene giro a la izquierda: lo que no quieras triturar (legumbre de bote, pescado) va al final, a velocidad 1, o en el Varoma.',
  'Vaso de 2 litros: con más de 4 raciones de guiso o crema, hazlo en dos tandas.',
  'Para cocinar al vapor, el Varoma va con su tapa y el cubilete quitado.'
];

RECIPES.push(
  {
    id: 'tmx-hummus-crudites', name: 'Hummus casero con crudités y pan integral', slots: ['COM'], time: 5, active: 5, level: 1, tmx: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Tahini', 10, 'g', 'cons'], ['Limón', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'],
      ['Comino', 0, '', 'desp'], ['Zanahoria', 1, 'ud', 'fruta'], ['Pepino', 0.5, 'ud', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'],
      ['Pan integral', 40, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pon en el vaso los garbanzos lavados, el tahini, el zumo de limón, medio ajo, comino, un chorro de aceite y 2–3 cucharadas de agua.',
      '1 min / vel 5–7. Baja lo de las paredes con la espátula y repite 30 s si quieres más fino.',
      'Corta zanahoria, pepino y pimiento en bastones y sirve con el pan integral.'],
    baby: 'Hummus sin sal y con muy poco ajo, untado en pan o con bastones de verdura cocida blanda.'
  },
  {
    id: 'tmx-lentejas', name: 'Lentejas con verduras en Thermomix', slots: ['COM'], time: 45, active: 10, level: 1, tmx: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Lentejas pardinas (secas)', 70, 'g', 'cons'], ['Zanahoria', 1, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Pimiento verde', 0.25, 'ud', 'fruta'], ['Tomate', 0.5, 'ud', 'fruta'], ['Patata', 60, 'g', 'fruta'], ['Ajo', 0, '', 'desp'],
      ['Pimentón dulce', 0, '', 'desp'], ['Laurel', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pon cebolla, pimiento, ajo y zanahoria troceados: 5 s / vel 5.', 'Añade un chorro de aceite: 7 min / Varoma / vel 1.',
      'Añade el tomate en trozos y el pimentón: 3 min / 100° / vel 1.',
      'Añade las lentejas lavadas, la patata en dados, el laurel y agua hasta cubrir dos dedos (sin pasar de la marca de 2 litros): 35 min / 100° / vel 1.',
      'Deja reposar 5 min con el cubilete puesto.'],
    baby: 'Su ración sin sal, chafada o pasada por el pasapurés.',
    tip: 'Haz el doble (en dos tandas) y congela en raciones.'
  },
  {
    id: 'tmx-garbanzos-espinacas', name: 'Garbanzos con espinacas y huevo duro en Thermomix', slots: ['COM'], time: 25, active: 8, level: 1, tmx: true,
    groups: ['LEGUMBRE', 'HUEVO', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Espinacas frescas', 100, 'g', 'fruta'], ['Huevos', 1, 'ud', 'lact'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'], ['Comino', 0, '', 'desp'],
      ['Pan integral', 30, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pon los huevos en el Varoma, 500 ml de agua en el vaso y cuece: 15 min / Varoma / vel 1. Pásalos a agua fría y vacía el vaso.',
      'Pica cebolla y ajo: 4 s / vel 5. Aceite: 5 min / Varoma / vel 1.',
      'Añade pimentón, comino y las espinacas: 4 min / 100° / vel 1.',
      'Añade los garbanzos lavados y un poco de agua: 3 min / 100° / vel 1. Sirve con el huevo picado.'],
    baby: 'Huevo bien cocido y garbanzos chafados. Ese día, no más espinacas.'
  },
  {
    id: 'tmx-crema-calabaza-garbanzos', name: 'Crema de calabaza y zanahoria con garbanzos en Thermomix', slots: ['COM'], time: 25, active: 7, level: 1, tmx: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Calabaza en dados', 250, 'g', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Garbanzos cocidos (bote)', 100, 'g', 'cons'], ['Pan integral', 40, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cebolla troceada: 4 s / vel 5. Aceite: 5 min / Varoma / vel 1.', 'Añade calabaza y zanahoria troceadas y agua justo hasta cubrir: 20 min / 100° / vel 1.',
      'Tritura: 1 min subiendo poco a poco de vel 5 a vel 9 (con el cubilete puesto y sujeto).',
      'Sirve con los garbanzos por encima (tostados en sartén si quieres) y pan integral.'],
    baby: 'La crema sin sal es perfecta. Chafa los garbanzos dentro.'
  },
  {
    id: 'tmx-bolonesa-lentejas', name: 'Pasta integral con boloñesa de lentejas en Thermomix', slots: ['COM'], time: 30, active: 10, level: 1, tmx: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Pasta integral', 70, 'g', 'pan'], ['Lentejas cocidas (bote)', 100, 'g', 'cons'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Apio', 0.5, 'rama', 'fruta'], ['Tomate triturado', 150, 'g', 'cons'], ['Orégano', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cebolla, zanahoria y apio troceados: 5 s / vel 5. Aceite: 8 min / Varoma / vel 1.',
      'Añade tomate y orégano: 12 min / Varoma / vel 1, con el cesto encima de la tapa en lugar del cubilete para que no salpique.',
      'Añade las lentejas lavadas: 3 min / 100° / vel 1.', 'Mientras, cuece la pasta en una olla y mézclala con la salsa.'],
    baby: 'Pasta pequeña con la salsa sin sal; si la quiere más fina, tritura su parte 3 s / vel 5.'
  },
  {
    id: 'tmx-alubias-verduras', name: 'Alubias blancas con verduras en Thermomix', slots: ['COM'], time: 25, active: 8, level: 1, tmx: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Alubias blancas cocidas (bote)', 130, 'g', 'cons'], ['Puerro', 0.5, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Calabaza en dados', 100, 'g', 'fruta'], ['Ajo', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'],
      ['Pan integral', 30, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Puerro, ajo, zanahoria y pimiento troceados: 5 s / vel 4. Aceite: 8 min / Varoma / vel 1.',
      'Añade la calabaza en dados, pimentón y 300 ml de agua por cada 2 raciones: 12 min / 100° / vel 1.',
      'Añade las alubias lavadas: 4 min / 100° / vel 1 (sin giro a la izquierda: velocidad 1 y no más, para que no se rompan).'],
    baby: 'Sin sal y chafado.'
  },
  {
    id: 'tmx-pollo-curry', name: 'Pollo al curry suave con verduras y arroz integral (Thermomix)', slots: ['COM'], time: 30, active: 10, level: 2, tmx: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Pechuga de pollo', 130, 'g', 'carn'], ['Cebolla', 0.5, 'ud', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'],
      ['Calabacín', 0.5, 'ud', 'fruta'], ['Tomate triturado', 60, 'g', 'cons'], ['Leche de coco ligera', 50, 'ml', 'cons'],
      ['Curry suave', 0, '', 'desp'], ['Vasito de arroz integral', 1, 'ud', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cebolla y pimiento troceados: 4 s / vel 5. Aceite: 6 min / Varoma / vel 1.',
      'Añade el curry y el tomate: 3 min / 100° / vel 1.',
      'Añade el pollo en dados grandes, el calabacín en dados y la leche de coco: 12 min / 100° / vel 1.',
      'Calienta el arroz y sirve.'],
    baby: 'Curry suave sin picante; el pollo en hebras finas.'
  },
  {
    id: 'tmx-albondigas-varoma', name: 'Albóndigas de pavo al Varoma con salsa de tomate y patata', slots: ['COM'], time: 40, active: 15, level: 2, tmx: true, varoma: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Carne picada de pavo', 120, 'g', 'carn'], ['Huevos', 0.25, 'ud', 'lact'], ['Pan rallado integral', 10, 'g', 'pan'],
      ['Patata', 120, 'g', 'fruta'], ['Tomate triturado', 150, 'g', 'cons'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'],
      ['Judías verdes', 80, 'g', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Mezcla la carne con huevo, pan rallado, ajo y perejil; forma bolitas y ponlas en la bandeja del Varoma. Patata en dados y judías en el recipiente de abajo.',
      'En el vaso: cebolla y zanahoria troceadas, 4 s / vel 5. Aceite: 5 min / Varoma / vel 1.',
      'Añade el tomate y 200 ml de agua. Coloca el Varoma encima: 25 min / Varoma / vel 1.',
      'Tritura la salsa 20 s / vel 7 y sirve las albóndigas y la patata con ella por encima.'],
    baby: 'Albóndigas al vapor quedan muy tiernas: pártelas pequeñas. Salsa sin sal.',
    tip: 'Necesita el recipiente Varoma.'
  },
  {
    id: 'tmx-arroz-pollo-verduras', name: 'Arroz caldoso integral de pollo y verduras (Thermomix)', slots: ['COM'], time: 50, active: 10, level: 2, tmx: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Arroz integral', 60, 'g', 'pan'], ['Contramuslos de pollo sin piel', 1, 'ud', 'carn'], ['Pimiento rojo', 0.25, 'ud', 'fruta'],
      ['Judías verdes planas', 60, 'g', 'fruta'], ['Tomate', 0.5, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'],
      ['Pimentón dulce', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cebolla, pimiento, ajo y tomate troceados: 4 s / vel 4. Aceite: 8 min / Varoma / vel 1.',
      'Añade el pollo en trozos y el pimentón: 5 min / 100° / vel 1.',
      'Añade el arroz, las judías en trozos y agua (unos 300 ml por ración, sin pasar de la marca): 40 min / 100° / vel 1.',
      'Reposa 5 min. Queda caldoso.'],
    baby: 'Su ración antes de salar, con el pollo desmenuzado.'
  },
  {
    id: 'tmx-merluza-salsa-verde', name: 'Merluza en salsa verde con patatas y guisantes (Thermomix)', slots: ['CEN', 'COM'], time: 30, active: 10, level: 2, tmx: true, varoma: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Merluza (lomos)', 150, 'g', 'pesc'], ['Patata', 150, 'g', 'fruta'], ['Guisantes', 40, 'g', 'cong'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Harina', 0, '', 'desp'], ['Ensalada verde (bolsa)', 0.25, 'bolsa', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Ajo, cebolla y un buen puñado de perejil: 5 s / vel 5. Aceite: 5 min / Varoma / vel 1.',
      'Añade 1 cucharadita de harina y 400 ml de agua. Patatas en rodajas en el Varoma y la merluza en la bandeja: 20 min / Varoma / vel 1.',
      'Añade los guisantes al vaso los últimos 5 min.', 'Sirve merluza y patata con la salsa verde por encima y ensalada.'],
    baby: 'Merluza al vapor desmigada con patata: muy suave para él.',
    tip: 'Necesita el recipiente Varoma.'
  },
  {
    id: 'tmx-varoma-merluza-judias', name: 'Merluza, patata y judías verdes al Varoma', slots: ['CEN', 'COM'], time: 30, active: 5, level: 1, tmx: true, varoma: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Merluza (lomos)', 150, 'g', 'pesc'], ['Patata', 150, 'g', 'fruta'], ['Judías verdes', 120, 'g', 'fruta'], ['Limón', 0.25, 'ud', 'fruta'],
      ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Pon 600 ml de agua en el vaso. Patata en rodajas y judías troceadas en el recipiente del Varoma.',
      'Coloca el Varoma: 15 min / Varoma / vel 1.', 'Pon la merluza en la bandeja del Varoma: 10 min más / Varoma / vel 1.',
      'Aliña con aceite, limón y un majado de ajo y perejil.'],
    baby: 'Todo al vapor, sin sal: chafa la patata con la merluza desmigada y las judías muy tiernas.',
    tip: 'Necesita el recipiente Varoma. La cena más fácil de la semana.'
  },
  {
    id: 'tmx-varoma-salmon-brocoli', name: 'Salmón con brócoli y boniato al Varoma', slots: ['CEN', 'COM'], time: 30, active: 5, level: 1, tmx: true, varoma: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Salmón (lomo)', 130, 'g', 'pesc'], ['Boniato', 150, 'g', 'fruta'], ['Brócoli', 150, 'g', 'fruta'], ['Limón', 0.25, 'ud', 'fruta'],
      ['Eneldo o perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['600 ml de agua en el vaso. Boniato en rodajas de 1 cm en el recipiente del Varoma: 12 min / Varoma / vel 1.',
      'Añade el brócoli en ramilletes al recipiente y el salmón en la bandeja: 13 min / Varoma / vel 1.',
      'Aliña con aceite, limón y eneldo.'],
    baby: 'Salmón sin espinas desmigado, boniato chafado y el brócoli muy tierno.',
    tip: 'Necesita el recipiente Varoma.'
  },
  {
    id: 'tmx-crema-calabacin-huevos', name: 'Crema de calabacín y puerro con huevos duros al Varoma', slots: ['CEN'], time: 30, active: 7, level: 1, tmx: true, varoma: true,
    groups: ['VERDURA', 'HUEVO', 'CHO'],
    ing: [['Calabacín', 1, 'ud', 'fruta'], ['Puerro', 0.5, 'ud', 'fruta'], ['Patata', 80, 'g', 'fruta'], ['Huevos', 2, 'ud', 'lact'],
      ['Pan integral', 30, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Puerro troceado: 4 s / vel 5. Aceite: 5 min / Varoma / vel 1.',
      'Añade calabacín y patata troceados y agua hasta casi cubrir. Pon los huevos en el recipiente del Varoma encima: 20 min / Varoma / vel 1.',
      'Saca el Varoma y enfría los huevos en agua fría. Tritura la crema: 1 min subiendo de vel 5 a vel 9.',
      'Sirve con los huevos picados y el pan integral.'],
    baby: 'Crema sin sal y huevo bien cocido chafado dentro.',
    tip: 'Cena como la que recomienda tu nutricionista (crema con 2 huevos duros), toda en la Thermomix. Necesita el recipiente Varoma.'
  },
  {
    id: 'tmx-crema-puerro-merluza', name: 'Crema de puerro y patata con merluza desmigada', slots: ['CEN'], time: 30, active: 7, level: 1, tmx: true, varoma: true,
    groups: ['VERDURA', 'PESCADO', 'CHO'],
    ing: [['Puerro', 1, 'ud', 'fruta'], ['Patata', 120, 'g', 'fruta'], ['Calabacín', 0.5, 'ud', 'fruta'], ['Merluza (lomos)', 120, 'g', 'pesc'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Puerro troceado: 4 s / vel 5. Aceite: 6 min / Varoma / vel 1.',
      'Añade patata y calabacín y agua hasta casi cubrir. Merluza en la bandeja del Varoma encima: 20 min / Varoma / vel 1.',
      'Tritura la crema: 1 min subiendo de vel 5 a vel 9.', 'Sirve con la merluza desmigada por encima y un hilo de aceite.'],
    baby: 'Ideal tal cual, sin sal: la merluza desmigada dentro de la crema.',
    tip: 'Necesita el recipiente Varoma.'
  },
  {
    id: 'tmx-pisto-huevo', name: 'Pisto en Thermomix con huevo y pan integral', slots: ['CEN'], time: 35, active: 12, level: 1, tmx: true,
    groups: ['VERDURA', 'HUEVO', 'CHO'],
    ing: [['Calabacín', 0.5, 'ud', 'fruta'], ['Pimiento rojo', 0.25, 'ud', 'fruta'], ['Pimiento verde', 0.25, 'ud', 'fruta'],
      ['Cebolla', 0.25, 'ud', 'fruta'], ['Tomate triturado', 100, 'g', 'cons'], ['Huevos', 2, 'ud', 'lact'], ['Pan integral', 40, 'g', 'pan'],
      ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cebolla, ajo y pimientos troceados: 3 s / vel 4. Aceite: 10 min / Varoma / vel 1.',
      'Añade el calabacín en dados (a mano, sin triturar) y el tomate: 20 min / Varoma / vel 1, con el cesto sobre la tapa en lugar del cubilete.',
      'Mientras, haz los huevos a la plancha o escalfados en el pisto en una sartén. Con pan integral.'],
    baby: 'Pisto sin sal y huevo con la yema bien hecha.',
    tip: 'Haz pisto de más: aguanta 3–4 días y vale para otras cenas.'
  },
  {
    id: 'tmx-bacalao-tomate', name: 'Bacalao con tomate y patatas en Thermomix', slots: ['CEN', 'COM'], time: 35, active: 10, level: 2, tmx: true, varoma: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Bacalao desalado (lomos)', 150, 'g', 'cong'], ['Patata', 150, 'g', 'fruta'], ['Tomate triturado', 150, 'g', 'cons'],
      ['Cebolla', 0.5, 'ud', 'fruta'], ['Pimiento verde', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cebolla, pimiento y ajo: 4 s / vel 5. Aceite: 8 min / Varoma / vel 1.',
      'Añade el tomate y 100 ml de agua. Patata en rodajas en el recipiente del Varoma: 15 min / Varoma / vel 1.',
      'Pon el bacalao en la bandeja: 10 min más / Varoma / vel 1.', 'Sirve bacalao y patata con el tomate por encima.'],
    baby: 'El bacalao conserva sal aunque esté desalado: ración pequeña o merluza en su lugar.',
    tip: 'Necesita el recipiente Varoma.'
  }
);

RECIPES.push({
  id: 'tmx-crema-alcachofa-huevos', name: 'Crema de alcachofa y puerro con huevos duros al Varoma', slots: ['CEN'], time: 30, active: 7, level: 1, tmx: true, varoma: true,
  groups: ['VERDURA', 'HUEVO', 'CHO'],
  ing: [['Corazones de alcachofa (bote o congelados)', 150, 'g', 'cons'], ['Puerro', 0.5, 'ud', 'fruta'], ['Patata', 80, 'g', 'fruta'],
    ['Huevos', 2, 'ud', 'lact'], ['Pan integral', 30, 'g', 'pan'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
  steps: ['Puerro troceado: 4 s / vel 5. Aceite: 5 min / Varoma / vel 1.',
    'Añade alcachofas y patata troceadas y agua hasta casi cubrir. Huevos en el recipiente del Varoma: 20 min / Varoma / vel 1.',
    'Enfría los huevos en agua fría. Tritura la crema: 1 min subiendo de vel 5 a vel 9.', 'Sirve con los huevos picados y el pan integral.'],
  baby: 'Crema sin sal con el huevo bien cocido chafado dentro.',
  tip: 'Necesita el recipiente Varoma.',
  micro: 'Alcachofa y puerro: fructanos, de los prebióticos que pide el documento.'
});

// ───────────── Freidora de aire ─────────────
// Las marcadas con nutri: true son ideas del recetario de freidora de tu nutricionista (con cantidades y pasos de la app).
const AF_NOTES = [
  'No llenes la cesta: en una sola capa queda crujiente; si no cabe, hazlo en dos tandas.',
  'Con un spray o una cucharadita de aceite de oliva basta.',
  'Agita la cesta o da la vuelta a mitad de tiempo.',
  'Los tiempos son orientativos: cada freidora calienta distinto.'
];

RECIPES.push(
  {
    id: 'af-berenjenas-rellenas', name: 'Berenjenas rellenas de atún y soja texturizada en freidora', slots: ['COM'], time: 35, active: 15, level: 2, af: true, nutri: true,
    groups: ['PESCADO', 'LEGUMBRE', 'VERDURA', 'LACTEO', 'CHO'],
    ing: [['Berenjena', 0.5, 'ud', 'fruta'], ['Atún al natural (lata)', 0.5, 'ud', 'cons'], ['Soja texturizada fina', 15, 'g', 'cons'],
      ['Pisto (bote o brik)', 80, 'g', 'cons'], ['Cebolla', 0.25, 'ud', 'fruta'], ['Queso rallado', 15, 'g', 'lact'], ['Pan integral', 30, 'g', 'pan'],
      ['Orégano', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Parte las berenjenas por la mitad a lo largo y hazles cortes en rejilla sin llegar a la piel. Un hilo de aceite.',
      'Freidora a 180 °C unos 20 min, hasta que la carne esté blanda.', 'Mientras, hidrata la soja texturizada 10 min en agua caliente y escúrrela.',
      'Pocha la cebolla, añade pisto, soja y atún. Saca la carne de la berenjena con una cuchara y mézclala con el relleno.',
      'Rellena las pieles, queso por encima y 4–5 min a 200 °C para gratinar.'],
    baby: 'Relleno chafado con poco queso; sin la piel de la berenjena. Atún, como mucho una vez por semana.'
  },
  {
    id: 'af-pimientos-patata-sardinillas', name: 'Pimientos asados en freidora con patata y sardinillas', slots: ['CEN'], time: 35, active: 10, level: 1, af: true, nutri: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Pimiento rojo', 1, 'ud', 'fruta'], ['Patata', 150, 'g', 'fruta'], ['Sardinillas en aceite de oliva (lata)', 1, 'ud', 'cons'],
      ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Lava y seca los pimientos enteros (opcional: untados con muy poco aceite).',
      'Freidora a 180 °C 20–30 min, dándoles la vuelta un par de veces. Los últimos 15 min, la patata en rodajas al lado.',
      'Deja los pimientos tapados 10 min, pélalos y córtalos en tiras con su jugo.', 'Monta patata, pimiento, un poco de ajo picado y las sardinillas.'],
    baby: 'Pimiento asado y patata chafados; sardina fresca en vez de la de lata.',
    tip: 'Es la cena de pimiento, patata y sardinillas que recomienda tu nutricionista, con los pimientos asados en freidora. Haz pimientos de más: duran 4–5 días en la nevera.'
  },
  {
    id: 'af-gambas-crujientes', name: 'Gambas crujientes con pan integral, ensalada y patata', slots: ['CEN', 'COM'], time: 20, level: 1, af: true, nutri: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Gambas o langostinos pelados', 120, 'g', 'cong'], ['Pan integral tostado o picos integrales', 20, 'g', 'pan'], ['Huevos', 0.25, 'ud', 'lact'],
      ['Patata', 120, 'g', 'fruta'], ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'], ['Tomate', 1, 'ud', 'fruta'], ['Pimentón dulce', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Tritura el pan tostado o los picos integrales con pimentón.', 'Pasa las gambas por huevo batido y luego por el pan rallado.',
      'Patata en gajos finos a 190 °C 15 min; las gambas los últimos 6–8 min, hasta que estén doradas.', 'Con ensalada y tomate.'],
    baby: 'Gambas bien hechas y picadas, sin rebozado (si ya ha tomado marisco sin problema).'
  },
  {
    id: 'af-berenjepizza', name: 'Berenjepizza con atún y mozzarella', slots: ['CEN', 'COM'], time: 25, level: 1, af: true, nutri: true,
    groups: ['PESCADO', 'VERDURA', 'LACTEO', 'CHO'],
    ing: [['Berenjena', 0.5, 'ud', 'fruta'], ['Tomate triturado', 60, 'g', 'cons'], ['Mozzarella fresca', 40, 'g', 'lact'],
      ['Atún al natural (lata)', 0.5, 'ud', 'cons'], ['Champiñones laminados', 50, 'g', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Pan integral', 40, 'g', 'pan'], ['Orégano', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Corta la berenjena en rodajas de 1 cm, pincélalas con aceite y hazlas a 180 °C 8 min.',
      'Pon encima tomate, mozzarella, atún, champiñón y cebolla muy fina; orégano.', 'Otros 8–10 min a 180 °C hasta que el queso se funda.',
      'Con pan integral.'],
    baby: 'Rodajas cortadas en tiras, con poco queso y sin atún o con muy poco.'
  },
  {
    id: 'af-ensalada-calabaza', name: 'Ensalada templada de calabaza asada, garbanzos y quinoa', slots: ['COM'], time: 25, active: 10, level: 1, af: true, nutri: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO', 'LACTEO'],
    ing: [['Calabaza en dados', 200, 'g', 'fruta'], ['Garbanzos cocidos (bote)', 100, 'g', 'cons'], ['Vasito de quinoa', 1, 'ud', 'pan'],
      ['Canónigos o rúcula', 0.5, 'bolsa', 'fruta'], ['Queso fresco', 30, 'g', 'lact'], ['Yogur natural', 0.5, 'ud', 'lact'], ['Limón', 0.25, 'ud', 'fruta'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Calabaza en dados con 1 cucharadita de aceite y pimienta: 175 °C 15–18 min, agitando la cesta un par de veces.',
      'Los últimos 8 min, añade los garbanzos secos para que queden crujientes.', 'Salsa: yogur, limón y un poco de aceite.',
      'Monta hojas, quinoa, calabaza, garbanzos y queso fresco, con la salsa.'],
    baby: 'Calabaza y garbanzos chafados con quinoa y un poco de yogur.'
  },
  {
    id: 'af-salmon-papillote', name: 'Salmón en papillote con calabacín y zanahoria en freidora', slots: ['CEN', 'COM'], time: 25, level: 1, af: true, nutri: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Salmón (lomo)', 130, 'g', 'pesc'], ['Calabacín', 0.5, 'ud', 'fruta'], ['Zanahoria', 1, 'ud', 'fruta'], ['Tomates cherry', 4, 'ud', 'fruta'],
      ['Patata', 120, 'g', 'fruta'], ['Limón', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Con un pelador, saca tiras finas de calabacín y zanahoria. Patata en rodajas muy finas.',
      'Sobre papel de horno: patata, tiras de verdura, el salmón, cherry, ajo y perejil picados, una rodaja de limón y un hilo de aceite.',
      'Cierra el paquete como un sobre. Freidora precalentada 2 min a 180 °C y 20 min a 180 °C.',
      'Si te gusta tostado, abre el paquete y dale 2 min a 200 °C.'],
    baby: 'Salmón sin espinas desmigado con la verdura y la patata chafadas.'
  },
  {
    id: 'af-calamares', name: 'Calamares a la andaluza en freidora con ensalada y patata', slots: ['CEN', 'COM'], time: 30, level: 2, af: true, nutri: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Calamar limpio', 150, 'g', 'pesc'], ['Harina integral', 15, 'g', 'pan'], ['Lima o limón', 0.25, 'ud', 'fruta'], ['Patata', 120, 'g', 'fruta'],
      ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Trocea el calamar en anillas y mézclalo con zumo de lima, ajo y perejil muy picados.',
      'Precalienta la freidora 2 min a 180 °C. Reboza las anillas en la harina y sacude el exceso.',
      'Unos 20 min a 170–180 °C, agitando la cesta a los 10 min y otra vez a los 15.', 'Mientras, patata cocida al microondas 7 min. Con ensalada.'],
    baby: 'El calamar es duro para él: dale patata con un poco de pescado blanco o un trocito muy picado.'
  },
  {
    id: 'af-empanadillas-express', name: 'Empanadillas exprés de atún, huevo y pisto', slots: ['COM'], time: 15, level: 1, af: true, nutri: true,
    groups: ['PESCADO', 'HUEVO', 'VERDURA', 'CHO'],
    ing: [['Tortillas de trigo integral', 2, 'ud', 'pan'], ['Pisto (bote o brik)', 60, 'g', 'cons'], ['Huevos', 0.5, 'ud', 'lact'],
      ['Atún al natural (lata)', 0.5, 'ud', 'cons'], ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'], ['Orégano', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Cuece los huevos 10 min (o usa huevos ya cocidos) y pícalos.', 'Mezcla huevo, atún escurrido, pisto y orégano.',
      'Rellena media tortilla, dóblala y aprieta los bordes (humedécelos un poco). Para mini empanadillas, corta círculos con un vaso.',
      'Pincela con aceite y 5 min a 180 °C. Con ensalada.'],
    baby: 'Relleno chafado; la tortilla en trocitos pequeños.'
  },
  {
    id: 'af-varitas-merluza', name: 'Varitas de merluza caseras con patatas gajo', slots: ['CEN', 'COM'], time: 25, level: 1, af: true, nutri: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Merluza (lomos)', 150, 'g', 'pesc'], ['Pan integral tostado o picos integrales', 20, 'g', 'pan'], ['Huevos', 0.25, 'ud', 'lact'],
      ['Patata', 150, 'g', 'fruta'], ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'], ['Tomate', 1, 'ud', 'fruta'], ['Pimentón dulce', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en gajos con 1 cucharadita de aceite: 190 °C 10 min.',
      'Corta la merluza sin piel ni espinas en tiras. Pásalas por huevo y por pan integral triturado con pimentón.',
      'Pulveriza con aceite y ponlas junto a la patata, sin amontonar: 180 °C 8–10 min, hasta que estén doradas.', 'Con ensalada y tomate.'],
    baby: 'Las varitas son perfectas para que coma solo: sin sal y bien hechas por dentro.',
    tip: 'Puedes hacer de más y congelarlas crudas ya rebozadas.'
  },
  {
    id: 'af-pollo-boniato-brocoli', name: 'Contramuslos de pollo con boniato y brócoli en freidora', slots: ['COM'], time: 30, active: 10, level: 1, af: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Contramuslos de pollo sin piel', 2, 'ud', 'carn'], ['Boniato', 150, 'g', 'fruta'], ['Brócoli', 150, 'g', 'fruta'], ['Cebolla morada', 0.25, 'ud', 'fruta'],
      ['Pimentón dulce', 0, '', 'desp'], ['Ajo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Adoba el pollo con pimentón, ajo y un poco de aceite.', 'Boniato en dados y cebolla en gajos: 190 °C 10 min.',
      'Añade el pollo: 12 min a 190 °C. Dale la vuelta y añade el brócoli en ramilletes: 8 min más.'],
    baby: 'Pollo desmigado, boniato chafado y el corazón del brócoli tierno.'
  },
  {
    id: 'af-garbanzos-verduras-asadas', name: 'Verduras asadas con garbanzos crujientes y cuscús integral', slots: ['COM'], time: 25, active: 10, level: 1, af: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Garbanzos cocidos (bote)', 120, 'g', 'cons'], ['Calabacín', 0.5, 'ud', 'fruta'], ['Pimiento rojo', 0.5, 'ud', 'fruta'], ['Cebolla', 0.5, 'ud', 'fruta'],
      ['Cuscús integral', 50, 'g', 'pan'], ['Comino', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'], ['Yogur natural', 0.5, 'ud', 'lact'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Seca bien los garbanzos lavados y mézclalos con comino, pimentón y un poco de aceite.',
      'Verduras en trozos: 190 °C 8 min. Añade los garbanzos: 10–12 min más, agitando.',
      'Cuscús: cúbrelo con el mismo volumen de agua hirviendo, tapa 5 min y suéltalo con un tenedor.', 'Sirve con un poco de yogur por encima.'],
    baby: 'Garbanzos sin tostar (o chafados): enteros y crujientes son peligrosos para él.'
  },
  {
    id: 'af-tortilla-patata-calabacin', name: 'Tortilla de patata y calabacín con la patata en freidora', slots: ['CEN'], time: 30, active: 10, level: 2, af: true,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Patata', 150, 'g', 'fruta'], ['Calabacín', 0.25, 'ud', 'fruta'], ['Cebolla', 0.25, 'ud', 'fruta'],
      ['Ensalada verde (bolsa)', 0.5, 'bolsa', 'fruta'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en láminas finas, cebolla y calabacín en dados con 1 cucharadita de aceite: 170 °C 15–18 min, agitando, hasta que estén tiernos (no fritos).',
      'Mézclalo con los huevos batidos.', 'Cuaja en sartén antiadherente 3 min por cada lado (o en un molde dentro de la freidora, 160 °C 10–12 min).',
      'Con ensalada.'],
    baby: 'Su trozo bien cuajado por dentro, en tiras.',
    tip: 'Tortilla de patata sin freír la patata.'
  },
  {
    id: 'af-dorada-patatas', name: 'Dorada con patatas y cebolla en freidora', slots: ['CEN', 'COM'], time: 30, active: 8, level: 1, af: true,
    groups: ['PESCADO', 'VERDURA', 'CHO'],
    ing: [['Dorada en filetes', 150, 'g', 'pesc'], ['Patata', 150, 'g', 'fruta'], ['Cebolla', 0.5, 'ud', 'fruta'], ['Pimiento verde', 0.25, 'ud', 'fruta'],
      ['Limón', 0.25, 'ud', 'fruta'], ['Ajo', 0, '', 'desp'], ['Perejil', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en rodajas finas, cebolla y pimiento en tiras con 1 cucharadita de aceite: 180 °C 15 min.',
      'Pon los filetes encima, con ajo y perejil picados: 8–10 min a 180 °C.', 'Limón al servir.'],
    baby: 'Desmiga la dorada con cuidado de las espinas; patata chafada.'
  },
  {
    id: 'af-tofu-crujiente', name: 'Tofu crujiente con verduras salteadas y arroz integral', slots: ['COM'], time: 25, level: 1, af: true,
    groups: ['LEGUMBRE', 'VERDURA', 'CHO'],
    ing: [['Tofu firme', 120, 'g', 'lact'], ['Maicena', 5, 'g', 'desp'], ['Verduras para wok (congeladas)', 200, 'g', 'cong'],
      ['Vasito de arroz integral', 1, 'ud', 'pan'], ['Salsa de soja baja en sal', 0, '', 'desp'], ['Sésamo', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Seca bien el tofu, córtalo en dados y rebózalo en una pizca de maicena.', 'Pulveriza con aceite: 200 °C 12–15 min, agitando a mitad.',
      'Saltea las verduras 5 min en sartén y calienta el arroz.', 'Junta todo con un chorrito de soja y sésamo.'],
    baby: 'Tofu en dados blandos (sin la parte más crujiente), sin soja; sésamo solo molido.'
  },
  {
    id: 'af-fajitas-pollo', name: 'Fajitas de pollo y pimientos en freidora', slots: ['COM'], time: 25, level: 1, af: true,
    groups: ['CARNE', 'VERDURA', 'CHO'],
    ing: [['Pechuga de pollo', 120, 'g', 'carn'], ['Pimiento rojo', 0.5, 'ud', 'fruta'], ['Pimiento verde', 0.5, 'ud', 'fruta'], ['Cebolla', 0.5, 'ud', 'fruta'],
      ['Tortillas de trigo integral', 2, 'ud', 'pan'], ['Aguacate', 0.25, 'ud', 'fruta'], ['Comino', 0, '', 'desp'], ['Pimentón dulce', 0, '', 'desp'],
      ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Corta pollo, pimientos y cebolla en tiras y mézclalos con comino, pimentón y 1 cucharadita de aceite.',
      '190 °C 15 min, agitando un par de veces.', 'Calienta las tortillas 1 min en la freidora.', 'Rellena con el pollo, las verduras y aguacate.'],
    baby: 'Tiras de pollo blandas, pimiento muy hecho y aguacate chafado.'
  },
  {
    id: 'af-huevos-patata-esparragos', name: 'Huevos al plato con patata y espárragos en freidora', slots: ['CEN'], time: 25, active: 8, level: 1, af: true,
    groups: ['HUEVO', 'VERDURA', 'CHO'],
    ing: [['Huevos', 2, 'ud', 'lact'], ['Patata', 130, 'g', 'fruta'], ['Espárragos trigueros', 0.5, 'manojo', 'fruta'], ['Tomates cherry', 4, 'ud', 'fruta'],
      ['Pimentón dulce', 0, '', 'desp'], ['Aceite de oliva virgen extra', 0, '', 'desp']],
    steps: ['Patata en dados pequeños con 1 cucharadita de aceite: 190 °C 12 min.',
      'Pásala a una cazuelita que quepa en la cesta, con los trigueros troceados y los cherry: 5 min a 180 °C.',
      'Casca los huevos encima, pimentón: 160 °C 5–7 min, hasta que la clara esté cuajada.'],
    baby: 'Su huevo más hecho, con la yema cuajada; espárragos y patata chafados.'
  }
);

RECIPES.forEach(r => { RECIPE[r.id] = r; });
