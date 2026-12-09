import type { LocalizedText } from '../i18n/translations';
import type { CelestialBodyId } from './solarSystemData';

export interface CelestialBodyDetails {
  overview: LocalizedText;
  atmosphere: LocalizedText;
  structure: LocalizedText;
  exploration: LocalizedText;
  facts: LocalizedText[];
}

export const PLANET_DETAILS: Record<CelestialBodyId, CelestialBodyDetails> = {
  sun: {
    overview: {
      ru: 'Солнце — звезда главной последовательности спектрального класса G2V, сформировавшаяся около 4,6 миллиарда лет назад из гравитационно сжавшегося газопылевого облака. Его излучение задаёт климат, фотосинтез и динамику магнитосфер всех планет системы.',
      en: 'The Sun is a G2V main-sequence star formed roughly 4.6 billion years ago from a collapsing molecular cloud. Its electromagnetic output drives planetary climates, photosynthesis, and the heliosphere.',
    },
    atmosphere: {
      ru: 'Состоит примерно на 73% из водорода и 25% из гелия. Видимая фотосфера (~5 500 °C) покрыта гранулами конвекции и тёмными магнитными пятнами; над ней лежат хромосфера и корона, разогретая до миллионов градусов и рождающая солнечный ветер.',
      en: 'Composed of roughly 73% hydrogen and 25% helium. The visible photosphere (~5,500 °C) seethes with convection granules and magnetic sunspots beneath the chromosphere and a million-degree corona that launches the solar wind.',
    },
    structure: {
      ru: 'В термоядерном ядре температура достигает 15 млн °C, а давление в 250 млрд раз выше земного. Выше располагаются зона лучистого переноса и конвективная зона, где горячая плазма поднимается к поверхности за несколько недель.',
      en: 'Inside its fusion core, temperatures reach 15 million °C under 250 billion times Earth’s atmospheric pressure. Energy travels outward through the radiative zone and the turbulent convective zone.',
    },
    exploration: {
      ru: 'Солнечную активность непрерывно отслеживают SOHO и SDO, а зонд NASA Parker Solar Probe ныряет прямо в верхние слои солнечной короны и уже сблизился со звездой на рекордные 6,1 млн км. Европейский Solar Orbiter впервые снимает полюса Солнца.',
      en: 'Solar activity is monitored continuously by SOHO and SDO, while NASA’s Parker Solar Probe flies directly through the upper corona and ESA’s Solar Orbiter captures the first close-up views of the Sun’s poles.',
    },
    facts: [
      {
        ru: 'Фотону требуется всего ~8 минут 20 секунд, чтобы долететь от поверхности Солнца до Земли, но десятки тысяч лет — чтобы пробиться из ядра до фотосферы.',
        en: 'Sunlight reaches Earth in 8 minutes 20 seconds, yet individual photons take tens of thousands of years to diffuse from the core to the surface.',
      },
      {
        ru: 'Из-за плазменной природы экватор Солнца вращается быстрее полюсов: оборот на экваторе занимает около 25 суток, а у полюсов — до 35 суток.',
        en: 'Because it is made of plasma, the Sun rotates faster at its equator (~25 days) than near its poles (~35 days).',
      },
      {
        ru: 'Магнитный цикл Солнца длится около 11 лет (полная смена полярности — 22 года), вызывая вспышки, выбросы корональной массы и полярные сияния на Земле.',
        en: 'The solar magnetic cycle peaks roughly every 11 years, driving solar flares, coronal mass ejections, and dazzling auroras across Earth.',
      },
    ],
  },
  mercury: {
    overview: {
      ru: 'Меркурий — самая быстрая планета Солнечной системы, несущаяся по вытянутой эллиптической орбите со средней скоростью 47,4 км/с. Его год длится всего 88 земных суток, а ось почти не наклонена (0,03°), поэтому времён года на нём нет.',
      en: 'Mercury is the fastest-orbiting planet, racing along an eccentric path at an average 47.4 km/s. With an axial tilt of just 0.03°, it experiences practically no seasons.',
    },
    atmosphere: {
      ru: 'Плотную атмосферу планета не удерживает — её окружает сверхтонкая экзосфера из атомов кислорода, натрия и гелия, выбитых солнечным ветром. Поверхность испещрена древними кратерами и гигантскими уступами — эскарпами, возникшими при сжатии остывающей коры.',
      en: 'Lacking a dense atmosphere, Mercury has only a tenuous exosphere of sodium, oxygen, and helium atoms sputtered by the solar wind. Its ancient cratered crust is scarred by towering lobate scarps formed as the planet shrank.',
    },
    structure: {
      ru: 'Меркурий выделяется аномально огромным металлическим ядром, которое занимает около 85% радиуса планеты и частично остаётся расплавленным, генерируя слабое магнитное поле (~1% от земного).',
      en: 'Mercury possesses an extraordinarily massive iron-rich core spanning roughly 85% of the planet’s radius, partly molten and sustaining a weak global magnetic field (~1% of Earth’s strength).',
    },
    exploration: {
      ru: 'Первым планету снял Mariner 10 (1974–1975), а в 2011–2015 годах аппарат MESSENGER выполнил полную картографию и обнаружил водяной лёд в вечной тени полярных кратеров. Сейчас к Меркурию летит совместная миссия BepiColombo (выход на орбиту — в конце 2026 года).',
      en: 'Mariner 10 imaged nearly half of Mercury in the 1970s, and MESSENGER orbited from 2011 to 2015, revealing water ice inside permanently shadowed polar craters. The ESA–JAXA BepiColombo mission is en route.',
    },
    facts: [
      {
        ru: 'Равнина Жары (Caloris Basin) шириной около 1 550 км — один из крупнейших ударных бассейнов в Солнечной системе; удар вызвал хаотический рельеф на противоположной стороне планеты.',
        en: 'The 1,550 km Caloris Basin is one of the largest impact craters in the Solar System, sending seismic waves that crumpled terrain on the exact opposite side.',
      },
      {
        ru: 'Несмотря на близость к Солнцу, на дне полярных кратеров температура никогда не поднимается выше -170 °C, сохраняя залежи чистого льда.',
        en: 'Even though Mercury orbits closest to the Sun, permanently shadowed craters near its poles stay below -170 °C and harbor water ice.',
      },
      {
        ru: 'Меркурий заперт в орбитально-вращательном резонансе 3:2: за каждые два оборота вокруг Солнца он успевает повернуться вокруг своей оси ровно три раза.',
        en: 'Mercury is locked in a 3:2 spin–orbit resonance, rotating three times on its axis for every two revolutions around the Sun.',
      },
    ],
  },
  venus: {
    overview: {
      ru: 'Венеру часто называют «сестрой-близнецом» Земли из-за почти одинакового размера и массы (81,5% земной), но её эволюция пошла по сценарию неконтролируемого парникового эффекта, превратив мир в раскалённую пустыню.',
      en: 'Often called Earth’s twin for its similar size and mass (81.5% of Earth’s), Venus underwent a runaway greenhouse catastrophe that turned it into the hottest planet in the Solar System.',
    },
    atmosphere: {
      ru: 'Атмосфера состоит на 96,5% из углекислого газа и укрыта плотным слоем облаков из серной кислоты. Давление у поверхности достигает 92 атмосфер (как на глубине 900 м в океане Земли), а температура около +465 °C выше температуры плавления свинца.',
      en: 'Its 96.5% CO₂ atmosphere is shrouded in opaque sulfuric-acid clouds, crushing the surface under 92 bars of pressure (like 900 m deep in Earth’s oceans) and roasting rock at +465 °C — hotter than Mercury.',
    },
    structure: {
      ru: 'Под базальтовой корой и силикатной мантией скрыто крупное железное ядро. Из-за крайне медленного ретроградного вращения (243 суток) у Венеры нет заметного собственного динамо-магнитного поля — атмосферу от сдувания защищает лишь наведённая ионосфера.',
      en: 'Beneath its volcanic basalt plains and silicate mantle lies an iron core. Because Venus spins backward only once every 243 Earth days, it lacks an internal magnetic dipole.',
    },
    exploration: {
      ru: 'Советские аппараты серии «Венера» (особенно «Венера-7, -9, -13») впервые совершили посадку на другую планету и передали цветные панорамы раскалённого базальта. Зонд NASA Magellan провёл радарную съёмку 98% поверхности, а в 2030-х готовятся миссии VERITAS, DAVINCI и EnVision.',
      en: 'The Soviet Venera landers achieved the first soft landings on another planet and transmitted surface panoramas, while NASA’s Magellan mapped 98% of the surface by radar. Upcoming missions include VERITAS, DAVINCI, and EnVision.',
    },
    facts: [
      {
        ru: 'Венера вращается вокруг своей оси в обратную сторону — на ней Солнце встаёт на западе и садится на востоке.',
        en: 'Venus rotates backward (retrograde) relative to most planets, meaning the Sun rises in the west and sets in the east.',
      },
      {
        ru: 'Сутки на Венере (звёздный оборот 243 земных дня) длиннее её собственного года (224,7 земных дня).',
        en: 'A sidereal day on Venus (243 Earth days) lasts longer than a Venusian year (224.7 Earth days).',
      },
      {
        ru: 'На высоте 50–55 км в облаках Венеры давление и температура (~20–30 °C) наиболее близки к земным условиям во всей Солнечной системе.',
        en: 'Around 50–55 km above the surface, temperatures (~20–30 °C) and pressure (~1 bar) are remarkably Earth-like.',
      },
      {
        ru: 'Недавно при повторном анализе радаров Magellan учёные обнаружили активные вулканические жерла, менявшие форму всего за несколько месяцев.',
        en: 'Re-analysis of Magellan radar data revealed a volcanic vent that visibly changed shape over eight months, proving Venus is still volcanically active.',
      },
    ],
  },
  earth: {
    overview: {
      ru: 'Земля — крупнейшая из планет земной группы и единственный известный мир в обитаемой зоне звезды, где на поверхности стабильно текут океаны жидкой воды и существует богатая биосфера.',
      en: 'Earth is the largest terrestrial planet and the only known world orbiting in a stellar habitable zone with persistent liquid oceans and a thriving biosphere.',
    },
    atmosphere: {
      ru: 'Азотно-кислородная атмосфера (78% N₂, 21% O₂) поддерживается живыми организмами, смягчает суточные перепады температур, сжигает большинство метеороидов и вместе с озоновым слоем экранирует жёсткий солнечный ультрафиолет.',
      en: 'Its nitrogen–oxygen atmosphere (78% N₂, 21% O₂) is continually refreshed by life, moderates surface temperatures, burns up incoming meteoroids, and shields the surface from UV radiation via the ozone layer.',
    },
    structure: {
      ru: 'Подвижные литосферные плиты скользят по вязкой мантии, вызывая континентальный дрейф, горообразование и круговорот углерода. Конвекция во внешнем жидком железоникелевом ядре генерирует мощное магнитное поле, защищающее атмосферу от солнечного ветра.',
      en: 'Tectonic plates drift atop a convecting silicate mantle, recycling crust and regulating the carbon cycle. Convection inside a liquid iron–nickel outer core generates a global magnetosphere that deflects the solar wind.',
    },
    exploration: {
      ru: 'Околоземная орбита стала домом для сотен спутников дистанционного зондирования (Landsat, Sentinel, GOES, ГЛОНАСС/GPS) и Международной космической станции (МКС), где с 2000 года непрерывно работают космонавты.',
      en: 'Earth is continuously monitored by fleets of weather and climate satellites (Landsat, Copernicus Sentinel, GOES) and serves as home base for the International Space Station, continuously crewed since 2000.',
    },
    facts: [
      {
        ru: 'Более 71% поверхности Земли покрыто водой, но по объёму вся вода океанов составляет меньше 0,1% от общей массы планеты.',
        en: 'Liquid water covers over 71% of Earth’s surface, yet accounts for less than 0.1% of the planet’s total mass.',
      },
      {
        ru: 'Ось вращения наклонена на 23,44°, а стабилизирует этот наклон именно массивная Луна — без неё климат испытывал бы хаотические скачки.',
        en: 'Earth’s 23.44° axial tilt — stabilized by the gravitational pull of our unusually large Moon — gives us mild, predictable seasons.',
      },
      {
        ru: 'Самая глубокая точка океана — Бездна Челленджера (~10 935 м) — глубже, чем высота Эвереста над уровнем моря (8 849 м).',
        en: 'The ocean’s Challenger Deep (~10,935 m) plunges deeper below sea level than Mount Everest rises above it (8,849 m).',
      },
    ],
  },
  moon: {
    overview: {
      ru: 'Луна — пятый по величине спутник в Солнечной системе и крупнейший относительно своей планеты (около четверти диаметра Земли). Вероятно, она образовалась 4,5 млрд лет назад в результате касательного столкновения прото-Земли с телом размером с Марс (Тейей).',
      en: 'The Moon is the fifth-largest satellite in the Solar System and by far the largest relative to its host planet (over a quarter of Earth’s diameter), likely born 4.5 billion years ago from a giant impact with a Mars-sized protoplanet.',
    },
    atmosphere: {
      ru: 'Луна окружена лишь разреженной экзосферой, поэтому небо на ней всегда чёрное даже днём. Поверхность делится на светлые гористые материки (анортозит) и тёмные базальтовые «моря» — застывшие миллиарды лет назад лавовые равнины.',
      en: 'Surrounded only by an ultra-thin exosphere, the Moon has pitch-black daytime skies. Its surface contrasts bright, heavily cratered anorthosite highlands with dark basaltic maria — ancient frozen lava plains.',
    },
    structure: {
      ru: 'Сейсмометры миссий «Аполлон» показали наличие твёрдого внутреннего и частично расплавленного внешнего железного ядра, а также толстой мантии и коры (до 60 км на обратной стороне). Глубоко под реголитом обнаружены локальные «лунотрясения».',
      en: 'Apollo seismometers revealed a small iron core (solid inner, fluid outer), a thick silicate mantle, and an asymmetric crust that is significantly thicker on the far side.',
    },
    exploration: {
      ru: 'Единственное небесное тело за пределами Земли, на которое ступал человек: с 1969 по 1972 год 12 астронавтов программ «Аполлон» доставили 382 кг грунта. Советские «Луноходы» и китайские аппараты «Чанъэ» (включая «Чанъэ-6» с обратной стороны Луны) продолжили исследования, а программа Artemis готовит возвращение людей.',
      en: 'The only world beyond Earth walked by humans: 12 Apollo astronauts returned 382 kg of lunar samples. Soviet Lunokhod rovers, China’s Chang’e missions (returning far-side samples), and NASA’s Artemis program continue lunar exploration.',
    },
    facts: [
      {
        ru: 'Из-за приливного захвата Луна всегда обращена к Земле одной стороной, хотя из-за либраций с Земли можно увидеть около 59% её поверхности.',
        en: 'Tidal locking keeps the same lunar hemisphere facing Earth, though orbital librations let us glimpse about 59% of the Moon’s surface over time.',
      },
      {
        ru: 'Приливное трение ежегодно замедляет вращение Земли и отодвигает Луну примерно на 3,8 сантиметра — это точно измеряется лазерами и уголковыми отражателями.',
        en: 'Tidal friction gradually slows Earth’s rotation and pushes the Moon ~3.8 cm farther away every year, tracked via laser retroreflectors.',
      },
      {
        ru: 'Бассейн Южный полюс — Эйткен диаметром ~2 500 км и глубиной до 8 км является одним из крупнейших древних кратеров во всей Солнечной системе.',
        en: 'The South Pole–Aitken basin spans roughly 2,500 km across and plunges up to 8 km deep, ranking among the largest impact craters in the Solar System.',
      },
    ],
  },
  mars: {
    overview: {
      ru: 'Марс — холодная пустынная планета со сменой времён года, полярными шапками и самыми выразительными геологическими гигантами системы. Миллиарды лет назад по его руслам текли реки и плескались озёра жидкой воды.',
      en: 'Mars is a cold desert world with Earth-like seasons, polar ice caps, and colossal volcanoes. Dried river deltas and lakebeds show that liquid water once flowed freely across its ancient surface.',
    },
    atmosphere: {
      ru: 'Разреженная атмосфера (около 0,6% земного давления) на 95% состоит из CO₂, но всё же разгоняет глобальные пылевые бури, способные укутать планету на месяцы. Ржавый оттенок пейзажам придаёт пыль оксида железа.',
      en: 'Its thin 95% CO₂ atmosphere (~0.6% of Earth’s pressure) still fuels planet-encircling dust storms. Iron-oxide dust gives the Martian deserts their signature rust-red hue.',
    },
    structure: {
      ru: 'Данные посадочного модуля InSight показали, что у Марса относительно крупное, преимущественно жидкое ядро (~1 830 км в радиусе), богатое лёгкими элементами, а кора толщиной 40–70 км почти не разбита на движущиеся тектонические плиты.',
      en: 'NASA’s InSight lander measured a surprisingly large liquid iron-alloy core (~1,830 km radius) and a thick, rigid crust lacking active plate tectonics — allowing volcanoes to grow to monumental heights.',
    },
    exploration: {
      ru: 'Самая изученная планета после Земли: на поверхности трудились марсоходы Sojourner, Spirit, Opportunity, Curiosity (с 2012 года) и Perseverance с первым марсианским вертолётом Ingenuity, совершившим 72 полёта.',
      en: 'The most thoroughly explored planet after Earth: rovers Spirit, Opportunity, Curiosity, and Perseverance — paired with the Ingenuity helicopter (72 flights) — have unveiled Mars’s watery past.',
    },
    facts: [
      {
        ru: 'Каньонная система Долины Маринер протянулась более чем на 4 000 км и достигает глубины 7 км — в земных масштабах она пересекла бы всю Европу или США.',
        en: 'Valles Marineris stretches over 4,000 km long and plunges up to 7 km deep — roughly the width of the continental United States.',
      },
      {
        ru: 'Потухший вулкан Олимп высотой 21,9 км и диаметром основания ~600 км почти втрое выше Эвереста.',
        en: 'Olympus Mons towers 21.9 km high with a 600 km base, making it nearly three times taller than Mount Everest.',
      },
      {
        ru: 'На Марсе закаты выглядят голубоватыми: мелкая пыль рассеивает красный свет под большими углами, пропуская к наблюдателю синие лучи около Солнца.',
        en: 'Sunsets on Mars glow an eerie twilight blue because fine atmospheric dust scatters red light away while letting blue light travel forward near the Sun.',
      },
    ],
  },
  jupiter: {
    overview: {
      ru: 'Юпитер — «король планет»: его масса более чем в 2,5 раза превышает массу всех остальных планет Солнечной системы вместе взятых. Своей мощной гравитацией он формировал архитектуру пояса астероидов и не раз перехватывал блуждающие кометы.',
      en: 'Jupiter is the king of planets, holding more than 2.5 times the mass of all other Solar System planets combined. Its gravity sculpted the asteroid belt and deflects many incoming comets.',
    },
    atmosphere: {
      ru: 'Полосатая верхняя атмосфера из водорода, гелия, аммиака и гидросульфида аммония разделена на светлые зоны и тёмные пояса, где бушуют струйные течения скоростью свыше 500 км/ч. Знаменитое Большое Красное Пятно — антициклон шире Земли, наблюдаемый уже более 300 лет.',
      en: 'Ammonia and ammonium-hydrosulfide clouds form alternating belts and zones whipped by 500+ km/h jet streams. The Great Red Spot is a centuries-old anticyclonic storm larger than Earth.',
    },
    structure: {
      ru: 'Твёрдой поверхности у газового гиганта нет: по мере погружения давление в миллионы атмосфер сжимает водород в жидкий металлический океан, проводящий электричество и порождающий гигантское магнитное поле, в 20 000 раз мощнее земного.',
      en: 'Jupiter has no solid ground; extreme pressures crush hydrogen deeper down into a vast ocean of electrically conducting liquid metallic hydrogen around a diffuse heavy-element core, powering an enormous magnetosphere.',
    },
    exploration: {
      ru: 'После пролётов Pioneer 10/11, Voyager 1/2 и орбитального зонда Galileo (спустившего спускаемый зонд в облака в 1995 году) с 2016 года планету изучает миссия NASA Juno, заглядывая под плотный покров облаков с помощью гравиметрии и микроволн.',
      en: 'Following Pioneer, Voyager, and the Galileo orbiter (which dropped an atmospheric probe in 1995), NASA’s Juno spacecraft has been mapping Jupiter’s deep gravity, magnetic field, and polar cyclones since 2016.',
    },
    facts: [
      {
        ru: 'Несмотря на колоссальные размеры, сутки на Юпитере самые короткие в Солнечной системе — всего 9 часов 55 минут, из-за чего планета заметно сплюснута у полюсов.',
        en: 'Jupiter spins faster than any other planet, completing a day in just 9 hours 55 minutes and visibly bulging at its equator.',
      },
      {
        ru: 'Вокруг Юпитера открыто уже 95 подтверждённых спутников, а также слабые тёмные кольца из мелкой пыли, выбитой с внутренних лун.',
        en: 'Jupiter boasts 95 confirmed moons plus a faint system of dark dust rings kicked off its innermost moons by micrometeoroids.',
      },
      {
        ru: 'На полюсах Юпитера зонд Juno открыл удивительные геометрические «хороводы» из 5–8 гигантских циклонов, вращающихся вокруг центрального вихря.',
        en: 'NASA’s Juno discovered geometric clusters of giant cyclones arranged in stable pentagons and octagons around Jupiter’s poles.',
      },
    ],
  },
  io: {
    overview: {
      ru: 'Ио — самый внутренний из четырёх галилеевых спутников Юпитера и самое вулканически активное тело Солнечной системы. Его облик непрерывно обновляется сотнями действующих кальдер и лавовых озёр.',
      en: 'Io is the innermost Galilean moon of Jupiter and the most volcanically active world in the Solar System, continuously resurfaced by hundreds of active calderas and glowing lava lakes.',
    },
    atmosphere: {
      ru: 'Чрезвычайно тонкая атмосфера из диоксида серы (SO₂), выбрасываемого вулканами; при уходе в тень Юпитера газ частично вымерзает прямо на поверхность. Поверхность пестрит оттенками жёлтого, оранжевого и красного от соединений серы.',
      en: 'Its ultra-thin sulfur-dioxide (SO₂) atmosphere is fed by volcanic plumes and partly freezes out as frost whenever Io passes into Jupiter’s shadow. Sulfur compounds paint the surface yellow, orange, and red.',
    },
    structure: {
      ru: 'Находится в орбитальном резонансе Лапласа 4:2:1 с Европой и Ганимедом. Гравитация Юпитера буквально «разминает» силикатную мантию Ио приливным трением, поднимая твёрдую кору на десятки метров и расплавляя недра вокруг железного ядра.',
      en: 'Locked in a 4:2:1 Laplace resonance with Europa and Ganymede, Io suffers intense tidal flexing from Jupiter that lifts its crust by tens of meters and heats a global magma-rich mantle around an iron core.',
    },
    exploration: {
      ru: 'Первые вулканические плюмы заснял Voyager 1 в 1979 году; позже Galileo и Juno пролетали всего в 1 500 км от поверхности, сфотографировав озеро Патера Локи и шлейфы пепла высотой сотни километров.',
      en: 'Voyager 1 shocked scientists by capturing active plumes in 1979; Galileo and more recently NASA’s Juno flew as close as 1,500 km, imaging glowing lava lakes like Loki Patera.',
    },
    facts: [
      {
        ru: 'На Ио насчитывается более 400 действующих вулканов — фонтаны некоторых из них взлетают на высоту до 300–400 км в космический вакуум.',
        en: 'Io hosts over 400 active volcanoes, some blasting umbrella-shaped plumes 300–400 km high into space.',
      },
      {
        ru: 'За счёт приливного разогрева температура лавы в горячих точках Ио превышает +1 600 °C — горячее современных земных базальтовых извержений.',
        en: 'Some silicate lava flows on Io erupt at temperatures above 1,600 °C — hotter than any modern lava on Earth.',
      },
      {
        ru: 'Вдоль орбиты Ио тянется гигантский светящийся тор из ионизированной плазмы, вызывающий яркие ультрафиолетовые полярные сияния на самом Юпитере.',
        en: 'Escaping volcanic gases feed a giant glowing plasma torus along Io’s orbit, generating powerful auroral footprints on Jupiter.',
      },
    ],
  },
  europa: {
    overview: {
      ru: 'Европа — немного меньше нашей Луны, но считается одним из главных кандидатов на существование внеземной жизни. Под её гладким ледяным панцирем плещется огромный солёный океан жидкой воды.',
      en: 'Slightly smaller than Earth’s Moon, Europa is one of the top astrobiological targets in the Solar System because a vast global saltwater ocean lies hidden beneath its bright icy shell.',
    },
    atmosphere: {
      ru: 'Имеет сверхтонкую кислородную экзосферу, возникающую, когда жёсткая радиация Юпитера расщепляет молекулы водяного льда. Поверхность почти лишена крупных кратеров — лёд постоянно трескается, сдвигается и обновляется бурыми минеральными разломами (линеями).',
      en: 'Radiation from Jupiter splits surface water molecules into a tenuous oxygen exosphere. Europa’s icy crust is among the smoothest surfaces in the Solar System, crisscrossed by reddish-brown ridges and fractured chaos terrain.',
    },
    structure: {
      ru: 'Под слоем водного льда толщиной около 15–25 км, по данным магнитометров Galileo, скрыт глобальный солёный океан глубиной до 100 км, лежащий прямо на каменистой силикатной мантии — возможно, с гидротермальными источниками на дне.',
      en: 'Magnetic induction measurements by Galileo point to a salty ocean up to 100 km deep beneath a 15–25 km ice shell, resting directly on a rocky seafloor that may host hydrothermal vents.',
    },
    exploration: {
      ru: 'Миссия Galileo раскрыла строение льда и признаки подлёдного океана. В октябре 2024 года стартовал флагманский аппарат NASA Europa Clipper (прибытие в 2030 году), который совершит около 50 близких пролётов для радарного зондирования льда.',
      en: 'Galileo uncovered compelling magnetic evidence for the subsurface ocean. Launched in October 2024, NASA’s Europa Clipper (arriving 2030) will perform nearly 50 close flybys with ice-penetrating radar.',
    },
    facts: [
      {
        ru: 'Океан Европы, по оценкам планетологов, содержит примерно вдвое больше жидкой воды, чем все океаны Земли вместе взятые.',
        en: 'Europa’s hidden ocean is estimated to hold roughly twice as much liquid water as all of Earth’s oceans combined.',
      },
      {
        ru: 'Ультрафиолетовые наблюдения телескопа «Хаббл» зафиксировали возможные гейзеры водяного пара, прорывающиеся сквозь трещины у южного полюса.',
        en: 'Hubble ultraviolet observations have spotted tentative plumes of water vapor venting from fractures near Europa’s south pole.',
      },
      {
        ru: 'Ледяная кора Европы настолько молода по геологическим меркам, что её средний возраст оценивается всего в 40–90 миллионов лет.',
        en: 'Tectonic resurfacing keeps Europa’s icy crust astonishingly young — averaging just 40 to 90 million years old.',
      },
    ],
  },
  ganymede: {
    overview: {
      ru: 'Ганимед — крупнейший спутник в Солнечной системе: по диаметру (5 268 км) он превосходит даже планету Меркурий и Плутон. Если бы Ганимед вращался вокруг Солнца, а не Юпитера, его классифицировали бы как полноценную планету.',
      en: 'Ganymede is the largest moon in the Solar System: at 5,268 km wide, it is bigger than both Mercury and Pluto. If it orbited the Sun directly, it would easily be considered a planet.',
    },
    atmosphere: {
      ru: 'Тонкая кислородная экзосфера с примесью озона и водяного пара. На поверхности соседствуют два типа ландшафта: тёмные древние кратерированные области возрастом ~4 млрд лет и более светлые полосы тектонически обновлённого льда.',
      en: 'Wrapped in a tenuous oxygen exosphere, Ganymede displays two contrasting terrains: dark, ancient cratered regions (~4 billion years old) and lighter, grooved bands shaped by icy tectonics.',
    },
    structure: {
      ru: 'Ганимед — единственный спутник в Солнечной системе, обладающий собственным внутренним дипольным магнитным полем, которое рождает конвекция в его жидком железном ядре. Выше ядра и каменистой мантии слоятся лёд высокого давления и подлёдный солёный океан.',
      en: 'Ganymede is the only moon known to generate its own intrinsic dipole magnetic field from a convecting liquid iron core, surrounded by a rocky mantle and a deep ocean sandwiched between layers of high-pressure ice.',
    },
    exploration: {
      ru: 'Детально исследовался Galileo и Juno (крупнейший снимок за 20 лет сделан в 2021 году). Европейская миссия ESA JUICE, запущенная в 2023 году, в 2034 году выйдет на постоянную орбиту вокруг самого Ганимеда — впервые в истории для спутника внешней планеты.',
      en: 'Studied closely by Galileo and Juno, Ganymede is the primary destination of ESA’s JUICE mission (launched 2023), which will become the first spacecraft ever to enter orbit around an outer-planet moon in 2034.',
    },
    facts: [
      {
        ru: 'Собственная магнитосфера Ганимеда вырезает «пузырь» внутри гигантского магнитного поля Юпитера и зажигает вокруг спутника полярные сияния.',
        en: 'Ganymede’s magnetosphere carves its own magnetic bubble inside Jupiter’s massive field and produces glowing oxygen auroras.',
      },
      {
        ru: 'Океан на глубине ~150 км, возможно, даже состоит из нескольких разделённых прослоек воды и плотных модификаций льда.',
        en: 'Its buried ocean, ~150 km down, may contain more water than Earth’s surface seas, layered between exotic high-pressure ice phases.',
      },
      {
        ru: 'Радиус Ганимеда составляет около 77% от радиуса Марса, но из-за высокого содержания водяного льда его масса примерно вдвое меньше марсианской.',
        en: 'Although Ganymede is 77% as wide as Mars, its high water-ice content leaves it with roughly half of Mercury’s mass.',
      },
    ],
  },
  callisto: {
    overview: {
      ru: 'Каллисто — самый удалённый из галилеевых спутников Юпитера и третий по размеру спутник в Солнечной системе (почти равен Меркурию). Он не участвует в орбитальном резонансе со своими «соседями» и поэтому почти не разогревался приливами.',
      en: 'Callisto is the outermost Galilean moon and the third-largest moon in the Solar System, nearly the size of Mercury. Left outside the Laplace resonance, it escaped heavy tidal heating.',
    },
    atmosphere: {
      ru: 'Очень разреженная атмосфера из углекислого газа и молекулярного кислорода. Поверхность Каллисто — одна из самых древних и наиболее плотно покрытых кратерами в Солнечной системе: на ней практически не осталось свободного места от ударов за 4 миллиарда лет.',
      en: 'Encased in an ultra-thin carbon-dioxide and oxygen exosphere, Callisto boasts the oldest, most heavily cratered surface in the Solar System — saturated with impacts over 4 billion years.',
    },
    structure: {
      ru: 'В отличие от остальных галилеевых лун, недра Каллисто расслоились лишь частично: ядро, вероятно, смешано из камня и льда. Несмотря на это, данные Galileo указывают на возможный глубокий солёный океан под толстой ледяной корой (более 100 км).',
      en: 'Unlike its siblings, Callisto’s interior never fully differentiated, remaining a mixed rock-and-ice mantle, though Galileo magnetic data still hint at a deep salty ocean over 100 km beneath its ancient crust.',
    },
    exploration: {
      ru: 'Пролёты Voyager и Galileo засняли многокольцевые структуры и яркие ледяные пики кратеров. Зонды ESA JUICE и NASA Europa Clipper также выполнят серию пролётов Каллисто в 2030-х годах.',
      en: 'Imaged by Voyager and Galileo, Callisto will be revisited in the early 2030s by both ESA’s JUICE (with over 20 flybys) and NASA’s Europa Clipper.',
    },
    facts: [
      {
        ru: 'Из-за большой удалённости от радиационных поясов Юпитера уровень радиации на Каллисто в сотни раз ниже, чем на Европе — это делает его наиболее удобной базой для будущих экспедиций.',
        en: 'Because Callisto orbits outside Jupiter’s fiercest radiation belts, its surface radiation dose is hundreds of times lower than Europa’s, making it a prime candidate for future human outposts.',
      },
      {
        ru: 'Гигантский кратерный бассейн Вальхалла окружён концентрическими ледяными валами диаметром до 3 800 км — словно рябью от гигантского камня на замёрзшей поверхности.',
        en: 'The immense Valhalla impact basin is ringed by concentric fault scarps stretching up to 3,800 km across like frozen ripples.',
      },
      {
        ru: 'Каллисто примерно на 50% состоит из водяного льда и на 50% из горных пород и железа.',
        en: 'Callisto is composed of roughly equal proportions of water ice and rocky silicate material.',
      },
    ],
  },
  saturn: {
    overview: {
      ru: 'Сатурн — шестая планета от Солнца и вторая по величине в системе, прославленная самой грандиозной и яркой системой колец. При радиусе в 9,4 раза больше земного его средняя плотность меньше плотности воды (0,687 г/см³).',
      en: 'Saturn is the sixth planet from the Sun and the second-largest, instantly recognizable for its breathtaking system of icy rings. Though 9.4 times Earth’s width, its bulk density is lower than liquid water (0.687 g/cm³).',
    },
    atmosphere: {
      ru: 'Состоит на 96% из водорода и на 3% из гелия; золотистый оттенок придают кристаллы аммиака в верхних облаках. На экваторе дуют ураганные ветры до 1 800 км/ч, а на северном полюсе бушует устойчивый шестиугольный струйный вихрь шириной 29 000 км.',
      en: 'Made of 96% hydrogen and 3% helium with golden ammonia haze, Saturn drives equatorial winds reaching 1,800 km/h and features a bizarre, persistent 29,000 km hexagonal jet stream around its north pole.',
    },
    structure: {
      ru: 'Глубоко под плотными облаками водород сжимается в жидкий металлический слой вокруг плотного каменно-ледяного ядра массой в 10–20 раз больше Земли. Кольца простираются на ~282 000 км, но их толщина в среднем всего 10–30 метров!',
      en: 'Below its cloud decks, hydrogen transitions into liquid metallic hydrogen wrapping a dense rocky-ice core. Saturn’s dazzling rings span ~282,000 km across yet average only 10 to 30 meters thick.',
    },
    exploration: {
      ru: 'В 2004–2017 годах систему Сатурна подробно изучала орбитальная станция Cassini, совершившая 294 витка, открывшая гейзеры Энцелада и завершившаяся «Гранд-финалом» — 22 нырками прямо между кольцами и атмосферой.',
      en: 'From 2004 to 2017, the Cassini spacecraft orbited Saturn 294 times, discovered Enceladus’s icy geysers, and ended with 22 daring dives through the narrow gap between the planet and its rings.',
    },
    facts: [
      {
        ru: 'Вокруг Сатурна подтверждено 146 спутников — больше, чем у любой другой планеты Солнечной системы.',
        en: 'Saturn holds the Solar System record with 146 confirmed moons orbiting it.',
      },
      {
        ru: 'Кольца состоят на 99% из чистого водяного льда в виде глыб от пылинки до размера дома и медленно «выпадают дождём» в атмосферу планеты.',
        en: 'Saturn’s rings are 99% pure water ice — ranging from microscopic grains to house-sized boulders — and are gradually raining into Saturn’s upper atmosphere.',
      },
      {
        ru: 'На маленьком спутнике Сатурна Энцеладе сквозь ледяные трещины бьют фонтаны водяного пара из тёплого солёного океана, подпитывая внешнее кольцо E.',
        en: 'Cryovolcanic plumes erupting from Saturn’s small moon Enceladus feed Saturn’s tenuous outer E ring with fresh ice grains.',
      },
    ],
  },
  titan: {
    overview: {
      ru: 'Титан — крупнейший спутник Сатурна и второй по величине во всей Солнечной системе. Это единственный известный спутник с плотной атмосферой и единственное тело помимо Земли, на поверхности которого текут реки и плещутся озёра и моря из жидкости.',
      en: 'Titan is Saturn’s largest moon and the second-largest in the Solar System. It is the only moon with a thick atmosphere and the only world besides Earth with stable rivers, lakes, and seas on its surface.',
    },
    atmosphere: {
      ru: 'Давление азотно-метановой атмосферы (95% N₂, ~5% CH₄) в 1,45 раза выше земного! Плотная оранжевая органическая дымка скрывает поверхность в видимом свете, а при -179 °C в круговороте осадков вместо воды участвует жидкий метан и этан.',
      en: 'Its 95% nitrogen, ~5% methane atmosphere exerts 1.45 times Earth’s surface pressure under a thick orange organic haze. At -179 °C, liquid methane and ethane fall as rain and pool into polar seas.',
    },
    structure: {
      ru: 'Внешняя «каменистая» кора Титана на самом деле сложена из твёрдого как гранит водяного льда; глубже, в 50–100 км под поверхностью, вероятно, залегает глобальный океан из воды с примесью аммиака поверх каменистого ядра.',
      en: 'Titan’s bedrock is rock-hard water ice frozen at cryogenic temperatures, concealing a deep global subsurface liquid water–ammonia ocean 50–100 km below.',
    },
    exploration: {
      ru: 'В январе 2005 года европейский зонд Huygens (отделённый от Cassini) совершил мягкую посадку на Титан и передал снимки округлых ледяных «галек». В 2028 году NASA запустит винтокрылый дрон Dragonfly для полётов над дюнами и кратерами Титана.',
      en: 'ESA’s Huygens probe touched down in January 2005 and photographed rounded water-ice cobbles in a dry riverbed. NASA’s nuclear-powered rotorcraft Dragonfly is scheduled to launch in 2028 to fly across Titan’s organic dunes.',
    },
    facts: [
      {
        ru: 'Из-за низкой гравитации (14% земной) и в 1,45 раза более плотной атмосферы человек на Титане смог бы взлететь просто с помощью пристёгнутых крыльев.',
        en: 'With only 14% of Earth’s gravity and 4 times denser cold air, a human wearing wing-suits on Titan could literally fly by flapping their arms.',
      },
      {
        ru: 'Крупнейшее углеводородное море Титана — Море Кракена — по площади сопоставимо с Каспийским морем и глубже 150 метров.',
        en: 'Kraken Mare, Titan’s largest hydrocarbon sea, rivals the Caspian Sea in surface area and plunges deeper than 150 meters.',
      },
      {
        ru: 'В экваториальных областях Титана простираются протяжённые песчаные дюны высотой до 100 м, сложенные из тёмных углеводородных частиц.',
        en: 'Equatorial regions are blanketed by 100-meter-tall dunes made not of silicate sand, but of dark frozen hydrocarbon soot.',
      },
    ],
  },
  uranus: {
    overview: {
      ru: 'Уран — первый представитель ледяных гигантов, открытый Уильямом Гершелем в 1781 году (первая планета, обнаруженная с помощью телескопа). Из-за экстремального наклона оси в 97,77° он словно «катится на боку» вдоль своей орбиты.',
      en: 'Uranus was the first planet discovered with a telescope (William Herschel, 1781). Knocked sideways to a 97.77° axial tilt, this ice giant practically rolls on its side around the Sun.',
    },
    atmosphere: {
      ru: 'Атмосфера из водорода, гелия и ~2,3% метана: именно метан поглощает красный спектр солнечного света, придавая Урану нежный бирюзово-голубой цвет. Ниже 50 км располагаются облака из сероводорода и аммиака, а ветры достигают 900 км/ч.',
      en: 'Composed of hydrogen, helium, and ~2.3% methane, which absorbs red sunlight and gives Uranus its serene cyan tint. Beneath lie clouds of hydrogen sulfide, whipped by 900 km/h winds.',
    },
    structure: {
      ru: 'Основная масса Урана (~80%) приходится не на газ, а на горячую сверхплотную мантию из «льдов» — воды, аммиака и метана под огромным давлением. Его магнитное поле смещено от центра планеты и наклонено на целых 59° относительно оси вращения.',
      en: 'Roughly 80% of Uranus’s mass sits in a hot, dense fluid mantle of water, ammonia, and methane “ices” surrounding a rocky core. Its lopsided magnetic field is tilted 59° from its spin axis and offset from the planet’s center.',
    },
    exploration: {
      ru: 'Единственным земным посланцем, побывавшим вблизи Урана, остаётся Voyager 2 (январь 1986 года), открывший 10 новых лун и детали колец. В научных планах NASA и ESA сейчас приоритетной целью названа будущая флагманская миссия Uranus Orbiter and Probe.',
      en: 'Voyager 2 remains the only spacecraft to visit Uranus (January 1986), discovering new moons and dark rings. Planetary scientists have prioritized a dedicated Uranus Orbiter and Probe mission for the coming decade.',
    },
    facts: [
      {
        ru: 'Каждый полюс Урана 42 земных года непрерывно освещён Солнцем, а затем на 42 года погружается в полярную ночь.',
        en: 'Each Uranian pole endures 42 straight Earth years of continuous summer sunlight followed by 42 years of winter darkness.',
      },
      {
        ru: 'Из всех планет Солнечной системы Уран излучает меньше всего внутреннего тепла, из-за чего в его тропопаузе зафиксирован абсолютный температурный рекорд: -224 °C.',
        en: 'Uranus radiates far less internal heat than any other giant planet, giving it the coldest planetary atmosphere recorded in the Solar System (-224 °C).',
      },
      {
        ru: 'У Урана есть система из 13 узких тёмных колец и 28 известных спутников, названных в честь персонажей пьес Шекспира и поэзии Александра Поупа (Титания, Оберон, Миранда, Ариэль).',
        en: 'Uranus hosts 13 narrow, dark rings and 28 moons named after characters from Shakespeare and Alexander Pope, such as Miranda, Ariel, Titania, and Oberon.',
      },
    ],
  },
  neptune: {
    overview: {
      ru: 'Нептун — самая удалённая большая планета Солнечной системы (~4,5 млрд км от Солнца) и первая, открытая не случайным наблюдением, а математическими расчётами «на кончике пера» (Леверье и Адамс в 1846 году) по возмущениям орбиты Урана.',
      en: 'Neptune is the outermost major planet (~4.5 billion km from the Sun) and the first discovered through mathematical prediction rather than luck, deduced in 1846 from gravitational tugs on Uranus.',
    },
    atmosphere: {
      ru: 'Водородно-гелиево-метановая атмосфера насыщенного кобальтового цвета с перистыми метановыми облаками и самыми быстрыми сверхзвуковыми ветрами в Солнечной системе — до 2 100 км/ч. В отличие от спокойного Урана, на Нептуне регулярно вспыхивают гигантские штормы.',
      en: 'Its cobalt-blue hydrogen–helium–methane atmosphere hosts bright high-altitude methane clouds and the fastest supersonic winds in the Solar System — blasting up to 2,100 km/h around transient Dark Spots.',
    },
    structure: {
      ru: 'Внутри горячей водяно-аммиачно-метановой мантии под колоссальным давлением метан может разлагаться на чистый углерод, формируя целые «алмазные дожди», оседающие к твёрдому каменистому ядру. Нептун излучает в 2,6 раза больше тепла, чем получает от далёкого Солнца.',
      en: 'Deep inside its pressurized water–ammonia–methane mantle, extreme compression likely splits methane into carbon crystals that sink as “diamond rain” toward a rocky core. Neptune radiates 2.6 times more heat than it receives from the Sun.',
    },
    exploration: {
      ru: 'Как и Уран, Нептун посетил только Voyager 2 (август 1989 года), заснявший Большое Тёмное Пятно и ледяные азотные гейзеры на его крупнейшем спутнике Тритоне. Позже крупные бури отслеживал космический телескоп «Хаббл» и JWST.',
      en: 'Visited only by Voyager 2 in August 1989, which captured the Great Dark Spot and nitrogen geysers on its moon Triton, Neptune is now regularly monitored by Hubble and the James Webb Space Telescope.',
    },
    facts: [
      {
        ru: 'С момента своего открытия в 1846 году Нептун совершил всего один полный оборот вокруг Солнца — свой первый «год» после открытия он завершил в 2011 году.',
        en: 'Since its discovery in 1846, Neptune completed its very first full 165-year orbit around the Sun only in July 2011.',
      },
      {
        ru: 'Крупнейший спутник Тритон движется по орбите в обратную сторону — вероятно, это захваченный карликовый мир из пояса Койпера, родственный Плутону.',
        en: 'Neptune’s largest moon, Triton, orbits backward (retrograde), revealing that it is likely a captured Kuiper Belt object akin to Pluto.',
      },
      {
        ru: 'При среднем расстоянии 30 а.е. солнечный свет на Нептуне в 900 раз тусклее, чем на Земле, хотя всё равно сияет как яркая звезда — примерно в 400 раз ярче земного полнолуния.',
        en: 'At 30 AU, sunlight on Neptune is 900 times dimmer than on Earth, yet the distant Sun still shines roughly 400 times brighter than a full Moon.',
      },
    ],
  },
  pluto: {
    overview: {
      ru: 'Плутон — крупнейший по объёму известный карликовый мир пояса Койпера на ледяной окраине Солнечной системы. Его вытянутая и наклонённая на 17° орбита на 20 лет из каждого 248-летнего оборота заводит Плутон даже ближе к Солнцу, чем Нептун.',
      en: 'Pluto is the largest known dwarf planet by volume in the icy Kuiper Belt. Its elongated, 17°-tilted 248-year orbit periodically brings it slightly closer to the Sun than Neptune.',
    },
    atmosphere: {
      ru: 'При приближении к Солнцу поверхностный азотный, метановый и угарный лёд испаряется, создавая тонкую голубоватую многослойную дымку атмосферы; при удалении же газ снова вымерзает на грунт. Знаменитая «равнина Спутника» — гигантский ледник из вязкого азота в форме левой доли сердца.',
      en: 'As Pluto nears the Sun, surface nitrogen, methane, and CO ices sublimate into a hazy, layered blue atmosphere that freezes back out farther along its orbit. Sputnik Planitia forms the bright left lobe of Pluto’s iconic nitrogen-ice “Heart.”',
    },
    structure: {
      ru: 'Каменистое силикатное ядро занимает до 70% диаметра Плутона и окружено толстой мантией из водяного льда, из которого сложены 3–5-километровые ледяные горы (твердые как скалы при -230 °C). В глубине сохраняется тёплый реликтовый подлёдный океан.',
      en: 'A dense rocky core spans ~70% of Pluto’s diameter, wrapped in a water-ice mantle whose crust forms 3–5 km high mountains as hard as bedrock at -230 °C, likely insulating a sluggish subsurface liquid ocean.',
    },
    exploration: {
      ru: 'В июле 2015 года зонд NASA New Horizons пронёсся мимо системы Плутона на скорости 14 км/с, впервые открыв человечеству поразительно живую геологию ледяных равнин, гор Аль-Идриси и возможных криовулканов.',
      en: 'In July 2015, NASA’s New Horizons spacecraft raced past Pluto at 14 km/s, revealing a startlingly active landscape of convecting nitrogen glaciers, towering water-ice peaks, and cryovolcanic domes.',
    },
    facts: [
      {
        ru: 'Спутник Плутона Харон настолько велик (половина диаметра Плутона), что общий центр тяжести пары лежит в пустом пространстве между ними — это настоящая двойная система.',
        en: 'Pluto’s largest moon, Charon, is half Pluto’s diameter, placing their shared barycenter in open space between them like a true double dwarf planet.',
      },
      {
        ru: 'Плутон меньше земной Луны и по площади поверхности немного уступает территории России (~17,7 млн км²).',
        en: 'Smaller than Earth’s Moon, Pluto’s total surface area (~17.7 million km²) is roughly comparable to that of Russia.',
      },
      {
        ru: 'Спутник New Horizons улетел дальше в пояс Койпера и в 2019 году впервые сфотографировал древний двойной контактный планетезималь Аррокот.',
        en: 'After flying past Pluto, New Horizons ventured deeper into the Kuiper Belt to image the ancient contact-binary planetesimal Arrokoth in 2019.',
      },
    ],
  },
  iss: {
    overview: {
      ru: 'Международная космическая станция (МКС) — совместный проект космических агентств, собираемый на орбите с 1998 года. Герметичный объём станции превышает 900 м³, что сопоставимо с салоном большого авиалайнера, а с 2 ноября 2000 года на борту постоянно живут и работают люди.',
      en: 'Assembled in orbit module by module since 1998 by an international partnership of space agencies, the ISS offers more than 900 m³ of pressurized volume and has maintained an unbroken human presence in space since November 2000.',
    },
    atmosphere: {
      ru: 'Станция летит по орбите с наклонением 51,6° на средней высоте ~408 км. Даже на этой высоте остаточная атмосфера Земли постепенно тормозит её, поэтому двигатели служебного модуля «Звезда» или грузовых кораблей периодически поднимают орбиту. Питание обеспечивают 8 гигантских солнечных крыльев.',
      en: 'Orbiting at a 51.6° inclination roughly 408 km up, the ISS experiences faint aerodynamic drag that requires periodic reboost burns. Eight massive double-sided solar array wings generate over 100 kilowatts of electrical power for life support and science.',
    },
    structure: {
      ru: 'Главная ферма длиной 109 м несёт солнечные батареи, радиаторы охлаждения и манипулятор Canadarm2. Центральная ось объединяет модули «Заря», «Звезда», «Наука», Unity, Destiny, Harmony, европейский Columbus, японский Kibō и панорамный купол Cupola с 7 иллюминаторами.',
      en: 'Its 109-meter Integrated Truss supports solar arrays, thermal radiators, and the Canadarm2 robotic arm. Pressurized living and research labs link Zarya, Zvezda, Nauka, Unity, Destiny, Harmony, Columbus, Kibō, and the seven-window Cupola.',
    },
    exploration: {
      ru: 'На МКС проведено более 3 500 научных экспериментов по биологии, медицине, физике горения, выращиванию кристаллов и наблюдению Земли; здесь же отрабатываются системы замкнутой регенерации воды и воздуха для будущих полётов на Луну и Марс.',
      en: 'More than 270 astronauts from over 20 countries have visited the station, conducting over 3,500 microgravity experiments and validating closed-loop water and oxygen recycling essential for deep-space missions.',
    },
    facts: [
      {
        ru: 'Система регенерации на борту перерабатывает более 95% влаги — включая конденсат дыхания и переработанную воду — обратно в чистую питьевую воду.',
        en: 'Environmental life-support systems reclaim over 95% of onboard water — including crew breath humidity — back into drinking water.',
      },
      {
        ru: 'Экипаж обязан тренироваться на беговой дорожке, велоэргометре и силовом тренажёре по 2 часа каждый день, чтобы избежать потери костной и мышечной массы.',
        en: 'Crew members exercise for two hours daily on specialized treadmills and resistance machines to counter bone and muscle loss in microgravity.',
      },
      {
        ru: 'На закате или рассвете МКС видна с Земли невооружённым глазом как яркая стремительная звезда (по яркости иногда уступающая только Венере и Луне).',
        en: 'Around dawn or dusk, sunlight glinting off the station’s vast solar wings makes the ISS one of the brightest fast-moving objects visible to the naked eye.',
      },
    ],
  },
  hubble: {
    overview: {
      ru: 'Космический телескоп имени Эдвина Хаббла был выведен на орбиту шаттлом Discovery в апреле 1990 года и изменил современную астрономию. За три десятилетия он выполнил свыше 1,6 миллиона наблюдений и помог точно измерить возраст Вселенной (~13,8 млрд лет).',
      en: 'Deployed by Space Shuttle Discovery in April 1990, the Hubble Space Telescope revolutionized astrophysics, logging over 1.6 million observations and helping pinpoint the universe’s ~13.8-billion-year age.',
    },
    atmosphere: {
      ru: 'Хаббл вращается на высоте около 540 км с наклонением 28,5°. Аппарат длиной с автобус (13,2 м) питается от двух разворотных солнечных панелей и ориентируется в пространстве с помощью реактивных маховиков и гироскопов — без расхода ракетного топлива при наведении.',
      en: 'Circling Earth at ~540 km altitude (28.5° inclination), the bus-sized 13.2 m observatory draws power from two solar wings and slews silently onto celestial targets using electric reaction wheels and precision gyroscopes.',
    },
    structure: {
      ru: 'Сердце телескопа — главное гиперболическое зеркало диаметром 2,4 м (сверхгладкое, покрытое алюминием и фторидом магния), направляющее свет на широкоугольные камеры WFC3, спектрограф COS и инфракрасные датчики в кормовом отсеке. Откидная крышка защищает оптику от прямых лучей Солнца.',
      en: 'Its 2.4-meter optical mirror feeds ultraviolet, visible, and near-infrared cameras and spectrographs housed inside the aft shroud, shielded from stray sunlight by an internal baffle and hinged aperture door.',
    },
    exploration: {
      ru: 'К Хабблу выполнили пять беспрецедентных сервисных экспедиций на шаттлах (1993–2009), установив корректирующую оптику, новые камеры, гироскопы и солнечные батареи — благодаря чему обсерватория работает уже более 35 лет вместо расчётных 15.',
      en: 'Five Space Shuttle servicing missions between 1993 and 2009 repaired its initial mirror flaw and repeatedly upgraded cameras, computers, and gyroscopes — extending its lifetime far beyond the planned 15 years.',
    },
    facts: [
      {
        ru: 'Знаменитый снимок Hubble Ultra Deep Field запечатлел около 10 000 галактик на крошечном участке неба размером с десятую долю диска полной Луны.',
        en: 'The Hubble Ultra Deep Field captured roughly 10,000 galaxies inside a tiny patch of sky just one-tenth the width of the full Moon.',
      },
      {
        ru: 'Данные Хаббла сыграли ключевую роль в открытии ускоряющегося расширения Вселенной и тёмной энергии.',
        en: 'Hubble observations of distant Type Ia supernovae helped confirm that cosmic expansion is accelerating under dark energy.',
      },
      {
        ru: 'Именно Хаббл провёл первые спектральные анализы атмосфер далёких экзопланет, обнаружив там натрий, водяной пар и метановые облака.',
        en: 'Hubble pioneered exoplanet spectroscopy, detecting water vapor, sodium, and atmospheric haze on worlds orbiting other stars.',
      },
    ],
  },
  gps: {
    overview: {
      ru: 'Глобальные навигационные спутниковые системы (GPS, ГЛОНАСС, Galileo и BeiDou) образуют невидимую сеть над Землёй. Для определения точных координат, высоты и скорости приёмнику достаточно поймать сигналы от четырёх спутников одновременно и измерить время прохождения радиоволн.',
      en: 'Global Navigation Satellite Systems (GPS, GLONASS, Galileo, and BeiDou) form an invisible orbital timing grid. Measuring radio travel times from at least four satellites simultaneously yields exact 3D position and velocity anywhere on Earth.',
    },
    atmosphere: {
      ru: 'Аппараты работают в области средних околоземных орбит (MEO) на высоте 19 100–20 200 км с наклонением 55–64,8°, где уже нет торможения о верхние слои атмосферы. Двусторонние крылья солнечных батарей непрерывно отслеживают Солнце.',
      en: 'Operating high in Medium Earth Orbit (19,100–20,200 km) at 55°–64.8° inclinations, navigation satellites sit well above atmospheric drag while rotating their solar wings to track the Sun continuously.',
    },
    structure: {
      ru: 'Корпус покрыт золотистой многослойной экранно-вакуумной теплоизоляцией (ЭВТИ). Внутри скрыты рубидиевые и цезиевые атомные часы с точностью до миллиардных долей секунды, а на обращённой к Земле стороне установлена фазированная решётка спиральных L-диапазонных антенн.',
      en: 'Wrapped in gold multi-layer thermal insulation, the spacecraft bus houses ultra-stable rubidium and cesium atomic clocks alongside a nadir-pointing phased array of L-band helical antennas aimed straight at Earth.',
    },
    exploration: {
      ru: 'Современные поколения (GPS III, «ГЛОНАСС-К2», Galileo) обеспечивают не только гражданскую и авиационную навигацию с точностью до десятков сантиметров, но и ретрансляцию аварийных сигналов бедствия Cospas-Sarsat и синхронизацию энергосетей и банков.',
      en: 'Modern GPS III, GLONASS-K2, and Galileo satellites deliver centimeter-scale timing accuracy, relay Cospas–Sarsat search-and-rescue distress beacons, and synchronize global telecom networks and power grids.',
    },
    facts: [
      {
        ru: 'Без релятивистских поправок Эйнштейна бортовые часы уходили бы вперёд относительно наземных на ~38 микросекунд ежедневно — в космосе время идёт немного быстрее из-за меньшей гравитации.',
        en: 'Due to weaker gravity high above Earth, satellite atomic clocks tick faster than ground clocks by ~38 microseconds daily after velocity effects are included.',
      },
      {
        ru: 'Радиосигнал от навигационного спутника до смартфона приходит с мощностью порядка 10⁻¹⁶ ватта — слабее света 25-ваттной лампочки с расстояния 20 000 км.',
        en: 'By the time a navigation signal reaches your phone, its received power is roughly 10⁻¹⁶ watts — weaker than a 25-watt lightbulb viewed from 20,000 km away.',
      },
      {
        ru: 'Благодаря глобальной синхронизации времени навигационные созвездия работают как главные эталонные часы всей мировой инфраструктуры интернета и бирж.',
        en: 'Beyond maps, GNSS atomic clocks serve as the master timing reference keeping financial markets, cellular towers, and power grids synchronized.',
      },
    ],
  },
  commsat: {
    overview: {
      ru: 'Геостационарные спутники связи, телевещания и глобального мониторинга погоды движутся точно в плоскости экватора со скоростью вращения самой Земли. Для наземных параболических антенн такой аппарат всегда остаётся неподвижным в одной точке неба.',
      en: 'Geostationary telecommunications and weather satellites orbit directly above the equator at the exact angular velocity of Earth’s spin, remaining fixed in the sky so ground dish antennas never need to track across the horizon.',
    },
    atmosphere: {
      ru: 'Классическая геостационарная орбита (ГСО, орбита Кларка) лежит на высоте ровно 35 786 км над экватором. Изображения облачности и циклонов с такого удаления охватывают целое полушарие Земли в реальном времени.',
      en: 'Located cleanly at 35,786 km altitude — the famous Clarke Belt — a geostationary orbit stays far clear of Earth’s atmosphere and keeps an entire hemisphere continuously in view for weather and broadcast coverage.',
    },
    structure: {
      ru: 'Основу составляет призматический корпус с золотистой теплоизоляцией, два массивных параболических рефлектора диаметром 2–4 м для узконаправленных лучей (Ka/Ku/C-диапазон), электроракетные двигатели удержания точки стояния и развёртываемые крылья солнечных батарей длиной свыше 30 м.',
      en: 'A thermal-blanketed bus carries two large deployable parabolic dish reflectors generating high-throughput Ku/Ka/C-band beams, electric ion thrusters for station-keeping, and wide solar wings spanning over 30 meters.',
    },
    exploration: {
      ru: 'Идею геостационарной орбиты для всемирной связи ещё в 1945 году научно обосновал писатель и инженер Артур Кларк. Сегодня на ГСО работают сотни аппаратов — от спутникового интернета и морской связи до метеосерии GOES, Meteosat и «Электро-Л».',
      en: 'Proposed by Arthur C. Clarke in 1945, the geostationary ring now hosts hundreds of relays powering broadband connectivity, maritime communications, and continuous weather tracking via GOES, Meteosat, and Elektro-L.',
    },
    facts: [
      {
        ru: 'Даже со скоростью света (300 000 км/с) радиосигналу нужно ~0,24 секунды, чтобы подняться на 35 786 км и вернуться на Землю — отсюда характерная задержка при спутниковой связи через ГСО.',
        en: 'Even traveling at the speed of light, a radio round-trip to 35,786 km and back introduces a ~240 millisecond latency.',
      },
      {
        ru: 'По окончании срока службы геостационарные спутники не сжигают в атмосфере, а переводят примерно на 300 км выше — на «орбиту захоронения», освобождая ценные позиции над экватором.',
        en: 'At retirement, GEO satellites use their final fuel reserves to boost ~300 km higher into a graveyard orbit rather than deorbiting through the atmosphere.',
      },
      {
        ru: 'На представленной 3D-сцене орбита спутников вокруг Земли показана в наглядном увеличенном масштабе — в реальности ГСО находится в 9 раз ближе к Земле, чем Луна (35 786 против 384 400 км).',
        en: 'For visual clarity in this 3D model, Earth-orbit radii are compressed — in reality GEO sits nearly 11 times closer to Earth than the Moon (35,786 vs. 384,400 km).',
      },
    ],
  },
  halley: {
    overview: {
      ru: 'Комета Галлея (официальное обозначение 1P/Halley) стала первой кометой, чья периодичность была научно доказана: Эдмонд Галлей в 1705 году сопоставил визиты 1531, 1607 и 1682 годов и предсказал её возвращение в 1758 году.',
      en: 'Comet 1P/Halley became the first comet recognized as periodic when Edmond Halley realized sightings from 1531, 1607, and 1682 belonged to the same world and correctly predicted its 1758 return.',
    },
    atmosphere: {
      ru: 'Вдали от Солнца комета — лишь тёмная глыба льда и пыли. При приближении ближе орбиты Марса сублимация воды, CO и метана формирует светящуюся кому шириной до 100 000 км и пару хвостов: прямой голубой ионный (сдуваемый солнечным ветром) и изогнутый пылевой.',
      en: 'Far from the Sun, Halley is a frozen dark boulder; inside Mars’s orbit, sublimating water, CO, and methane erupt into a 100,000 km coma plus a straight blue ionized plasma tail and broader dust tail.',
    },
    structure: {
      ru: 'Ядро имеет форму вытянутого «арахиса» размером ~15 × 8 км с ультратёмной углистой корой, отражающей лишь ~4% света (чернее угля!). Сквозь трещины и активные гейзеры на освещённой стороне бьют реактивные струи газа и пыли.',
      en: 'Its peanut-shaped nucleus (~15 × 8 km) is coated in a porous organic crust reflecting just 4% of sunlight — darker than coal — pierced by sunlit jets of vaporizing ice.',
    },
    exploration: {
      ru: 'В марте 1986 года международная «Армада Галлея» — советские зонды «Вега-1» и «Вега-2», европейский Giotto (сблизившийся с ядром до 596 км) и японские аппараты Suisei и Sakigake — впервые передала крупные планы кометного ядра.',
      en: 'In March 1986, an international armada — Soviet Vega 1 & 2, ESA’s Giotto (passing 596 km from the core), and Japan’s Suisei & Sakigake — captured humanity’s first close-up images of a comet nucleus.',
    },
    facts: [
      {
        ru: 'Пыль, оставленная кометой Галлея вдоль её орбиты, дважды в год порождает земные метеорные потоки — майские Эта-Аквариды и октябрьские Ориониды.',
        en: 'Debris shed along Halley’s orbit feeds two annual Earth meteor showers: the Eta Aquariids in May and the Orionids in October.',
      },
      {
        ru: 'В отличие от большинства планет, комета Галлея движется по ретроградной орбите вокруг Солнца с наклонением 162° — навстречу планетам.',
        en: 'Halley follows a tilted, retrograde orbit around the Sun, encountering the inner planets nearly head-on at very high relative speeds.',
      },
      {
        ru: 'В 1066 году яркое появление кометы Галлея было запечатлено даже на знаменитом средневековом гобелене из Байё.',
        en: 'Its dramatic 1066 apparition was famously woven into the medieval Bayeux Tapestry shortly before the Battle of Hastings.',
      },
    ],
  },
  halebopp: {
    overview: {
      ru: 'Комета Хейла — Боппа (C/1995 O1) была независимо открыта в июле 1995 года астрономами-любителями Аланом Хейлом и Томасом Боппом ещё за орбитой Юпитера — невероятно рано для кометы. К весне 1997 года она превратилась в самое зрелищное небесное шоу конца XX века.',
      en: 'Independently discovered in July 1995 by Alan Hale and Thomas Bopp while still beyond Jupiter’s orbit, Comet C/1995 O1 grew into one of the most widely observed Great Comets in human history during spring 1997.',
    },
    atmosphere: {
      ru: 'Из-за огромной площади испарения комета выбрасывала сотни тонн газа и пыли каждую секунду, формируя гигантскую яркую кому и мощный двухцветный веерный хвост с высоким содержанием тяжёлых молекул и натрия.',
      en: 'Outgassing hundreds of tons of vapor and dust every second near perihelion, Hale–Bopp built a colossal bright coma and twin blue plasma and golden dust tails alongside a rare sodium ion tail.',
    },
    structure: {
      ru: 'Исполинское ядро диаметром ~60 км (для сравнения, астероид Чикшулуб имел диаметр ~10–15 км) сложено из первозданного водяного льда, силикатной пыли, монооксида углерода и сложной органики времён рождения Солнечной системы 4,6 млрд лет назад.',
      en: 'Its giant ~60 km nucleus preserves pristine water ice, silicates, carbon monoxide, and prebiotic organics dating back 4.6 billion years to the birth of the solar nebula.',
    },
    exploration: {
      ru: 'За кометой пристально следили космический телескоп «Хаббл», ультрафиолетовые и субмиллиметровые обсерватории, зафиксировавшие в коме воду, аммиак, метанол, цианистый водород и изотоп дейтерия (указавший на кометный вклад в воду океанов).',
      en: 'Tracked closely by the Hubble Space Telescope and radio arrays worldwide, spectroscopy of its coma revealed heavy water, methanol, ammonia, and complex organic molecules.',
    },
    facts: [
      {
        ru: 'Комету Хейла — Боппа можно было наблюдать невооружённым глазом в течение 18 месяцев подряд — предыдущий рекорд принадлежал Великой комете 1811 года (9 месяцев).',
        en: 'Visible to the unaided eye for 18 straight months, Hale–Bopp shattered the previous ~9-month naked-eye longevity record set by the Great Comet of 1811.',
      },
      {
        ru: 'Во время прохождения мимо Юпитера в 1996 году гравитация гиганта заметно изменила её орбиту, сократив период обращения примерно с 4 200 до ~2 533 лет.',
        en: 'A gravitational nudge from Jupiter in 1996 shortened its orbital period from roughly 4,200 years down to ~2,533 years.',
      },
      {
        ru: 'В ядре кометы учёные впервые обнаружили благородный газ аргон и тяжёлую воду с повышенным соотношением дейтерия.',
        en: 'Astronomers detected noble gas argon and rich organic chemistry inside Hale–Bopp’s coma, opening a chemical window into the cold outer solar nebula.',
      },
    ],
  },
  jwst: {
    overview: {
      ru: 'Космический телескоп «Джеймс Уэбб» (JWST) был запущен 25 декабря 2021 года и работает в точке Лагранжа L2 в 1,5 млн км от Земли. Он видит Вселенную в инфракрасном диапазоне, заглядывая сквозь плотные пылевые туманности к самым первым звёздам и галактикам.',
      en: 'Launched on December 25, 2021 to the Sun–Earth L2 point 1.5 million km away, the James Webb Space Telescope observes the cosmos in infrared light, peering through dust clouds to witness the first stars and galaxies.',
    },
    atmosphere: {
      ru: 'Пятислойный ромбовидный экран из каптона с алюминиевым и кремниевым напылением всегда отвёрнут от Солнца, Земли и Луны одновременно. Он ослабляет солнечный жар более чем в миллион раз, позволяя работать пассивному криогенному охлаждению.',
      en: 'A five-layer diamond Kapton sunshield faces the Sun, Earth, and Moon simultaneously, attenuating solar heat by over a million times so instruments stay ultra-cold.',
    },
    structure: {
      ru: 'Главное зеркало диаметром 6,5 м сложено из 18 лёгких шестиугольных бериллиевых сегментов, покрытых микронным слоем чистого золота (~48 г на всё зеркало). Каждый сегмент наводится с точностью до 10 нанометров!',
      en: 'Its 6.5-meter primary mirror comprises 18 lightweight hexagonal beryllium segments coated in microscopically thin gold, each actuated to 10-nanometer precision.',
    },
    exploration: {
      ru: 'JWST передал снимки столпов творения, зафиксировал древнейшие галактики возрастом 300 млн лет после Большого взрыва и впервые детально проанализировал химический состав атмосфер экзопланет системы TRAPPIST-1 и других далёких миров.',
      en: 'Webb has captured the earliest known galaxies just ~300 million years after the Big Bang, revealed stellar nurseries inside dust pillars, and analyzed exoplanet atmospheres for water, CO₂, and methane.',
    },
    facts: [
      {
        ru: 'Всё золотое покрытие гигантского 6,5-метрового зеркала весит всего около 48 граммов — примерно как небольшой мячик для гольфа.',
        en: 'All of the pure gold coating the entire 25 m² mirror weighs only ~48 grams — roughly the mass of a golf ball.',
      },
      {
        ru: 'Телескоп летел в сложенном виде внутри обтекателя ракеты Ariane 5 и успешно выполнил более 300 сложных операций автоматического раскрытия в космосе.',
        en: 'Folded origami-style inside an Ariane 5 fairing, JWST executed over 300 single-point-of-failure deployments on its journey to L2.',
      },
      {
        ru: 'Инфракрасная камера MIRI охлаждается дополнительным гелиевым криокулером до рекордных -266 °C (всего на 7 градусов выше абсолютного нуля).',
        en: 'Its mid-infrared instrument MIRI is actively chilled down to just 7 Kelvin (-266 °C) to detect faint thermal glow.',
      },
    ],
  },
  phobos: {
    overview: {
      ru: 'Фобос — внутренний из двух спутников Марса, названный в честь древнегреческого бога страха. Он настолько мал (~27 × 22 × 18 км), что собственной гравитации не хватило, чтобы придать ему шарообразную форму.',
      en: 'Phobos is the larger, inner moon of Mars, named after the Greek personification of fear. Too small for gravity to pull it round, it resembles a battered asteroid.',
    },
    atmosphere: {
      ru: 'Атмосферы полностью нет. Крупнейшая примета поверхности — кратер Стикни диаметром 9 км (почти половина ширины самого спутника!) и загадочные параллельные борозды, расходящиеся по его экватору.',
      en: 'Airless and deeply cratered, Phobos is scarred by Stickney — a 9 km impact basin nearly half the moon’s own width — along with mysterious parallel grooves.',
    },
    structure: {
      ru: 'Низкая средняя плотность (~1,88 г/см³) указывает, что Фобос — либо захваченный пористый астероид углеродистого типа, либо «груда обломков», слипшихся после древнего удара по Марсу.',
      en: 'Its low density (~1.88 g/cm³) suggests Phobos may be a porous rubble-pile asteroid captured long ago or re-accreted debris from an ancient Martian giant impact.',
    },
    exploration: {
      ru: 'Подробно снимался аппаратами Viking, Mars Global Surveyor, Mars Express и камерами марсоходов прямо с поверхности Марса (включая затмения Солнца Фобосом). Японская миссия MMX готовится доставить образцы грунта Фобоса на Землю.',
      en: 'Imaged closely by Viking, Mars Express, and Mars rovers watching Phobos transit the Sun, Phobos is the target of JAXA’s Martian Moons eXploration (MMX) sample-return mission.',
    },
    facts: [
      {
        ru: 'Приливные силы Марса приближают орбиту Фобоса примерно на 1,8 метра каждые сто лет — через 30–50 млн лет он либо врежется в планету, либо распадётся в пылевое кольцо вокруг Марса.',
        en: 'Tidal drag pulls Phobos ~1.8 meters closer to Mars every century; in 30–50 million years it will either crash into Mars or shred into a planetary ring.',
      },
      {
        ru: 'С поверхности Фобоса Марс занимает почти половину видимого неба — он выглядит в 6 400 раз больше по площади, чем полная Луна с Земли!',
        en: 'From Phobos, Mars looms huge in the sky — spanning ~40° across, over 6,000 times the apparent area of our full Moon.',
      },
      {
        ru: 'Стоя на Фобосе, 40-килограммовый школьник весил бы всего около 23 граммов — легче одного яблока.',
        en: 'A person weighing 40 kg on Earth would feel a pull of barely 23 grams on Phobos — lighter than a small apple.',
      },
    ],
  },
  deimos: {
    overview: {
      ru: 'Деймос («ужас») — меньший и внешний спутник Марса, открытый Асафом Холлом в августе 1877 года всего за шесть ночей до Фобоса.',
      en: 'Deimos (“dread”) is the smaller, outer Martian moon, discovered by Asaph Hall in August 1877 just nights before he spotted Phobos.',
    },
    atmosphere: {
      ru: 'Лишён атмосферы и покрыт толстым слоем пушистой тёмной пыли (реголита) толщиной до десятков метров, поэтому выглядит заметно более гладким, чем сильно изрытый Фобос.',
      en: 'Completely airless and draped in a deep blanket of fine regolith, Deimos looks far smoother than its heavily grooved sibling Phobos.',
    },
    structure: {
      ru: 'Состоит из пористых силикатных пород, богатых углеродом, со слабым альбедо (отражает всего ~7% света). Крупнейшие названные кратеры — Свифт и Вольтер (по ~2–3 км).',
      en: 'Composed of dark, carbon-rich porous rock reflecting only ~7% of sunlight, its two largest named craters are Swift and Voltaire.',
    },
    exploration: {
      ru: 'Снимался зондами Viking, MRO, Mars Express, а в 2023 году арабский орбитальный аппарат Hope («Аль-Амаль») пролетел всего в 100 км от Деймоса, уточнив его состав.',
      en: 'Photographed by Viking, Mars Express, and the UAE’s Hope orbiter during a historic 100 km close flyby in 2023.',
    },
    facts: [
      {
        ru: 'С поверхности Марса Деймос выглядит не как привычная луна, а как очень яркая ослепительная звезда — чуть ярче Венеры на земном небе.',
        en: 'Seen from Mars’s surface, tiny distant Deimos doesn’t show a wide disk — it shines like an extra-bright star comparable to Venus from Earth.',
      },
      {
        ru: 'Один оборот Деймоса занимает 30,3 часа (чуть дольше марсианских суток), поэтому для наблюдателя на Марсе он «висит» над горизонтом по 2,7 дня подряд.',
        en: 'Because its 30.3-hour orbit nearly matches Mars’s 24.6-hour rotation, Deimos lingers in the Martian sky for ~2.7 days before setting.',
      },
      {
        ru: 'Площадь всей поверхности Деймоса составляет около 495 км² — меньше территории крупного мегаполиса вроде Москвы или Нью-Йорка.',
        en: 'Deimos’s entire surface area (~495 km²) is smaller than the city footprint of New York or London.',
      },
    ],
  },
  voyager1: {
    overview: {
      ru: '«Вояджер-1» — автоматический зонд NASA, запущенный 5 сентября 1977 года. После блестящих пролётов Юпитера (1979) и Сатурна (1980) он устремился за пределы Солнечной системы и в августе 2012 года первым в истории вышел в межзвёздное пространство.',
      en: 'Launched September 5, 1977, Voyager 1 revolutionized our view of Jupiter and Saturn before crossing the heliopause in August 2012 to become the first human spacecraft in interstellar space.',
    },
    atmosphere: {
      ru: 'Зонд летит сквозь разрежённую холодную межзвёздную плазму со скоростью ~17 км/с (около 1,5 миллиона километров каждые сутки!). Для наглядности в 3D-сцене его орбита показана сразу за Плутоном.',
      en: 'Voyager 1 coasts through thin interstellar plasma at ~17 km/s (~1.5 million km every day). For clear visibility inside our 3D Solar System scale, it is shown just beyond Pluto.',
    },
    structure: {
      ru: 'Аппарат оснащён 3,7-метровой белой параболической антенной для связи с Землёй, десятью отсеками электроники, тремя плутониевыми радиоизотопными генераторами (РИТЭГ) и 13-метровой магнитометрической фермой. На боку закреплена знаменитая Золотая пластинка.',
      en: 'Built around a 3.7 m parabolic dish, decagonal electronics bus, three plutonium RTG power canisters, and a 13 m magnetometer boom, Voyager 1 famously carries the Voyager Golden Record on its flank.',
    },
    exploration: {
      ru: 'Передал первые детальные снимки вулканов Ио, колец Сатурна и знаменитую фотографию «Бледная голубая точка» (Pale Blue Dot, 1990), сняв Землю с расстояния 6 млрд км как крошечную пылинку размером меньше пикселя.',
      en: 'Captured humanity’s first close-ups of Io’s active volcanoes, Saturn’s rings, and the iconic 1990 “Pale Blue Dot” portrait of Earth from 6 billion km away.',
    },
    facts: [
      {
        ru: 'На позолоченной медной пластинке Voyager Golden Record записаны приветствия на 55 языках, музыка Баха, Бетховена, Чака Берри, звуки китов, грома и инструкция, как найти Солнце по 14 пульсарам.',
        en: 'The gold-plated copper Golden Record encodes greetings in 55 languages, Bach and Chuck Berry music, ocean waves, whale songs, and a pulsar map locating Earth.',
      },
      {
        ru: 'Даже при гигантской скорости 61 000 км/ч «Вояджеру-1» понадобится около 40 000 лет, чтобы пролететь рядом с ближайшей звездой по пути (Глизе 445).',
        en: 'Even hurtling at 61,000 km/h, Voyager 1 will need roughly 40,000 years just to pass within 1.6 light-years of another star (Gliese 445).',
      },
      {
        ru: 'Компьютер зонда имеет около 69 килобайт памяти — в сотни тысяч раз меньше, чем в самом простом современном смартфоне, но инженеры продолжают чинить и обновлять его на расстоянии 25 млрд км!',
        en: 'Its flight computers run on barely 69 kilobytes of memory — far less than a modern smartwatch — yet engineers still successfully patch and operate it from 25 billion km away.',
      },
    ],
  },
  vostok1: {
    overview: {
      ru: '«Восток-1» (3КА-3) стартовал с космодрома Байконур 12 апреля 1961 года на ракете-носителе «Восток-К». Космонавт Юрий Гагарин произнёс легендарное «Поехали!», открыв эру пилотируемых космических полётов.',
      en: 'Vostok 1 launched from Baikonur Cosmodrome on April 12, 1961 atop a Vostok-K rocket, carrying Yuri Gagarin into orbit and opening the era of human spaceflight.',
    },
    atmosphere: {
      ru: 'Внутри сферического спускаемого аппарата поддерживалась земная кислородно-азотная атмосфера с обычным давлением, а снаружи корпус был покрыт толстой абляционной теплозащитой, выдержавшей нагрев в тысячи градусов при возвращении.',
      en: 'Its spherical descent capsule maintained a breathable Earth-like nitrogen-oxygen cabin while its thick ablative heat shield protected Gagarin from searing atmospheric reentry.',
    },
    structure: {
      ru: 'Корабль состоял из шарообразного спускаемого аппарата диаметром 2,3 метра (массой 2,46 т) с иллюминаторами и прибором ориентации «Взор», а также приборно-агрегатного отсека с тормозной двигательной установкой ТДУ-1 и баллонами сжатых газов.',
      en: 'Vostok 1 paired a 2.3-meter spherical descent module equipped with the Vzor optical horizon orientator with an instrument module housing the TDU-1 retrorocket and gas tanks.',
    },
    exploration: {
      ru: 'Полёт прошёл в полностью автоматическом режиме с управлением по командам с Земли (для ручного управления на борту лежал запечатанный конверт с цифровым кодом). Гагарин катапультировался на высоте 7 км и благополучно приземлился на парашюте в Саратовской области.',
      en: 'The mission flew under automated ground-commanded control, with a sealed manual override code onboard. At 7 km altitude during descent, Gagarin ejected and landed safely by parachute.',
    },
    facts: [
      {
        ru: 'Позывной Юрия Гагарина во время полёта был «Кедр», а 12 апреля теперь отмечается во всём мире как День космонавтики и Международный день полёта человека в космос.',
        en: 'Gagarin’s radio callsign was “Kedr” (Cedar), and April 12 is celebrated worldwide as the International Day of Human Space Flight.',
      },
      {
        ru: 'Сферическую форму спускаемого аппарата выбрали специально: шар сам занимает устойчивое положение при входе в атмосферу без сложных систем управления.',
        en: 'Engineers chose a pure sphere for the descent capsule so its offset center of gravity would self-stabilize during ballistic reentry without active thrusters.',
      },
      {
        ru: 'После возвращения из космоса спускаемый аппарат «Востока-1» сохранился до наших дней и выставлен в музее РКК «Энергия» в подмосковном Королёве.',
        en: 'The original Vostok 1 descent sphere survives today on public display at the RKK Energiya museum near Moscow.',
      },
    ],
  },
  curiosity: {
    overview: {
      ru: 'Марсоход «Кьюриосити» (Mars Science Laboratory) совершил мягкую посадку в марсианском кратере Гейла 6 августа 2012 года. Он взбирается по склонам пятикилометровой горы Шарп, изучая геологическую летопись Марса слой за слоем.',
      en: 'NASA’s Curiosity rover (Mars Science Laboratory) touched down in Gale Crater on August 6, 2012 and has been climbing the layered foothills of Mount Sharp to read billions of years of Martian climate history.',
    },
    atmosphere: {
      ru: 'Бортовая метеостанция REMS ежедневно измеряет температуру марсианского воздуха, давление, скорость ветра, пылевые вихри и уровень ультрафиолетового и космического излучения на поверхности Красной планеты.',
      en: 'Its REMS weather station continuously monitors Martian air temperatures, atmospheric pressure, dust devils, wind speeds, and surface radiation levels.',
    },
    structure: {
      ru: 'Шестиколёсная подвеска Rocker-Bogie позволяет переезжать камни высотой до 65 см. На борту установлены 17 камер, 2-метровая роботизированная рука с буром, лазер ChemCam, испаряющий породу для спектрального анализа, и плутониевый генератор (РИТЭГ), не зависящий от пылевых бурь.',
      en: 'Powered by a plutonium RTG independent of dust storms, Curiosity carries 17 cameras, a 2-meter drill arm, a rocker-bogie six-wheel suspension, and the ChemCam rock-vaporizing laser spectrometer.',
    },
    exploration: {
      ru: '«Кьюриосити» доказал, что миллиарды лет назад в кратере Гейла существовали пресноводные озёра и реки, обнаружил органические молекулы в древних аргиллитах и зафиксировал сезонные колебания метана в атмосфере Марса.',
      en: 'Curiosity proved Gale Crater once held freshwater lakes and streams, discovered complex organic molecules preserved in ancient mudstones, and measured seasonal methane variations.',
    },
    facts: [
      {
        ru: 'В протекторе алюминиевых колёс марсохода вырезаны отверстия — код Морзе для букв «JPL», чтобы оставлять на марсианском песке мерные метки для точного подсчёта пройденного пути.',
        en: 'Curiosity’s aluminum wheels feature cutouts spelling “JPL” in Morse code, stamping visual odometer tracks into Martian sand.',
      },
      {
        ru: 'Вместо расчётных 2 земных лет марсоход работает на Марсе уже более 13 лет, пережив глобальные пылевые бури и суровые марсианские зимы.',
        en: 'Originally slated for a two-year primary mission, Curiosity has operated on Mars for over a decade through global dust storms and frigid winters.',
      },
      {
        ru: 'Посадка «Семь минут ужаса» включала сверхзвуковой парашют, тепловой экран и уникальный «небесный кран», мягко опустивший 900-килограммовый марсоход на колёса прямо на поверхность.',
        en: 'Its “Seven Minutes of Terror” entry combined a supersonic parachute and a hovering rocket-powered sky crane that lowered the 900-kg rover straight onto its wheels.',
      },
    ],
  },
  asteroid: {
    overview: {
      ru: 'Главный пояс астероидов простирается между орбитами Марса и Юпитера на расстоянии от 2,2 до 3,2 а.е. от Солнца. Его населяют миллионы каменных, металлических и углеродистых тел — остатков протопланетного диска, которым гравитация Юпитера не позволила собраться в единую планету.',
      en: 'The Main Asteroid Belt spans 2.2 to 3.2 AU between Mars and Jupiter, populated by millions of rocky, metallic, and carbon-rich remnants prevented by Jupiter’s gravity from coalescing into a planet.',
    },
    atmosphere: {
      ru: 'Астероиды слишком малы, чтобы удержать постоянную атмосферу: их поверхность открыта космическому вакууму, солнечному ветру и постоянной бомбардировке микрометеоритами.',
      en: 'Too small to hold a lasting atmosphere, main-belt asteroids sit directly exposed to the vacuum of space, solar wind, and continuous micrometeorite impacts.',
    },
    structure: {
      ru: 'Крупные астероиды бывают силикатными (S-тип), богатыми углеродом и льдом (C-тип) или железо-никелевыми (M-тип), а редкие кристаллические и минеральные прожилки образуются при древних ударных расплавах и охлаждении недр.',
      en: 'Large asteroids span stony silicate (S-type), carbon-and-ice-rich (C-type), and iron-nickel metallic (M-type) compositions, with dramatic fractures and mineral veins forged by ancient collisions.',
    },
    exploration: {
      ru: 'Крупнейшие тела Главного пояса — Цереру и Весту — подробно картографировал зонд NASA Dawn, а к металлическому астероиду 16 Психея в 2023 году отправилась специальная исследовательская миссия Psyche.',
      en: 'NASA’s Dawn mission mapped giant main-belt worlds Vesta and Ceres in detail, while the Psyche spacecraft launched in 2023 to explore the metal-rich giant asteroid 16 Psyche.',
    },
    facts: [
      {
        ru: 'Вопреки фильмам, астероиды в Главном поясе разделены сотнями тысяч километров пустого пространства — космические аппараты пролетают через него почти без риска столкновения.',
        en: 'Unlike sci-fi movies, main-belt asteroids are separated by hundreds of thousands of kilometers of empty space, letting spacecraft cross safely.',
      },
      {
        ru: 'Некоторые крупные астероиды (например, Ида или Дидим) настолько массивны, что имеют собственные крошечные спутники-луны!',
        en: 'Some large asteroids — such as 243 Ida and Didymos — have enough gravity to hold tiny moons of their own.',
      },
      {
        ru: 'Изучение метеоритов и образцов грунта с астероидов (миссии «Хаябуса-2» и OSIRIS-REx) помогает понять, как на молодую Землю попали вода и органические молекулы.',
        en: 'Sample-return missions like Hayabusa2 and OSIRIS-REx study asteroid material to uncover how water and organic compounds reached early Earth.',
      },
    ],
  },
};

export function getBodyDetails(id: CelestialBodyId): CelestialBodyDetails {
  return PLANET_DETAILS[id];
}
