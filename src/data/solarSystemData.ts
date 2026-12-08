import type { LocalizedText } from '../i18n/translations';

export type CelestialBodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'saturn'
  | 'titan'
  | 'uranus'
  | 'neptune'
  | 'pluto';

export type ProceduralBodyKind = 'io' | 'europa' | 'ganymede' | 'callisto' | 'titan' | 'pluto';
export type TextureQuality = '4k' | '2k';

export const MILKY_WAY_TEXTURES: Record<TextureQuality, string> = {
  '2k': 'textures/2k_stars_milky_way.jpg',
  '4k': 'textures/hd/4k_stars_milky_way.jpg',
};

export function resolveTexturePath(
  standardPath: string,
  hdPath: string | undefined,
  quality: TextureQuality,
): string {
  if (quality === '4k' && hdPath) {
    return hdPath;
  }
  return standardPath;
}

export interface RingConfig {
  innerRadius: number;
  outerRadius: number;
  texture?: string;
  hdTexture?: string;
  color?: string;
  opacity: number;
}

export interface CelestialBodyData {
  id: CelestialBodyId;
  parentId?: 'earth' | 'jupiter' | 'saturn';
  isStar?: boolean;
  name: LocalizedText;
  type: LocalizedText;
  description: LocalizedText;
  fact: LocalizedText;
  stats: {
    diameter: LocalizedText;
    distance: LocalizedText;
    orbitalPeriod: LocalizedText;
    rotationPeriod: LocalizedText;
    temperature: LocalizedText;
    moons: LocalizedText;
  };
  visualRadius: number;
  orbitRadius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  axialTiltDeg: number;
  orbitInclinationDeg: number;
  initialAngle: number;
  accentColor: string;
  fallbackColor: string;
  texture: string;
  hdTexture?: string;
  proceduralKind?: ProceduralBodyKind;
  nightTexture?: string;
  hdNightTexture?: string;
  cloudsTexture?: string;
  hdCloudsTexture?: string;
  atmosphereTexture?: string;
  hdAtmosphereTexture?: string;
  normalTexture?: string;
  specularTexture?: string;
  atmosphereColor?: string;
  ring?: RingConfig;
}

export const ASTEROID_BELT = {
  innerRadius: 41.0,
  outerRadius: 46.5,
  count: 1100,
  verticalSpread: 1.4,
} as const;

export const PRIMARY_STRIP_IDS: CelestialBodyId[] = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
];

