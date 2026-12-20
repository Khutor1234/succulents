import type { DeviceId, SupplyId } from '../engine/types'
import { castShadow, type Ctx } from './ink'
import { CURE_ITEMS } from './itemCures'
import { DEVICE_ITEMS } from './itemDevices'
import { SOIL_ITEMS } from './itemSoil'
import { TREASURE_ITEMS } from './itemTreasures'

/** Малюнки всього, що продає крамниця, і двох дій без засобів */
export type ItemId = SupplyId | DeviceId | 'lamp1' | 'lamp2' | 'shelf' | 'box' | 'rinse' | 'pickOff' | 'coin' | 'compost' | 'pollen'

const ITEMS: Record<ItemId, (c: Ctx) => void> = { ...SOIL_ITEMS, ...CURE_ITEMS, ...DEVICE_ITEMS, ...TREASURE_ITEMS }
/** У повітрі або на весь малюнок — без тіні на столі */
const FLOATING: ItemId[] = ['loupe', 'brush', 'pickOff']

/** Малює в полі 100×100 від лівого верхнього кута; тло прозоре */
export function paintItem(c: Ctx, id: ItemId): void {
  c.save()
  if (FLOATING.includes(id)) castShadow(c, 54, 95, 30, 4, 0.16)
  else castShadow(c, 52, 93, 48, 6.5, 0.34)
  ITEMS[id](c)
  c.restore()
}
