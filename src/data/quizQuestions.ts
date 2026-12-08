import type { LocalizedText } from '../i18n/translations';
import type { CelestialBodyId } from './solarSystemData';

export interface QuizQuestion {
  id: string;
  targetId: CelestialBodyId;
  prompt: LocalizedText;
  hint: LocalizedText;
  funFact: LocalizedText;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-sun',
    targetId: 'sun',
    prompt: {
      ru: 'Найди объект, на который приходится 99,86% всей массы Солнечной системы!',
      en: 'Find the object that holds 99.86% of the entire mass of our Solar System!',
    },
    hint: {
      ru: 'Это гигантская горячая звезда в самом центре системы.',
      en: 'Look right at the glowing star in the center of the system.',
    },
    funFact: {
      ru: 'Каждую секунду Солнце превращает ~600 млн тонн водорода в гелий!',
      en: 'Every second, the Sun fuses ~600 million tons of hydrogen into helium!',
    },
  },
  {
    id: 'q-mercury',
    targetId: 'mercury',
    prompt: {
      ru: 'Какая планета мчится быстрее всех вокруг Солнца — за 88 земных суток?',
      en: 'Which planet races around the Sun fastest, finishing a year in just 88 Earth days?',
    },
    hint: {
      ru: 'Это самая близкая к Солнцу и самая маленькая из 8 больших планет.',
      en: 'It is the closest and smallest of the eight major planets.',
    },
    funFact: {
      ru: 'Один солнечный день на Меркурии длится целых два меркурианских года!',
      en: 'A single solar day on Mercury lasts twice as long as its year!',
    },
  },
  {
    id: 'q-venus',
    targetId: 'venus',
    prompt: {
      ru: 'Найди самую горячую планету (+464 °C), где Солнце восходит на западе!',
      en: 'Find the hottest planet (+464 °C), where the Sun rises in the west!',
    },
    hint: {
      ru: 'Вторая планета от Солнца, укутанная золотистыми облаками.',
      en: 'It is the second planet from the Sun, shrouded in thick golden clouds.',
    },
    funFact: {
      ru: 'Венера крутится вокруг оси медленнее, чем обращается вокруг Солнца.',
      en: 'Venus rotates backward slower than it orbits the Sun.',
    },
  },
  {
    id: 'q-earth',
    targetId: 'earth',
    prompt: {
      ru: 'На какой голубой планете устойчиво плещутся жидкие океаны и живём мы с вами?',
      en: 'Which vibrant blue world hosts liquid oceans and all known life?',
    },
    hint: {
      ru: 'Третья от Солнца планета с Луной и МКС на орбите.',
      en: 'The third planet from the Sun, orbited by the Moon and ISS.',
    },
    funFact: {
      ru: '71% Земли покрыт водой, а от солнечного ветра нас защищает магнитное поле.',
      en: 'Over 71% of Earth is covered in water, shielded by our magnetic field.',
    },
  },
  {
    id: 'q-moon',
    targetId: 'moon',
    prompt: {
      ru: 'Найди единственное небесное тело за пределами Земли, на котором побывали люди!',
      en: 'Find the only world beyond Earth where astronauts have walked!',
    },
    hint: {
      ru: 'Этот серый спутник вращается прямо вокруг Земли.',
      en: 'Look for Earth’s own silvery natural satellite.',
    },
    funFact: {
      ru: 'Каждый год Луна отодвигается от Земли на 3,8 сантиметра.',
      en: 'The Moon drifts roughly 3.8 cm farther from Earth every year.',
    },
  },
  {
    id: 'q-mars',
    targetId: 'mars',
    prompt: {
      ru: 'Где возвышается потухший вулкан Олимп — втрое выше горы Эверест?',
      en: 'Which rusty red world holds Olympus Mons, a volcano three times taller than Everest?',
    },
    hint: {
      ru: 'Четвёртая планета с двумя крошечными спутниками — Фобосом и Деймосом.',
      en: 'Look at the red planet just outside Earth’s orbit.',
    },
    funFact: {
      ru: 'На Марсе закаты выглядят голубоватыми из-за рассеяния света мелкой пылью.',
      en: 'Mars has blue-tinted twilight sunsets because of fine atmospheric dust.',
    },
  },
  {
    id: 'q-jupiter',
    targetId: 'jupiter',
    prompt: {
      ru: 'Найди великана с Большим Красным Пятном, чьи сутки длятся меньше 10 часов!',
      en: 'Find the striped giant with the Great Red Spot and a day under 10 hours long!',
    },
    hint: {
      ru: 'Самая большая планета сразу за поясом астероидов.',
      en: 'Look for the largest planet just past the asteroid belt.',
    },
    funFact: {
      ru: 'Юпитер тяжелее всех остальных планет Солнечной системы, вместе взятых, в 2,5 раза.',
      en: 'Jupiter has 2.5 times the mass of all other planets combined.',
    },
  },
  {
    id: 'q-saturn',
    targetId: 'saturn',
    prompt: {
      ru: 'Какая планета украшена яркими ледяными кольцами и легче обычной воды?',
      en: 'Which ringed planet is so light it would float in a giant bathtub of water?',
    },
    hint: {
      ru: 'Шестая планета — её кольца видны издалека даже с общего вида.',
      en: 'Sixth from the Sun, famous for its wide golden ice rings.',
    },
    funFact: {
      ru: 'Вокруг Сатурна уже подтверждено целых 146 спутников!',
      en: 'Saturn holds the record with 146 confirmed moons!',
    },
  },
  {
    id: 'q-uranus',
    targetId: 'uranus',
    prompt: {
      ru: 'Найди ледяную бирюзовую планету, которая вращается словно лёжа на боку!',
      en: 'Find the pale cyan ice giant that rolls sideways around the Sun!',
    },
    hint: {
      ru: 'Седьмая планета системы, наклонена на 97,8 градусов.',
      en: 'The seventh planet from the Sun, tilted at 97.8 degrees.',
    },
    funFact: {
      ru: 'Лето и зима на каждом полюсе Урана длятся по 42 земных года!',
      en: 'Each pole on Uranus experiences 42 years of continuous summer or winter!',
    },
  },
  {
    id: 'q-neptune',
    targetId: 'neptune',
    prompt: {
      ru: 'На какой глубокой синей планете бушуют сверхзвуковые ветры до 2 100 км/ч?',
      en: 'Which deep azure planet blasts supersonic winds up to 2,100 km/h?',
    },
    hint: {
      ru: 'Восьмая (самая дальняя большая) планета Солнечной системы.',
      en: 'The eighth and farthest major planet from the Sun.',
    },
    funFact: {
      ru: 'Нептун открыли в 1846 году с помощью математических расчётов раньше, чем увидели в телескоп.',
      en: 'Neptune was predicted by mathematics before it was ever spotted in a telescope.',
    },
  },
  {
    id: 'q-pluto',
    targetId: 'pluto',
    prompt: {
      ru: 'Найди карликовый мир в поясе Койпера, на поверхности которого виднеется огромное ледяное «сердце»!',
      en: 'Find the Kuiper Belt dwarf planet famous for a huge icy “Heart” on its surface!',
    },
    hint: {
      ru: 'Ледяной мир за орбитой Нептуна с сильно наклонённой орбитой.',
      en: 'Look beyond Neptune for a reddish-tan dwarf world on a tilted orbit.',
    },
    funFact: {
      ru: 'Один год на Плутоне равен почти 248 земным годам.',
      en: 'One orbit of Pluto takes nearly 248 Earth years.',
    },
  },
  {
    id: 'q-iss',
    targetId: 'iss',
    prompt: {
      ru: 'Найди космический дом космонавтов, где экипаж встречает 16 рассветов за сутки!',
      en: 'Find the crewed orbital laboratory where astronauts witness 16 sunrises every day!',
    },
    hint: {
      ru: 'Приблизься к Земле — ближайшая блестящая станция с медными крыльями-батареями.',
      en: 'Zoom in near Earth to spot the brightest station with copper solar wings.',
    },
    funFact: {
      ru: 'МКС весит около 420 тонн и летит со скоростью 27 600 км/ч.',
      en: 'The ISS weighs ~420 metric tons and circles Earth at 27,600 km/h.',
    },
  },
  {
    id: 'q-jwst',
    targetId: 'jwst',
    prompt: {
      ru: 'Какой телескоп с 18 золотыми шестиугольниками заглядывает в самую раннюю Вселенную?',
      en: 'Which telescope uses 18 golden hexagonal mirrors to peer at the earliest galaxies?',
    },
    hint: {
      ru: 'Он расположен около Земли чуть дальше орбиты Луны (точка L2).',
      en: 'Look near Earth slightly beyond the Moon’s orbit for a golden mirror & shield.',
    },
    funFact: {
      ru: 'Его экран размером с теннисный корт охлаждает зеркало до -233 °C.',
      en: 'Its tennis-court sunshield chills its instruments down to -233 °C.',
    },
  },
  {
    id: 'q-voyager1',
    targetId: 'voyager1',
    prompt: {
      ru: 'Найди самый далёкий зонд человечества, несущий Золотую пластинку к далёким звёздам!',
      en: 'Find humanity’s farthest probe carrying the Golden Record into interstellar space!',
    },
    hint: {
      ru: 'Он летит высоко за орбитой Плутона на самой окраине сцены.',
      en: 'Look out on a high, tilted path beyond Pluto at the outer edge of the scene.',
    },
    funFact: {
      ru: 'Сигнал от «Вояджера-1» до Земли идёт со скоростью света больше 22 часов!',
      en: 'Radio signals from Voyager 1 take over 22 hours at light speed to reach us!',
    },
  },
  {
    id: 'q-halley',
    targetId: 'halley',
    prompt: {
      ru: 'Найди знаменитую комету, которая возвращается к Солнцу каждые ~75 лет и снова прилетит в 2061 году!',
      en: 'Find the famous comet that returns every ~75 years and will brighten our skies in 2061!',
    },
    hint: {
      ru: 'Ищи яркий голубой хвост на вытянутой орбите или выбери внизу «Комета Галлея».',
      en: 'Spot a glowing tail along an eccentric inner orbit (or pick Halley in the strip).',
    },
    funFact: {
      ru: 'Пыль кометы Галлея ежегодно дарит Земле метеорные потоки Ориониды и Эта-Аквариды.',
      en: 'Dust shed by Halley creates Earth’s annual Orionid and Eta Aquariid meteor showers.',
    },
  },
];
