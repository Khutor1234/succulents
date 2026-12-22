/** Вигляд теплиці, який гравець вибирає сам: підлога всередині й колір рам (і всередині, і з подвір'я) */
export type GreenhouseFloor = 'brick' | 'terracotta' | 'wood' | 'pebble'
export type GreenhouseFrame = 'white' | 'green' | 'black' | 'copper'
export interface GreenhouseLook {
  /** brick — класична підлога свого розміру (камінь у малих, кахель у великих) */
  floor?: GreenhouseFloor
  /** white — як було: світлі рами свого розміру */
  frame?: GreenhouseFrame
}
/** Рама: колір брусків, темна оздоба (карнизи, гребінь) і двері */
export const FRAME_PAINT: Record<Exclude<GreenhouseFrame, 'white'>, { bar: string; trim: string; door: string }> = {
  green: { bar: '#5f9179', trim: '#2f5a49', door: '#79a58e' },
  black: { bar: '#43494a', trim: '#232828', door: '#555c5c' },
  copper: { bar: '#c07a4c', trim: '#6e4128', door: '#cf9268' },
}
