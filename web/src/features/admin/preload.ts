import type { ComponentType } from 'react'

/** Завантажений код адмінки: є — малюється одразу, без обрисів */
export const admin: { App?: ComponentType } = {}

/** Розділи адмінки — окремий файл; продавцю Layout завантажує його наперед, щоб вони відкривались без лоадера */
export const loadAdmin = () =>
  import('./AdminApp').then((m) => {
    admin.App = m.default
    return m
  })
