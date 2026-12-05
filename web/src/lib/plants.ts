/** id категорії «Рослини». Вид і теги стосуються лише товарів цієї категорії. */
export const PLANT_CATEGORY = 'plants'

/**
 * Роди (genus) сукулентів — з колонки «Genus» таблиці рослин продавця.
 * На сайті показуються як «Вид»; латиною, бо так їх шукають колекціонери.
 */
export const GENERA = [
  'Aeonium',
  'Agave',
  'Corpuscularia',
  'Cotyledon',
  'Crassula',
  'Dudleya',
  'Echeveria',
  'Graptopetalum',
  'Graptoveria',
  'Greenovia',
  'Haworthia',
  'Kalanchoe',
  // Немає в таблиці продавця, але популярний рід (є в каталозі — «Живі камінці»)
  'Lithops',
  'Pachyphytum',
  'Pachysedum',
  'Pachyveria',
  'Sedeveria',
  'Sedum',
  'Senecio',
] as const

/** Вид за замовчуванням для нової рослини — у таблиці продавця це ~40% усіх рослин. */
export const DEFAULT_GENUS = 'Echeveria'

/** id категорії «Горщики». */
export const POTS_CATEGORY = 'pots'

/**
 * Усі теги товарів. Які з них доступні — залежить від категорії (див. TAGS_BY_CATEGORY):
 * - рослини: «Живець» і «Дітка» (продається живець чи дітка, а не доросла рослина — див. KIND_TAGS) і форми — variegata, cristata, monstrose
 *   і «hybrid» — теж слово в кінці назви для гібрида без власної назви («Echeveria Orion hybrid»). Тег — 'hybridName':
 *   старий тег 'hybrid' (гібрид як походження, тепер поле origin) досі лежить у товарах і ігнорується;
 * - горщики й інструменти: «Б/У» (вживане).
 */
export const ALL_TAGS = ['cutting', 'baby', 'variegata', 'cristata', 'monstrose', 'hybridName', 'used'] as const
export type PlantTag = (typeof ALL_TAGS)[number]

export const PLANT_TAGS: PlantTag[] = ['cutting', 'baby', 'variegata', 'cristata', 'monstrose', 'hybridName']

/** Теги, доступні в категорії; для решти категорій тегів немає. */
export const TAGS_BY_CATEGORY: Record<string, PlantTag[]> = {
  [PLANT_CATEGORY]: PLANT_TAGS,
  [POTS_CATEGORY]: ['used'],
  tools: ['used'],
}
export const tagsFor = (category: string): PlantTag[] => TAGS_BY_CATEGORY[category] ?? []

/**
 * Що продається замість дорослої рослини: живець або дітка. У кожного — галочка-іконка (ножиці / немовля),
 * своє фото (cuttingPhoto / babyPhoto — кругле на картці), «(живець)» / «(дітка)» до назви на екрані й примітка покупцю.
 * Решта (іконки, кольори, назва з позначкою) — у shared/kinds.tsx.
 */
export const KIND_TAGS = ['cutting', 'baby'] as const satisfies readonly PlantTag[]
export type KindTag = (typeof KIND_TAGS)[number]

/** Форми, що пишуться латиною в кінці назви (variegata …). «Живець» — лише українською, у назву не йде. */
export const STATE_TAGS: PlantTag[] = ['variegata', 'cristata', 'monstrose']

/**
 * Усе, що дописується в кінець назви, у тому порядку: «Echeveria Orion hybrid variegata».
 * «hybrid» — не мутація, тож у «Формах», родоводах і аналітиці форм (STATE_TAGS) його немає.
 */
export const NAME_TAGS: PlantTag[] = ['hybridName', ...STATE_TAGS]

/**
 * Лише відомі теги. У старих товарах у базі може лишитися тег 'hybrid' (колись він був «формою»);
 * тепер гібрид — це походження, тож такий тег просто ігноруємо (слово «hybrid» у назві — це тег 'hybridName').
 */
export const knownTags = (tags?: string[]): PlantTag[] =>
  (tags ?? []).filter((t): t is PlantTag => (ALL_TAGS as readonly string[]).includes(t))

/** Насичені кольори кружечків у фільтрах — тих самих відтінків, що й бейджі, але помітні на світлому фоні. */
export const TAG_DOTS: Record<PlantTag, string> = {
  cutting: 'bg-[#c2603a]',
  baby: 'bg-[#b8487a]',
  variegata: 'bg-[#d9b400]',
  cristata: 'bg-brand-500',
  monstrose: 'bg-[#8e4aa8]',
  hybridName: 'bg-[#a8865a]',
  used: 'bg-[#7a6a58]',
}

/** Кольори бейджів: живець — помітний теракотовий, Hybrid — нейтральний пісок, стани — помітні. */
export const TAG_STYLES: Record<PlantTag, string> = {
  cutting: 'bg-[#f6dccf] text-[#7a3317]',
  baby: 'bg-[#f6d6e4] text-[#6e1f44]',
  variegata: 'bg-[#f3e7a8] text-[#5c4a00]',
  cristata: 'bg-brand-100 text-brand-700',
  monstrose: 'bg-[#ead7f0] text-[#5a2a6e]',
  hybridName: 'bg-sand-200 text-ink',
  used: 'bg-[#e8e0d5] text-[#4a3f33]',
}
