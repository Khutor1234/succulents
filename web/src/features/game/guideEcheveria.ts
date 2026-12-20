import type { GamePlant } from './look'

/**
 * Довідник ехеверій: про рід і групи. Кожне твердження — зі сторінки-джерела, яку прочитали (docs/game/research-*.md).
 * Описи самих сортів — data/echeverias.json, з карток магазину.
 */
interface Source {
  source: string
  url: string
}
const IOWA = 'https://yardandgarden.extension.iastate.edu/how-to/growing-succulents-indoors'
const RHS = 'https://www.rhs.org.uk/plants/echeveria'

export const CARE: ({ title: string; text: string } & Source)[] = [
  { title: 'Звідки вони', text: 'Близько 85% ехеверій ростуть у природі лише в Мексиці. Рід названо на честь художника Атанасіо Ечеверрії-і-Годоя, який малював рослини.', source: 'Horticulturae, 2024', url: 'https://mdpi.com/2311-7524/10/4/308/html' },
  { title: 'Світло', text: 'Якнайбільше яскравого світла, а до прямого сонця привчайте поступово. Коли темно, розетка розкривається, блідне й витягується. Назад вона вже не стиснеться, але верхівку можна зрізати й укоренити.', source: 'Університет Айови', url: IOWA },
  { title: 'Полив', text: 'Полийте рясно, злийте зайве й дайте ґрунту повністю висохнути. Узимку вистачає легкого поливу раз на кілька тижнів, щоб листя не зморщилось.', source: 'Королівське садівниче товариство', url: RHS },
  { title: 'Ґрунт і горщик', text: 'Дві частини мінерального (пемза, перліт, крупний пісок) на одну частину землі. Отвір у горщику обов’язковий: шар гравію його не замінить.', source: 'Університет Айови', url: IOWA },
  { title: 'Тепло й холод', text: 'Найкраще 13–24 °C, уночі прохолодніше. Узимку не нижче 10 °C: вогкий холод для ехеверій найнебезпечніший.', source: 'Королівське садівниче товариство', url: RHS },
  { title: 'Чому рум’яниться', text: 'Червоні пігменти прикривають листок від зайвого світла. Яскраве сонце й прохолода роблять колір сильнішим, а в тіні рослина знову зеленіє.', source: 'Майстри-садівники Каліфорнії', url: 'https://ucanr.edu/site/uc-master-gardener-program-contra-costa-county/article/why-some-stress-might-be-good-your' },
  { title: 'Підживлення', text: 'Лише навесні й улітку, чверть або половину дози з етикетки. Узимку не підживлюйте.', source: 'Університет Айови', url: IOWA },
  { title: 'Старе листя', text: 'Нижнє листя засихає саме, це природно. Прибирайте його, бо під ним заводяться хвороби.', source: 'Університет Північної Кароліни', url: 'https://plants.ces.ncsu.edu/plants/all/echeveria/' },
]

export interface Group extends Partial<Source> {
  id: string
  name: string
  text: string
  test: (p: GamePlant) => boolean
}
export const GROUPS: Group[] = [
  { id: 'natural', name: 'Природні види', text: 'Такі ехеверії ростуть у природі без допомоги людей. Від них походять усі сорти й гібриди.', test: (p) => p.origin === 'natural' },
  { id: 'powdery', name: 'З білим нальотом', text: 'Наліт береже листок від сонця й відштовхує воду. Не торкайтесь листя: стертий наліт не повертається, а відбиток пальця може лишитися назавжди.', source: 'Leaf & Clay', url: 'https://leafandclay.co/blogs/blog/what-is-farina', test: (p) => p.look.farina >= 2 },
  { id: 'edge', name: 'З яскравим краєм', text: 'Край і кінчик листка мають інший колір. На сонці й у прохолоді він яскравіший, у тіні блідне.', source: 'Майстри-садівники Каліфорнії', url: 'https://ucanr.edu/site/uc-master-gardener-program-contra-costa-county/article/why-some-stress-might-be-good-your', test: (p) => p.look.edgeWidth >= 2 },
  { id: 'ruffle', name: 'Хвилясті', text: 'Край листка зібраний у хвилі. У молодих рослин їх майже не видно: вони з’являються з віком. Інколи хвилі в дитини більші, ніж в обох батьків, як у ‘Sea Dragon’.', source: 'Патент USPP29814', url: 'https://patents.google.com/patent/USPP29814', test: (p) => p.look.ruffle >= 2 },
  { id: 'bumps', name: 'З горбиками', text: 'На листі дорослих рослин виростають горбики. У гібрида ‘Paul Bunyan’ вони ще більші, ніж у рослини, від якої він їх дістав.', source: 'International Crassulaceae Network', url: 'https://www.crassulaceae.ch/de/artikel?akID=48&aaID=3&aiID=P&aID=845', test: (p) => p.look.bumps >= 1 },
  { id: 'fuzz', name: 'Пухнасті', text: 'Листя вкрите м’якими волосками. Якщо пухнасті обоє батьків, пухнастими бувають і діти, як-от ‘Doris Taylor’.', source: 'International Crassulaceae Network', url: 'https://www.crassulaceae.ch/de/artikel?akID=48&aaID=3&aiID=D&aID=502', test: (p) => p.look.fuzz >= 1 },
  { id: 'variegata', name: 'Варієгатні', text: 'У світлих частинах листка немає зеленого пігменту, тож рослина росте повільніше. Зелений пагін сильніший і може витіснити строкаті, тому його вирізають.', source: 'Королівське садівниче товариство', url: 'https://www.rhs.org.uk/advice/profile?PID=273', test: (p) => p.look.variegation !== 'none' },
  { id: 'crest', name: 'Гребінчасті й монстрозні', text: 'Верхівка росте незвично, і замість однієї розетки виходить хвилястий гребінь або химерний кущик. Живець із гребеня може дати й звичайні пагони.', source: 'Houseplant Central', url: 'https://houseplantcentral.com/crested-succulent', test: (p) => p.look.crest || p.look.monstrose },
]
