import type { Prop, Scene, SceneLook } from './scene'
import type { Ctx } from './ink'
import { alpha, castShadow, fill, oval } from './ink'
import { at, decorPlant, moving, still } from './props'
import { armchair, backShelves, benchDisplay, chalkStand, counter, cureCabinet, floorLamp, giftTable, ordersBoard, paperBasket, plantStand, potRack, shoppingBaskets, sideTable, sleepingCat, soilSacks, sprayer } from './shopFurniture'
import { shopStories } from './shopDecor'
import { shopDecor } from './shopExtras'
import { DOOR, SHOP_H, SHOP_W, WALL, paintShopBack, shopNight } from './shopRoom'

/** Крамниця. Вхід — знизу посередині (стати на 500, 672). */
export function shopScene(o: SceneLook & { /** null — уже продано: стоїть табличка */ plants: (((c: Ctx, time?: number) => void) | null)[]; keeper: (c: Ctx, time: number) => void; orders: number; /** ціна нової полиці — на ціннику */ shelf?: number; /** куплені прикраси: shop-sign, shop-garland, shop-rug, shop-terrarium, shop-armchair, shop-chandelier */ decor?: readonly string[] }): Scene {
  const extra = shopDecor(o, o.decor)
  const props: Prop[] = [
    ...extra.props,
    still(WALL + 1, [360, 40, 320, 130], (c) => backShelves(c, 384, 284)),
    still(WALL + 1, [262, 32, 116, 128], (c) => ordersBoard(c, 270, 50, 98, 98, o.orders)),
    still(250, [684, 6, 210, 270], (c) => {
      cureCabinet(c, 702, 250, 166)
      sprayer(c, 724, 46, '#8fb8ae', 0.9)
      sprayer(c, 846, 46, '#e0c36a', 0.82)
    }),
    still(258, [890, 120, 100, 150], (c) => {
      castShadow(c, 944, 254, 36, 11, 0.4)
      decorPlant(c, 938, 258, 1.05, 'snake', { pot: '#e9dcc3', style: 'zig', seed: 4 })
    }),
    moving(316, [450, 160, 150, 165], (c, time) => at(c, 548, 314, () => o.keeper(c, time))),
    // Рослини на сходинках живі: хитаються й сяють за рідкісністю
    moving(346, [8, 50, 280, 330], (c, time) => plantStand(c, 26, 346, 238, o.plants, time)),
    still(372, [366, 180, 330, 220], (c) => counter(c, 385, 372, 284)),
    still(366, [676, 260, 90, 120], (c) => paperBasket(c, 710, 364)),
    still(448, [700, 270, 290, 210], (c) => potRack(c, 736, 448, 232)),
    still(512, [700, 400, 290, 140], (c) => soilSacks(c, 712, 512, 266)),
    still(544, [60, 380, 200, 200], (c) => giftTable(c, 144, 544)),
    still(700, [700, 550, 290, 180], (c) => benchDisplay(c, 728, 700, 240, o.shelf ? String(o.shelf) : 'нова')),
    still(668, [0, 500, 110, 185], (c) => floorLamp(c, 44, 668, o.night)),
    still(720, [30, 600, 200, 145], (c) => {
      if (!extra.armchair) armchair(c, 106, 716)
      sideTable(c, 192, 722)
    }),
    moving(721, [70, 650, 70, 50], (c, time) => sleepingCat(c, 106, 686, Math.sin(time * 1.7))),
    still(740, [370, 640, 80, 110], (c) => {
      castShadow(c, 410, 734, 30, 9, 0.4)
      decorPlant(c, 406, 738, 0.95, 'euphorbia', { pot: '#5f95a8', style: 'stripe' })
    }),
    still(740, [556, 640, 84, 110], (c) => {
      castShadow(c, 600, 734, 30, 9, 0.4)
      decorPlant(c, 596, 738, 0.95, 'opuntia')
    }),
    still(734, [316, 650, 90, 100], (c) => shoppingBaskets(c, 350, 732)),
    still(735, [610, 630, 100, 115], (c) => chalkStand(c, 652, 732)),
    ...shopStories(o),
    // Пара над чаєм і порошинки в промені світла
    moving(800, [170, 340, 340, 360], (c, time) => {
      for (let i = 0; i < 3; i++) {
        const k = (time * 0.35 + i / 3) % 1
        fill(c, oval(208 + Math.sin(k * 6 + i) * 3, 676 - k * 26, 2.5 + k * 3), alpha('#ffffff', 0.32 * (1 - k)))
      }
      if (o.night) return
      for (let i = 0; i < 9; i++) {
        const k = (time * 0.03 + i * 0.37) % 1
        fill(c, oval(290 + i * 20 + Math.sin(time * 0.4 + i) * 10, 500 - k * 130, 1.5), alpha('#fff4c4', 0.75 * Math.sin(k * Math.PI)))
      }
    }),
  ]
  if (o.night) props.push(shopNight())
  return {
    w: SHOP_W,
    h: SHOP_H,
    around: o.night ? '#1d2038' : '#33453f',
    back: (c) => paintShopBack(c, o),
    props,
    walls: [
      [0, 0, SHOP_W, WALL + 6],
      [0, 0, 14, SHOP_H],
      [SHOP_W - 14, 0, 14, SHOP_H],
      [0, 730, DOOR[0], 30],
      [DOOR[1], 730, SHOP_W - DOOR[1], 30],
      [22, 210, 246, 138],
      [380, 210, 294, 164],
      [682, 336, 56, 32],
      [698, 210, 174, 42],
      [906, 210, 66, 50],
      [708, 400, 274, 114],
      [84, 498, 122, 48],
      [722, 644, 254, 58],
      [14, 654, 208, 80],
      [384, 716, 46, 20],
      [572, 716, 46, 20],
      [318, 712, 66, 22],
      [616, 714, 72, 20],
      [674, 494, 40, 18],
      [926, 572, 58, 16],
      [232, 716, 44, 12],
      ...extra.walls,
    ],
    spots: [
      { id: 'plants', label: 'Рослини тижня', area: [22, 130, 246, 220], stand: { x: 145, y: 384, dir: 'up' } },
      { id: 'orders', label: 'Замовлення', area: [268, 36, 102, 116], stand: { x: 322, y: 246, dir: 'up' } },
      { id: 'counter', label: 'Прилади й лампи', area: [378, 170, 298, 204], stand: { x: 530, y: 404, dir: 'up' } },
      { id: 'cures', label: 'Ліки для рослин', area: [694, 40, 182, 212], stand: { x: 785, y: 284, dir: 'up' } },
      { id: 'soil', label: 'Ґрунт і горщики', area: [708, 290, 274, 226], stand: { x: 845, y: 546, dir: 'up' } },
      { id: 'box', label: 'Коробка-сюрприз', area: [80, 400, 130, 148], stand: { x: 244, y: 530, dir: 'left' } },
      { id: 'place', label: 'Полиці', area: [720, 585, 258, 118], stand: { x: 688, y: 668, dir: 'right' } },
      { id: 'exit', label: 'До подвір’я', area: [430, 684, 140, 76], stand: { x: 500, y: 722, dir: 'down' } },
    ],
  }
}
