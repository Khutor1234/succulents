import type { GamePlant } from '../look'
import data from '../data/plants.json'

/** Рослини магазину з ознаками (зібрано з описів і фото на сайті; оновлювати — docs/game/README.md) */
export const SHOP_PLANTS = data as unknown as GamePlant[]
const byId = new Map(SHOP_PLANTS.map((p) => [p.id, p]))
const byName = new Map(SHOP_PLANTS.map((p) => [p.name, p]))
export const shopPlant = (id: string | undefined) => (id ? byId.get(id) : undefined)
export const shopPlantByName = (name: string) => byName.get(name)