export const SOLAR_SYSTEM_BODIES: CelestialBodyData[] = [
  {
    id: 'sun',
    isStar: true,
    name: { ru: 'Солнце', en: 'Sun' },
    type: { ru: 'Жёлтый карлик (G2V)', en: 'Yellow Dwarf Star (G2V)' },
    description: {
      ru: 'Центральная звезда Солнечной системы, удерживающая своей гравитацией восемь планет и миллиарды малых тел. Каждую секунду в его ядре около 600 миллионов тонн водорода превращаются в гелий.',
      en: 'The central star of our Solar System, binding eight planets and billions of smaller bodies with its gravity. Every second in its core, roughly 600 million tons of hydrogen fuse into helium.',
    },
    fact: {
      ru: 'На Солнце приходится 99,86% всей массы Солнечной системы — всё остальное вещество планет составляет лишь крошечную долю.',
      en: 'The Sun contains 99.86% of the entire mass of the Solar System — all planets combined make up only a tiny fraction.',
    },
    stats: {
      diameter: { ru: '1 392 700 км', en: '1,392,700 km' },
      distance: { ru: 'Центр системы', en: 'System Center' },
      orbitalPeriod: { ru: '230 млн лет (вокруг Галактики)', en: '230M yrs (Galactic)' },
      rotationPeriod: { ru: '25,4 земных суток', en: '25.4 Earth days' },
      temperature: { ru: '5 500 °C (поверхность)', en: '5,500 °C (surface)' },
      moons: { ru: '8 планет', en: '8 planets' },
    },
    visualRadius: 6.5,
    orbitRadius: 0,
    orbitSpeed: 0,
    rotationSpeed: 0.08,
    axialTiltDeg: 7.25,
    orbitInclinationDeg: 0,
    initialAngle: 0,
    accentColor: '#ffb347',
    fallbackColor: '#ff9d2e',
    texture: 'textures/2k_sun.jpg',
    hdTexture: 'textures/hd/4k_sun.jpg',
  },
  {
    id: 'mercury',
    name: { ru: 'Меркурий', en: 'Mercury' },
    type: { ru: 'Каменная планета', en: 'Terrestrial Planet' },
    description: {
      ru: 'Самая близкая к Солнцу и наименьшая планета системы. Из-за почти полного отсутствия атмосферы поверхность изрыта кратерами и испытывает колоссальные перепады температур.',
      en: 'The closest and smallest planet in the Solar System. With almost no atmosphere to trap heat, its cratered surface endures extreme temperature swings between day and night.',
    },
    fact: {
      ru: 'Один солнечный день на Меркурии (от восхода до восхода) длится 176 земных суток — вдвое дольше, чем его год.',
      en: 'One solar day on Mercury (sunrise to sunrise) lasts 176 Earth days — twice as long as its own year.',
    },
    stats: {
      diameter: { ru: '4 879 км', en: '4,879 km' },
      distance: { ru: '57,9 млн км (0,39 а.е.)', en: '57.9M km (0.39 AU)' },
      orbitalPeriod: { ru: '88 суток', en: '88 days' },
      rotationPeriod: { ru: '58,6 земных суток', en: '58.6 Earth days' },
      temperature: { ru: 'от -180 до +430 °C', en: '-180 to +430 °C' },
      moons: { ru: '0', en: '0' },
    },
    visualRadius: 0.9,
    orbitRadius: 13.0,
    orbitSpeed: 1.6,
    rotationSpeed: 0.12,
    axialTiltDeg: 0.03,
    orbitInclinationDeg: 7.0,
    initialAngle: 0.8,
    accentColor: '#b5ada3',
    fallbackColor: '#9c948b',
    texture: 'textures/2k_mercury.jpg',
    hdTexture: 'textures/hd/4k_mercury.jpg',
  },
  {
    id: 'venus',
    name: { ru: 'Венера', en: 'Venus' },
    type: { ru: 'Каменная планета', en: 'Terrestrial Planet' },
    description: {
      ru: 'Самая горячая планета Солнечной системы, окутанная плотным одеялом из углекислого газа и облаков серной кислоты. Парниковый эффект разогревает её поверхность сильнее, чем на Меркурии.',
      en: 'The hottest planet in the Solar System, wrapped in a crushing carbon dioxide atmosphere and sulfuric acid clouds. Its runaway greenhouse effect makes it hotter than Mercury.',
    },
    fact: {
      ru: 'Венера вращается вокруг своей оси в обратную сторону — Солнце там восходит на западе и заходит на востоке.',
      en: 'Venus rotates backward compared to most planets — the Sun rises in the west and sets in the east.',
    },
    stats: {
      diameter: { ru: '12 104 км', en: '12,104 km' },
      distance: { ru: '108,2 млн км (0,72 а.е.)', en: '108.2M km (0.72 AU)' },
      orbitalPeriod: { ru: '225 суток', en: '225 days' },
      rotationPeriod: { ru: '243 суток (ретрогр.)', en: '243 days (retrograde)' },
      temperature: { ru: '+464 °C', en: '+464 °C' },
      moons: { ru: '0', en: '0' },
    },
    visualRadius: 1.55,
    orbitRadius: 19.0,
    orbitSpeed: 1.18,
    rotationSpeed: -0.05,
    axialTiltDeg: 177.4,
    orbitInclinationDeg: 3.4,
    initialAngle: 2.3,
    accentColor: '#e6c18a',
    fallbackColor: '#d9b37c',
    texture: 'textures/2k_venus_surface.jpg',
    hdTexture: 'textures/hd/4k_venus_surface.jpg',
    atmosphereTexture: 'textures/2k_venus_atmosphere.jpg',
    hdAtmosphereTexture: 'textures/hd/4k_venus_atmosphere.jpg',
    atmosphereColor: '#f3cf96',
  },
  {
    id: 'earth',
    name: { ru: 'Земля', en: 'Earth' },
    type: { ru: 'Каменная планета', en: 'Terrestrial Planet' },
    description: {
      ru: 'Наш дом — единственное известное место во Вселенной, где на поверхности стабильно существует жидкая вода и развилась жизнь. Магнитное поле и кислородная атмосфера берегут планету от радиации.',
      en: 'Our home world — the only known body in the universe with stable liquid oceans on its surface and thriving life. Its magnetic field and atmosphere shield the biosphere from radiation.',
    },
    fact: {
      ru: 'Земля движется по орбите вокруг Солнца со скоростью около 107 000 км/ч — почти 30 км каждую секунду.',
      en: 'Earth races around the Sun at roughly 107,000 km/h — nearly 30 kilometers every single second.',
    },
    stats: {
      diameter: { ru: '12 742 км', en: '12,742 km' },
      distance: { ru: '149,6 млн км (1,0 а.е.)', en: '149.6M km (1.0 AU)' },
      orbitalPeriod: { ru: '365,25 суток', en: '365.25 days' },
      rotationPeriod: { ru: '23 ч 56 мин', en: '23h 56m' },
      temperature: { ru: '+15 °C (средняя)', en: '+15 °C (average)' },
      moons: { ru: '1 (Луна)', en: '1 (Moon)' },
    },
    visualRadius: 1.65,
    orbitRadius: 26.5,
    orbitSpeed: 1.0,
    rotationSpeed: 0.85,
    axialTiltDeg: 23.44,
    orbitInclinationDeg: 0.0,
    initialAngle: 4.1,
    accentColor: '#58a6ff',
    fallbackColor: '#2d68b8',
    texture: 'textures/2k_earth_daymap.jpg',
    hdTexture: 'textures/hd/4k_earth_daymap.jpg',
    nightTexture: 'textures/2k_earth_nightmap.jpg',
    hdNightTexture: 'textures/hd/4k_earth_nightmap.jpg',
    cloudsTexture: 'textures/2k_earth_clouds.jpg',
    hdCloudsTexture: 'textures/hd/4k_earth_clouds.jpg',
    normalTexture: 'textures/hd/2k_earth_normal_map.jpg',
    specularTexture: 'textures/hd/2k_earth_specular_map.jpg',
    atmosphereColor: '#4da6ff',
  },
  {
    id: 'moon',
    parentId: 'earth',
    name: { ru: 'Луна', en: 'Moon' },
    type: { ru: 'Естественный спутник', en: 'Natural Satellite' },
    description: {
      ru: 'Единственный естественный спутник Земли и пятый по величине спутник в Солнечной системе. Гравитация Луны вызывает океанские приливы и стабилизирует наклон земной оси.',
      en: 'Earth’s only natural satellite and the fifth-largest moon in the Solar System. Its gravity drives ocean tides and helps stabilize the tilt of Earth’s axis.',
    },
    fact: {
      ru: 'Луна всегда повёрнута к Земле одной стороной, потому что период её вращения вокруг оси точно совпадает с периодом обращения вокруг Земли.',
      en: 'The Moon is tidally locked to Earth, always showing us the same near side as it orbits.',
    },
    stats: {
      diameter: { ru: '3 474 км', en: '3,474 km' },
      distance: { ru: '384 400 км от Земли', en: '384,400 km from Earth' },
      orbitalPeriod: { ru: '27,3 суток', en: '27.3 days' },
      rotationPeriod: { ru: '27,3 суток', en: '27.3 days' },
      temperature: { ru: 'от -173 до +127 °C', en: '-173 to +127 °C' },
      moons: { ru: '—', en: '—' },
    },
    visualRadius: 0.45,
    orbitRadius: 3.6,
    orbitSpeed: 5.5,
    rotationSpeed: 0.25,
    axialTiltDeg: 6.68,
    orbitInclinationDeg: 5.1,
    initialAngle: 1.2,
    accentColor: '#cfd3d8',
    fallbackColor: '#9ea3aa',
    texture: 'textures/2k_moon.jpg',
    hdTexture: 'textures/hd/4k_moon.jpg',
  },
  {
    id: 'mars',
    name: { ru: 'Марс', en: 'Mars' },
    type: { ru: 'Каменная планета', en: 'Terrestrial Planet' },
    description: {
      ru: 'Холодная пустынная планета, чей рыжий оттенок вызван обилием оксида железа в пыли. На Марсе сохранились высохшие русла древних рек, полярные ледяные шапки и крупнейшие вулканы системы.',
      en: 'A cold desert world whose rusty hue comes from iron oxide dust. Mars preserves ancient dry riverbeds, polar ice caps, and the tallest volcanoes in the Solar System.',
    },
    fact: {
      ru: 'Потухший вулкан Олимп на Марсе поднимается почти на 22 км — он более чем в два раза выше Эвереста.',
      en: 'Olympus Mons on Mars rises nearly 22 km high — more than twice the height of Mount Everest.',
    },
    stats: {
      diameter: { ru: '6 779 км', en: '6,779 km' },
      distance: { ru: '227,9 млн км (1,52 а.е.)', en: '227.9M km (1.52 AU)' },
      orbitalPeriod: { ru: '687 суток', en: '687 days' },
      rotationPeriod: { ru: '24 ч 37 мин', en: '24h 37m' },
      temperature: { ru: '-63 °C (средняя)', en: '-63 °C (average)' },
      moons: { ru: '2 (Фобос и Деймос)', en: '2 (Phobos & Deimos)' },
    },
    visualRadius: 1.2,
    orbitRadius: 35.0,
    orbitSpeed: 0.8,
    rotationSpeed: 0.82,
    axialTiltDeg: 25.19,
    orbitInclinationDeg: 1.85,
    initialAngle: 5.4,
    accentColor: '#e07a5f',
    fallbackColor: '#c26148',
    texture: 'textures/2k_mars.jpg',
    hdTexture: 'textures/hd/4k_mars.jpg',
    atmosphereColor: '#d97b54',
  },
  {
    id: 'jupiter',
    name: { ru: 'Юпитер', en: 'Jupiter' },
    type: { ru: 'Газовый гигант', en: 'Gas Giant' },
    description: {
      ru: 'Крупнейшая планета Солнечной системы — её масса в 2,5 раза больше массы всех остальных планет вместе взятых. Полосатая атмосфера состоит из водорода, гелия и гигантских штормов.',
      en: 'The largest planet in the Solar System, more than twice as massive as all other planets combined. Its banded cloud decks are driven by fierce jet streams and colossal storms.',
    },
    fact: {
      ru: 'Большое Красное Пятно — гигантский антициклон шире Земли, бушующий в атмосфере Юпитера не менее 350 лет.',
      en: 'The Great Red Spot is a colossal anticyclonic storm wider than Earth that has raged for at least 350 years.',
    },
    stats: {
      diameter: { ru: '139 820 км', en: '139,820 km' },
      distance: { ru: '778,5 млн км (5,2 а.е.)', en: '778.5M km (5.2 AU)' },
      orbitalPeriod: { ru: '11,86 лет', en: '11.86 years' },
      rotationPeriod: { ru: '9 ч 55 мин', en: '9h 55m' },
      temperature: { ru: '-110 °C (облака)', en: '-110 °C (cloud tops)' },
      moons: { ru: '95 подтверждённых', en: '95 confirmed' },
    },
    visualRadius: 4.1,
    orbitRadius: 58.0,
    orbitSpeed: 0.43,
    rotationSpeed: 1.6,
    axialTiltDeg: 3.13,
    orbitInclinationDeg: 1.3,
    initialAngle: 1.5,
    accentColor: '#d9a97c',
    fallbackColor: '#c49368',
    texture: 'textures/2k_jupiter.jpg',
    hdTexture: 'textures/hd/4k_jupiter.jpg',
  },
  {
    id: 'io',
    parentId: 'jupiter',
    name: { ru: 'Ио', en: 'Io' },
    type: { ru: 'Галилеев спутник Юпитера', en: 'Galilean Moon of Jupiter' },
    description: {
      ru: 'Самое вулканически активное тело в Солнечной системе. Приливной нагрев от гравитации Юпитера и соседних спутников расплавляет недра Ио, покрывая поверхность серными озёрами и лавой.',
      en: 'The most volcanically active world in the Solar System. Tidal heating from Jupiter’s immense gravity keeps its interior molten, painting the crust in sulfur and silicate lava.',
    },
    fact: {
      ru: 'На Ио действует более 400 активных вулканов, чьи шлейфы выбрасывают газ и пыль на высоту до 500 км.',
      en: 'Io hosts over 400 active volcanoes, some blasting sulfur plumes up to 500 km into space.',
    },
    stats: {
      diameter: { ru: '3 643 км', en: '3,643 km' },
      distance: { ru: '421 700 км от Юпитера', en: '421,700 km from Jupiter' },
      orbitalPeriod: { ru: '1,77 суток', en: '1.77 days' },
      rotationPeriod: { ru: '1,77 суток (синхр.)', en: '1.77 days (locked)' },
      temperature: { ru: '-143 °C (средняя)', en: '-143 °C (average)' },
      moons: { ru: '—', en: '—' },
    },
    visualRadius: 0.36,
    orbitRadius: 5.5,
    orbitSpeed: 7.2,
    rotationSpeed: 0.4,
    axialTiltDeg: 0.05,
    orbitInclinationDeg: 0.05,
    initialAngle: 0.6,
    accentColor: '#f2d06b',
    fallbackColor: '#d9b54a',
    texture: '',
    proceduralKind: 'io',
  },
  {
    id: 'europa',
    parentId: 'jupiter',
    name: { ru: 'Европа', en: 'Europa' },
    type: { ru: 'Галилеев спутник Юпитера', en: 'Galilean Moon of Jupiter' },
    description: {
      ru: 'Ледяной мир с одной из самых гладких поверхностей в системе, испещрённой сетью бурых трещин. Под ледяной корой толщиной 15–25 км скрывается глобальный океан жидкой солёной воды.',
      en: 'An icy world with one of the smoothest surfaces in the Solar System, crisscrossed by reddish fractures. Beneath its 15–25 km ice shell lies a vast subsurface saltwater ocean.',
    },
    fact: {
      ru: 'Океан Европы содержит примерно в два раза больше жидкой воды, чем все океаны Земли вместе взятые.',
      en: 'Europa’s hidden ocean is estimated to hold roughly twice as much liquid water as all of Earth’s oceans.',
    },
    stats: {
      diameter: { ru: '3 122 км', en: '3,122 km' },
      distance: { ru: '671 100 км от Юпитера', en: '671,100 km from Jupiter' },
      orbitalPeriod: { ru: '3,55 суток', en: '3.55 days' },
      rotationPeriod: { ru: '3,55 суток (синхр.)', en: '3.55 days (locked)' },
      temperature: { ru: '-171 °C', en: '-171 °C' },
      moons: { ru: '—', en: '—' },
    },
    visualRadius: 0.32,
    orbitRadius: 6.7,
    orbitSpeed: 5.0,
    rotationSpeed: 0.35,
    axialTiltDeg: 0.1,
    orbitInclinationDeg: 0.47,
    initialAngle: 2.2,
    accentColor: '#d9d0c1',
    fallbackColor: '#c2b8a8',
    texture: '',
    proceduralKind: 'europa',
  },
  {
    id: 'ganymede',
    parentId: 'jupiter',
    name: { ru: 'Ганимед', en: 'Ganymede' },
    type: { ru: 'Галилеев спутник Юпитера', en: 'Galilean Moon of Jupiter' },
    description: {
      ru: 'Крупнейший спутник в Солнечной системе — по диаметру он превосходит планету Меркурий. Ганимед сочетает древние тёмные кратерированные области и светлые бороздчатые равнины водяного льда.',
      en: 'The largest moon in the Solar System — wider than the planet Mercury. Ganymede features a mosaic of dark ancient cratered regions and bright grooved icy terrain.',
    },
    fact: {
      ru: 'Ганимед — единственный известный спутник планеты, обладающий собственным магнитным полем и слабыми полярными сияниями.',
      en: 'Ganymede is the only moon known to generate its own intrinsic magnetic field and auroras.',
    },
    stats: {
      diameter: { ru: '5 268 км', en: '5,268 km' },
      distance: { ru: '1,07 млн км от Юпитера', en: '1.07M km from Jupiter' },
      orbitalPeriod: { ru: '7,15 суток', en: '7.15 days' },
      rotationPeriod: { ru: '7,15 суток (синхр.)', en: '7.15 days (locked)' },
      temperature: { ru: '-163 °C', en: '-163 °C' },
      moons: { ru: '—', en: '—' },
    },
    visualRadius: 0.48,
    orbitRadius: 8.1,
    orbitSpeed: 3.5,
    rotationSpeed: 0.3,
    axialTiltDeg: 0.2,
    orbitInclinationDeg: 0.2,
    initialAngle: 4.1,
    accentColor: '#b5a898',
    fallbackColor: '#998e7f',
    texture: '',
    proceduralKind: 'ganymede',
  },
  {
    id: 'callisto',
    parentId: 'jupiter',
    name: { ru: 'Каллисто', en: 'Callisto' },
    type: { ru: 'Галилеев спутник Юпитера', en: 'Galilean Moon of Jupiter' },
    description: {
      ru: 'Самый дальний и самый древний из галилеевых спутников. Его тёмная каменная и ледяная кора не менялась миллиарды лет и покрыта светлыми звёздами древних ударных кратеров.',
      en: 'The outermost and oldest of Jupiter’s Galilean moons. Its dark rock-and-ice crust has remained geologically dormant for billions of years, preserving a dense record of bright impact craters.',
    },
    fact: {
      ru: 'Валхалла — крупнейшая многокольцевая ударная структура на Каллисто — тянется в поперечнике почти на 3 800 км.',
      en: 'Valhalla, Callisto’s largest multi-ring impact basin, spans nearly 3,800 km across.',
    },
    stats: {
      diameter: { ru: '4 821 км', en: '4,821 km' },
      distance: { ru: '1,88 млн км от Юпитера', en: '1.88M km from Jupiter' },
      orbitalPeriod: { ru: '16,69 суток', en: '16.69 days' },
      rotationPeriod: { ru: '16,69 суток (синхр.)', en: '16.69 days (locked)' },
      temperature: { ru: '-139 °C', en: '-139 °C' },
      moons: { ru: '—', en: '—' },
    },
    visualRadius: 0.44,
    orbitRadius: 9.6,
    orbitSpeed: 2.3,
    rotationSpeed: 0.25,
    axialTiltDeg: 0.2,
    orbitInclinationDeg: 0.19,
    initialAngle: 5.5,
    accentColor: '#8d857d',
    fallbackColor: '#6f6963',
    texture: '',
    proceduralKind: 'callisto',
  },
  {
    id: 'saturn',
    name: { ru: 'Сатурн', en: 'Saturn' },
    type: { ru: 'Газовый гигант', en: 'Gas Giant' },
    description: {
      ru: 'Жемчужина Солнечной системы, знаменитая грандиозной системой колец из миллиардов частиц водяного льда и каменной пыли. На его северном полюсе бушует устойчивый шестиугольный вихрь.',
      en: 'The jewel of the Solar System, celebrated for its dazzling ring system made of billions of ice and dust particles. A persistent hexagonal jet stream crowns its north pole.',
    },
    fact: {
      ru: 'Средняя плотность Сатурна ниже плотности воды (0,69 г/см³) — это единственная планета системы, которая легче воды.',
      en: 'Saturn’s average density is lower than liquid water (0.69 g/cm³) — the least dense planet in the Solar System.',
    },
    stats: {
      diameter: { ru: '116 460 км', en: '116,460 km' },
      distance: { ru: '1,43 млрд км (9,54 а.е.)', en: '1.43B km (9.54 AU)' },
      orbitalPeriod: { ru: '29,45 лет', en: '29.45 years' },
      rotationPeriod: { ru: '10 ч 33 мин', en: '10h 33m' },
      temperature: { ru: '-140 °C (облака)', en: '-140 °C (cloud tops)' },
      moons: { ru: '146 подтверждённых', en: '146 confirmed' },
    },
    visualRadius: 3.45,
    orbitRadius: 80.0,
    orbitSpeed: 0.32,
    rotationSpeed: 1.45,
    axialTiltDeg: 26.73,
    orbitInclinationDeg: 2.49,
    initialAngle: 3.6,
    accentColor: '#e5cc99',
    fallbackColor: '#d6bc87',
    texture: 'textures/2k_saturn.jpg',
    hdTexture: 'textures/hd/4k_saturn.jpg',
    ring: {
      innerRadius: 4.4,
      outerRadius: 8.6,
      texture: 'textures/2k_saturn_ring_alpha.png',
      hdTexture: 'textures/hd/4k_saturn_ring_alpha.png',
      opacity: 0.94,
    },
  },
  {
    id: 'titan',
    parentId: 'saturn',
    name: { ru: 'Титан', en: 'Titan' },
    type: { ru: 'Спутник Сатурна', en: 'Moon of Saturn' },
    description: {
      ru: 'Крупнейший спутник Сатурна и единственный спутник в Солнечной системе с плотной золотистой атмосферой. На поверхности текут реки и плещутся озёра из жидкого метана и этана.',
      en: 'Saturn’s largest moon and the only moon in the Solar System with a dense golden atmosphere. Its frozen landscape hosts rivers, rain, and seas of liquid methane and ethane.',
    },
    fact: {
      ru: 'Атмосферное давление у поверхности Титана в 1,45 раза выше земного — там можно было бы летать на крыльях, привязанных к рукам.',
      en: 'Titan’s surface atmospheric pressure is 1.45× Earth’s, making its air thick enough that humans could fly with strapped-on wings.',
    },
    stats: {
      diameter: { ru: '5 149 км', en: '5,149 km' },
      distance: { ru: '1,22 млн км от Сатурна', en: '1.22M km from Saturn' },
      orbitalPeriod: { ru: '15,95 суток', en: '15.95 days' },
      rotationPeriod: { ru: '15,95 суток (синхр.)', en: '15.95 days (locked)' },
      temperature: { ru: '-179 °C', en: '-179 °C' },
      moons: { ru: '—', en: '—' },
    },
    visualRadius: 0.48,
    orbitRadius: 10.4,
    orbitSpeed: 2.8,
    rotationSpeed: 0.22,
    axialTiltDeg: 0.3,
    orbitInclinationDeg: 0.35,
    initialAngle: 1.4,
    accentColor: '#e6a855',
    fallbackColor: '#d18e3b',
    texture: '',
    proceduralKind: 'titan',
    atmosphereColor: '#f0a643',
  },
  {
    id: 'uranus',
    name: { ru: 'Уран', en: 'Uranus' },
    type: { ru: 'Ледяной гигант', en: 'Ice Giant' },
    description: {
      ru: 'Бледно-бирюзовый ледяной гигант, чья атмосфера богата метаном, поглощающим красный свет. Уран обладает тонкими тёмными кольцами и вращается практически «лежа на боку».',
      en: 'A pale cyan ice giant whose methane-rich upper atmosphere absorbs red sunlight. Uranus hosts faint dark rings and spins almost sideways along its orbital path.',
    },
    fact: {
      ru: 'Наклон оси Урана составляет 97,8°, поэтому каждый из его полюсов 42 года подряд освещён Солнцем, а затем 42 года погружён во тьму.',
      en: 'Uranus is tilted at 97.8°, causing each pole to experience 42 continuous years of sunlight followed by 42 years of darkness.',
    },
    stats: {
      diameter: { ru: '50 724 км', en: '50,724 km' },
      distance: { ru: '2,87 млрд км (19,2 а.е.)', en: '2.87B km (19.2 AU)' },
      orbitalPeriod: { ru: '84 года', en: '84 years' },
      rotationPeriod: { ru: '17 ч 14 мин (ретрогр.)', en: '17h 14m (retrograde)' },
      temperature: { ru: '-195 °C', en: '-195 °C' },
      moons: { ru: '28 подтверждённых', en: '28 confirmed' },
    },
    visualRadius: 2.3,
    orbitRadius: 98.0,
    orbitSpeed: 0.22,
    rotationSpeed: -1.1,
    axialTiltDeg: 97.77,
    orbitInclinationDeg: 0.77,
    initialAngle: 0.4,
    accentColor: '#7fd8e6',
    fallbackColor: '#6bc4d4',
    texture: 'textures/2k_uranus.jpg',
    ring: {
      innerRadius: 3.0,
      outerRadius: 4.3,
      color: '#9de3ee',
      opacity: 0.34,
    },
  },
  {
    id: 'neptune',
    name: { ru: 'Нептун', en: 'Neptune' },
    type: { ru: 'Ледяной гигант', en: 'Ice Giant' },
    description: {
      ru: 'Самая дальняя крупная планета Солнечной системы — глубокий синий мир, открытый сначала математическими расчётами по возмущениям орбиты Урана. Здесь дуют самые быстрые ветры в системе.',
      en: 'The farthest known major planet — a deep azure ice giant first discovered through mathematical predictions before ever being seen. It hosts the fastest winds in the Solar System.',
    },
    fact: {
      ru: 'С момента открытия в 1846 году Нептун успел завершить лишь один полный оборот вокруг Солнца (в 2011 году).',
      en: 'Since its discovery in 1846, Neptune completed its very first full orbit around the Sun only in 2011.',
    },
    stats: {
      diameter: { ru: '49 244 км', en: '49,244 km' },
      distance: { ru: '4,50 млрд км (30,1 а.е.)', en: '4.50B km (30.1 AU)' },
      orbitalPeriod: { ru: '164,8 года', en: '164.8 years' },
      rotationPeriod: { ru: '16 ч 6 мин', en: '16h 06m' },
      temperature: { ru: '-200 °C', en: '-200 °C' },
      moons: { ru: '16 подтверждённых', en: '16 confirmed' },
    },
    visualRadius: 2.2,
    orbitRadius: 112.0,
    orbitSpeed: 0.17,
    rotationSpeed: 1.15,
    axialTiltDeg: 28.32,
    orbitInclinationDeg: 1.77,
    initialAngle: 4.9,
    accentColor: '#4c7dff',
    fallbackColor: '#3661d9',
    texture: 'textures/2k_neptune.jpg',
    atmosphereColor: '#4c7dff',
  },
  {
    id: 'pluto',
    name: { ru: 'Плутон', en: 'Pluto' },
    type: { ru: 'Карликовая планета (пояс Койпера)', en: 'Dwarf Planet (Kuiper Belt)' },
    description: {
      ru: 'Крупнейшая по размерам карликовая планета пояса Койпера. Миссия «Новые горизонты» открыла на нём ледяные горы из водяного льда, равнины из замёрзшего азота и знаменитое светлое «сердце» — область Томбо.',
      en: 'The largest known dwarf planet in the Kuiper Belt by volume. NASA’s New Horizons mission revealed towering water-ice mountains, nitrogen glaciers, and the iconic heart-shaped Tombaugh Regio.',
    },
    fact: {
      ru: 'Орбита Плутона наклонена к плоскости эклиптики на 17,2°, а его крупнейший спутник Харон настолько велик, что они вращаются вокруг общего центра масс вне поверхности Плутона.',
      en: 'Pluto’s orbit is tilted 17.2° to the ecliptic, and its moon Charon is so massive that both orbit a shared barycenter in space outside Pluto.',
    },
    stats: {
      diameter: { ru: '2 377 км', en: '2,377 km' },
      distance: { ru: '5,91 млрд км (39,5 а.е.)', en: '5.91B km (39.5 AU)' },
      orbitalPeriod: { ru: '247,9 года', en: '247.9 years' },
      rotationPeriod: { ru: '6,39 суток (ретрогр.)', en: '6.39 days (retrograde)' },
      temperature: { ru: '-229 °C', en: '-229 °C' },
      moons: { ru: '5 (Харон и др.)', en: '5 (Charon & others)' },
    },
    visualRadius: 0.72,
    orbitRadius: 126.0,
    orbitSpeed: 0.11,
    rotationSpeed: -0.18,
    axialTiltDeg: 122.5,
    orbitInclinationDeg: 17.16,
    initialAngle: 2.1,
    accentColor: '#d9c5b2',
    fallbackColor: '#b59f8c',
    texture: '',
    proceduralKind: 'pluto',
  },
];

export function getBodyById(id: CelestialBodyId): CelestialBodyData | undefined {
  return SOLAR_SYSTEM_BODIES.find((b) => b.id === id);
}

export function getChildrenOfBody(parentId: CelestialBodyId): CelestialBodyData[] {
  return SOLAR_SYSTEM_BODIES.filter((b) => b.parentId === parentId);
}
