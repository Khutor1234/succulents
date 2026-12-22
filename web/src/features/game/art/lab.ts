/**
 * Лабораторія селекціонера (відкривається на 6 рівні): стіл для схрещування з пензликами й пакетиками насіння,
 * стелаж пророщування з прозорими кришками й фітолампами, журнал схрещувань із родоводом, мікроскоп.
 */
import type { Ctx } from './ink'
import { INK, alpha, blob, box, castShadow, down, fill, glow, line, oval, poly, random, solid } from './ink'
import { at, boardTop, decorPlant, floorShadow, label, leaf, moving, nightfall, panel, rosette, shine, slab, still, wood } from './props'
import type { Prop, Scene, SceneLook } from './scene'
import { paintRoom, roomWalls, wallLight, type Room } from './roomShell'

export const LAB_W = 1000
export const LAB_H = 760
/** Де стати, увійшовши з подвір'я */
export const LAB_ENTRY = { x: 500, y: 672 } as const

const ROOM: Room = {
  w: LAB_W, h: LAB_H, wall: 220, door: [436, 564],
  plaster: '#e9efe6', dado: '#f4f6f0', dadoKind: 'tiles', trim: '#5f8f7a', floor: 'lab',
  windows: [{ x: 410, w: 180, arch: true }],
}
const STEEL = '#b9c4c2'
const WOODLAB = '#c9a274'

/** Тумба зі шухлядами й стільниця: низ ліворуч у (x, base) */
function counter(c: Ctx, x: number, base: number, w: number, color = '#f1efe6') {
  floorShadow(c, x, base, w, 30, 0.38)
  slab(c, x + 4, base - 80, w - 8, 80, color, { r: 2, width: 2, depth: 0.3 })
  const n = Math.max(2, Math.round(w / 100))
  for (let i = 0; i < n; i++) {
    const dx = x + 10 + (i * (w - 20)) / n
    const dw = (w - 20) / n - 6
    panel(c, dx, base - 72, dw, 24, color)
    panel(c, dx, base - 44, dw, 36, color)
    for (const y of [base - 60, base - 30]) slab(c, dx + dw / 2 - 10, y - 2, 20, 4, '#8a9694', { r: 2, width: 1 })
  }
  boardTop(c, x - 6, base - 126, w + 12, 44, { color: WOODLAB, lip: 9, seed: Math.round(x) })
}

/** Пакетик насіння з підписом «мама × тато» */
function packet(c: Ctx, x: number, y: number, col: string, text: string, rot: number) {
  at(c, x, y, () => {
    slab(c, -12, -32, 24, 32, '#fff6e2', { r: 2, width: 1.3, depth: 0.12 })
    fill(c, box(-12, -32, 24, 9, [2, 2, 0, 0]), col)
    rosette(c, 0, -14, 6, col, { rings: 2, flat: 0.9, width: 0.4 })
    label(c, text, 0, -4, 6.5, '#4a3a30', { max: 22 })
  }, 1, rot)
}

/** Стіл схрещування: пензлики в склянці, пакетики насіння в коробці, лупа на штативі, квітуча ехеверія */
function crossBench(c: Ctx, x: number, base: number) {
  const w = 300
  counter(c, x, base, w)
  const top = base - 104
  // Квітуча ехеверія — квітконос дугою
  decorPlant(c, x + 36, top + 8, 0.8, 'rosette', { pot: '#c96f45', color: '#9dbcb0', tip: '#e5a5a0', seed: 3 })
  const stalk = blob([[x + 40, top - 22], [x + 48, top - 62], [x + 66, top - 86], [x + 84, top - 88]], false)
  line(c, stalk, 3, '#a8594f')
  line(c, stalk, 1.6, '#e08a7c')
  for (let i = 0; i < 6; i++) {
    const [fx, fy] = [x + 54 + i * 6, top - 74 - Math.sin(i * 0.6) * 12 + i * 2]
    solid(c, blob([[fx - 3, fy - 4], [fx + 3, fy - 4], [fx + 3.4, fy + 3], [fx, fy + 5], [fx - 3.4, fy + 3]]), i % 2 ? '#f28a5a' : '#f6b04c', [fx - 3.4, fy - 4, 7, 9], { width: 0.8 })
  }
  // Склянка з пензликами
  at(c, x + 104, top + 4, () => {
    for (const [dx, a, col] of [[-4, -0.25, '#c9775a'], [0, 0.05, '#3f7a6a'], [4, 0.3, '#d9b25c']] as const) {
      at(c, dx, -22, () => {
        line(c, poly([[0, 0], [0, -34]], false), 3.4, INK)
        line(c, poly([[0, 0], [0, -34]], false), 2, col)
        fill(c, box(-2, -40, 4, 7, [2, 2, 0, 0]), '#a88440')
        fill(c, blob([[-2, -40], [0, -48], [2, -40]]), '#f4e0a0')
      }, 1, a)
    }
    fill(c, box(-10, -24, 20, 24, 3), 'rgba(214,238,240,.7)')
    line(c, box(-10, -24, 20, 24, 3), 1.5, '#5d8089')
    shine(c, -7, -21, 18, 2, 0.6)
  })
  // Коробка з пакетиками насіння
  at(c, x + 178, top + 6, () => {
    slab(c, -46, -20, 92, 22, '#b9824e', { r: 2, width: 1.6 })
    const cols = ['#c98ea6', '#7fae8c', '#e0ab4e', '#8a9ac9', '#d9775a']
    const names = ['A×B', 'Lola×', '×Orion', 'B×C', 'F2']
    for (let i = 0; i < 5; i++) packet(c, -36 + i * 18, -10, cols[i], names[i], (i - 2) * 0.06)
    slab(c, -48, -6, 96, 10, '#a8703f', { r: 2, width: 1.6 })
    label(c, 'Насіння', 0, 0, 8, '#fff4dc')
  })
  // Пінцет і чашки Петрі
  line(c, poly([[x + 240, top + 12], [x + 272, top + 2]], false), 2, '#8a9694')
  for (const [dx, dy] of [[250, -8], [276, -14]]) {
    fill(c, oval(x + dx, top + dy, 13, 5), 'rgba(220,240,240,.7)')
    line(c, oval(x + dx, top + dy, 13, 5), 1.3, '#6f8f8f')
    for (let k = 0; k < 4; k++) fill(c, oval(x + dx - 6 + k * 4, top + dy, 1.2), '#c9a25c')
  }
  // Лупа на штативі з затискачем
  at(c, x + 228, top - 6, () => {
    slab(c, -12, -4, 24, 6, '#3f4b49', { r: 2, width: 1.3 })
    line(c, blob([[0, -4], [-4, -36], [10, -62]], false), 4, '#3f4b49')
    line(c, blob([[0, -4], [-4, -36], [10, -62]], false), 2, '#8a9694')
    fill(c, oval(18, -68, 15, 12), 'rgba(210,240,240,.55)')
    line(c, oval(18, -68, 15, 12), 3, '#a88440')
    fill(c, oval(13, -72, 4, 2.6), 'rgba(255,255,255,.8)')
  })
}

/** Стелаж пророщування: три полиці з лотками під прозорими кришками й фітолампами */
function germination(c: Ctx, x: number, base: number, night: boolean, time: number) {
  const [w, h] = [290, 236]
  floorShadow(c, x, base, w, 28, 0.38)
  for (const px of [x + 4, x + w - 12]) slab(c, px, base - h, 8, h, STEEL, { r: 2, width: 1.6, depth: 0.4 })
  const r = random(7)
  for (let s = 0; s < 3; s++) {
    const y = base - 18 - s * 76
    // Фітолампа над полицею: рожево-фіолетове світло
    const ly = y - 64
    fill(c, poly([[x + 24, ly + 4], [x + w - 24, ly + 4], [x + w - 6, y - 2], [x + 6, y - 2]]), down(c, ly, y, `rgba(230,150,255,${night ? 0.4 : 0.26})`, 'rgba(230,150,255,0)'))
    slab(c, x + 20, ly - 4, w - 40, 8, '#4a4f55', { r: 3, width: 1.4 })
    fill(c, box(x + 26, ly + 3, w - 52, 3, 1.5), '#f2c6ff')
    // Лотки з кришками
    for (let t = 0; t < 3; t++) {
      const tx = x + 18 + t * 86
      slab(c, tx, y - 14, 80, 14, '#2f3533', { r: 2, width: 1.3 })
      for (let k = 0; k < 14; k++) {
        const [sx, sy] = [tx + 6 + (k % 7) * 11, y - 13 + Math.floor(k / 7) * 5]
        leaf(c, sx, sy, 4 + r() * 2, 2.4, -2.2, '#8fc56f', { width: 0.4 })
        leaf(c, sx, sy, 4 + r() * 2, 2.4, -0.9, '#a9d585', { width: 0.4 })
      }
      const lid = blob([[tx - 1, y - 13], [tx + 4, y - 30], [tx + 76, y - 30], [tx + 81, y - 13]])
      fill(c, lid, 'rgba(225,246,250,.38)')
      line(c, lid, 1.3, 'rgba(110,150,160,.8)')
      // Конденсат на кришці
      for (let k = 0; k < 10; k++) fill(c, oval(tx + 8 + r() * 64, y - 28 + r() * 12, 1.2, 1), 'rgba(255,255,255,.75)')
      fill(c, poly([[tx + 10, y - 28], [tx + 22, y - 28], [tx + 14, y - 15], [tx + 6, y - 15]]), 'rgba(255,255,255,.35)')
    }
    slab(c, x, y, w, 7, STEEL, { r: 1, width: 1.5 })
  }
  slab(c, x - 2, base - h - 6, w + 4, 8, STEEL, { r: 2, width: 1.6 })
  // Зверху: гігрометр і обприскувач
  at(c, x + 50, base - h - 6, () => {
    solid(c, oval(0, -14, 13), '#f4f1e6', [-13, -27, 26, 26], { width: 1.5 })
    line(c, poly([[0, -14], [6 + Math.sin(time * 0.3) * 1, -21]], false), 1.4, '#c4412f')
    label(c, '%', 0, -7, 7, '#4a3a30')
  })
  at(c, x + 236, base - h - 6, () => {
    slab(c, -9, -30, 18, 30, '#7fb6c4', { r: 4, width: 1.5 })
    slab(c, -5, -40, 12, 10, '#e8e3d6', { r: 2, width: 1.3 })
    line(c, poly([[7, -36], [16, -38]], false), 2, '#e8e3d6')
  })
}

/** Журнал схрещувань: стіл із розгорнутим зошитом, родовід у рамці, лампа, стос зошитів */
function notesDesk(c: Ctx, x: number, base: number, night: boolean) {
  const w = 280
  floorShadow(c, x, base, w, 40, 0.4)
  for (const px of [x + 8, x + w - 20]) wood(c, px, base - 74, 12, 74, { color: '#8a5a38', vertical: true, seed: px })
  slab(c, x + w - 96, base - 74, 82, 60, '#9a6a40', { r: 2, width: 1.8 })
  for (let i = 0; i < 2; i++) { panel(c, x + w - 90, base - 68 + i * 28, 70, 24, '#9a6a40'); fill(c, oval(x + w - 55, base - 56 + i * 28, 2.2), '#d9b25c') }
  boardTop(c, x - 4, base - 118, w + 8, 42, { color: '#b9824e', lip: 9, seed: 52 })
  const top = base - 96
  // Родовід у рамці: «мама × тато → дитина»
  at(c, x + 70, top - 6, () => {
    slab(c, -50, -76, 100, 74, '#8a5a38', { r: 3, width: 1.8 })
    fill(c, box(-44, -70, 88, 62, 2), '#fbf4e2')
    rosette(c, -24, -54, 9, '#88a9b5', { rings: 2, flat: 0.9, width: 0.5 })
    rosette(c, 24, -54, 9, '#cf8fa0', { rings: 2, flat: 0.9, width: 0.5 })
    for (const s of [-1, 1]) line(c, poly([[s * 24, -44], [s * 24, -38], [0, -38], [0, -30]], false), 1.4, '#7a5a44')
    rosette(c, 0, -20, 9, '#a994bd', { rings: 2, flat: 0.9, width: 0.5 })
    line(c, poly([[-5, -58], [5, -50]], false), 1.6, '#d9662f')
    line(c, poly([[5, -58], [-5, -50]], false), 1.6, '#d9662f')
    line(c, poly([[-28, 0], [-34, 8]], false), 3, '#6a4630')
  })
  // Розгорнутий журнал
  const [jx, jy] = [x + 168, top + 2]
  castShadow(c, jx + 4, jy + 10, 56, 8, 0.3)
  solid(c, blob([[jx - 52, jy + 8], [jx - 48, jy - 16], [jx, jy - 13], [jx + 48, jy - 16], [jx + 52, jy + 8], [jx, jy + 11]]), '#fbf2dc', [jx - 52, jy - 16, 104, 27], { width: 1.6 })
  fill(c, box(jx - 1, jy - 13, 2, 24), '#3f7a6a')
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) line(c, poly([[jx + s * 8, jy - 8 + i * 4], [jx + s * 42, jy - 8 + i * 4]], false), 0.8, alpha(INK, 0.4))
  label(c, '×', jx - 26, jy - 9, 8, '#d9662f')
  line(c, poly([[jx + 30, jy + 6], [jx + 56, jy - 6]], false), 2.6, '#d9b25c')
  // Стос зошитів
  for (let i = 0; i < 4; i++) slab(c, x + w - 64 + (i % 2) * 3, top - 4 - i * 6, 46, 7, ['#3f7a6a', '#c9775a', '#d9b25c', '#5b6f8f'][i], { r: 1, width: 1.2 })
  // Настільна лампа
  const [lx, ly] = [x + w - 22, top - 30]
  if (night) fill(c, oval(lx - 20, ly + 10, 70), glow(c, lx - 20, ly + 10, 70, 'rgba(255,222,140,.7)', 'rgba(255,210,110,0)'))
  line(c, blob([[lx, top + 4], [lx + 4, ly], [lx - 18, ly - 16]], false), 3, '#3f4b49')
  solid(c, blob([[lx - 30, ly - 10], [lx - 20, ly - 24], [lx - 6, ly - 14], [lx - 14, ly - 2]]), '#c4412f', [lx - 30, ly - 24, 24, 22], { width: 1.5 })
}

/** Мікроскоп на столі з предметними скельцями, лампою й зразком листка */
function microscopeTable(c: Ctx, x: number, base: number, night: boolean) {
  const w = 270
  floorShadow(c, x, base, w, 40, 0.4)
  for (const px of [x + 8, x + w - 20]) slab(c, px, base - 76, 10, 76, STEEL, { r: 2, width: 1.6 })
  slab(c, x + 14, base - 30, w - 28, 6, STEEL, { r: 2, width: 1.4 })
  boardTop(c, x - 4, base - 118, w + 8, 42, { color: '#e8e6dc', lip: 8, seed: 61 })
  const top = base - 96
  // Мікроскоп
  at(c, x + 110, top + 4, () => {
    castShadow(c, 6, 2, 34, 7, 0.36)
    slab(c, -26, -10, 52, 12, '#2f3a3c', { r: 4, width: 1.6 })
    solid(c, blob([[6, -10], [14, -40], [12, -74], [2, -82], [-6, -70], [-2, -44], [-6, -10]]), '#e9ece6', [-6, -82, 20, 72], { width: 1.8 })
    slab(c, -24, -36, 34, 6, '#2f3a3c', { r: 2, width: 1.4 })
    fill(c, box(-14, -38, 16, 3, 1), 'rgba(210,240,240,.9)')
    for (const [dx, h] of [[-12, 10], [-6, 13], [0, 9]] as const) slab(c, dx - 2.5, -52, 5, h, '#a88440', { r: 1.5, width: 1 })
    solid(c, poly([[-16, -56], [6, -56], [2, -66], [-12, -66]]), '#2f3a3c', [-16, -66, 22, 10], { width: 1.4 })
    at(c, -6, -66, () => {
      slab(c, -5, -38, 10, 38, '#2f3a3c', { r: 2, width: 1.4 })
      slab(c, -6.5, -44, 13, 8, '#a88440', { r: 2, width: 1.2 })
    }, 1, -0.4)
    for (const s of [-1, 1]) solid(c, oval(4 + s * 13, -30, 5), '#c9c9c0', [s * 13 - 1, -35, 10, 10], { width: 1.2 })
    fill(c, oval(-7, -12, 4, 2), night ? '#fff3c4' : '#fff6dc')
  }, 1.45)
  // Скельця, коробочка, листок-зразок, лампа
  for (let i = 0; i < 3; i++) at(c, x + 180 + i * 6, top + 2 - i * 3, () => slab(c, -16, -5, 32, 8, 'rgba(225,246,250,.8)' as string, { r: 1, width: 1 }), 1, 0.08 * i)
  slab(c, x + 206, top - 16, 40, 14, '#3f7a6a', { r: 2, width: 1.4 })
  leaf(c, x + 40, top + 4, 22, 11, -0.4, '#8fb597', { width: 0.8, tip: '#e8a598' })
  decorPlant(c, x + w - 24, top + 10, 0.55, 'rosette', { pot: '#e9dcc3', color: '#b7a3cf', seed: 8 })
  if (night) fill(c, oval(x + 110, top - 40, 90), glow(c, x + 110, top - 40, 90, 'rgba(255,236,190,.4)', 'rgba(255,236,190,0)'))
}

/** Мийка під вікном: латунний кран, горщики, що сохнуть догори дном */
function sink(c: Ctx, x: number, base: number) {
  const w = 200
  counter(c, x, base, w, '#e9efe6')
  const top = base - 104
  fill(c, box(x + 54, top - 6, 92, 16, 4), '#a9b7b4')
  fill(c, box(x + 60, top - 3, 80, 10, 3), down(c, top - 3, top + 7, '#6f8584', '#c9d6d4'))
  line(c, blob([[x + 100, top - 6], [x + 100, top - 30], [x + 112, top - 34], [x + 116, top - 24]], false), 4, '#a88440')
  for (const [dx, col] of [[24, '#c96f45'], [166, '#d88e6a']] as const) {
    solid(c, poly([[x + dx - 12, top + 4], [x + dx + 12, top + 4], [x + dx + 9, top - 16], [x + dx - 9, top - 16]]), col, [x + dx - 12, top - 16, 24, 20], { width: 1.5 })
  }
}

/** Візок із живцями: на двох полицях листочки ехеверій пускають корінці й крихітні розетки */
function trolley(c: Ctx, x: number, base: number) {
  const w = 140
  castShadow(c, x + 4, base - 2, w * 0.55, 12, 0.4)
  for (const k of [-w / 2 + 4, w / 2 - 10]) slab(c, x + k, base - 96, 6, 90, STEEL, { r: 2, width: 1.4 })
  for (const k of [-w / 2 + 8, w / 2 - 8]) { fill(c, oval(x + k, base - 3, 6), '#3f4b49'); fill(c, oval(x + k, base - 4, 2), '#9aa6a4') }
  const tray = (y: number, seed: number) => {
    slab(c, x - w / 2, y, w, 8, STEEL, { r: 2, width: 1.5 })
    slab(c, x - w / 2 + 8, y - 12, w - 16, 12, '#4a3a32', { r: 2, width: 1.3 })
    for (let i = 0; i < 7; i++) {
      const lx = x - w / 2 + 18 + i * 17
      leaf(c, lx, y - 10, 13, 6, -2.4 + (i % 2) * 0.3, ['#9dbcb0', '#b7a3cf', '#a9c98f'][(i + seed) % 3], { width: 0.6, tip: '#e8a598' })
      line(c, poly([[lx - 1, y - 9], [lx - 3, y - 4]], false), 0.8, '#e9d9c0')
      if ((i + seed) % 2) rosette(c, lx + 2, y - 12, 4, '#8fc56f', { rings: 2, flat: 0.8, width: 0.4 })
    }
  }
  tray(base - 52, 0)
  tray(base - 100, 1)
  slab(c, x + w / 2 - 34, base - 124, 22, 10, '#fbf4e2', { r: 1, width: 1 })
  label(c, 'Живці', x + w / 2 - 23, base - 119, 6, '#4a3a30')
}

/** Табурет */
function stool(c: Ctx, x: number, base: number) {
  castShadow(c, x + 3, base - 2, 20, 6, 0.36)
  for (const k of [-12, 8]) slab(c, x + k, base - 40, 4, 40, '#5a6664', { r: 1, width: 1.3 })
  line(c, poly([[x - 12, base - 14], [x + 12, base - 14]], false), 2, '#5a6664')
  solid(c, oval(x, base - 42, 18, 7), '#3f7a6a', [x - 18, base - 49, 36, 14], { width: 1.6 })
}

export function labScene(o: SceneLook & { decor?: readonly string[] }): Scene {
  const W = ROOM.wall
  const props: Prop[] = [
    still(W + 70, [10, 60, 350, 240], (c) => crossBench(c, 34, W + 70)),
    still(W + 50, [400, 120, 220, 160], (c) => sink(c, 400, W + 50)),
    moving(W + 70, [660, 30, 330, 270], (c, t) => germination(c, 680, W + 70, o.night, t)),
    still(560, [40, 400, 320, 170], (c) => notesDesk(c, 60, 560, o.night)),
    still(600, [80, 540, 60, 70], (c) => stool(c, 110, 600)),
    still(560, [640, 400, 310, 170], (c) => microscopeTable(c, 664, 560, o.night)),
    still(600, [830, 540, 60, 70], (c) => stool(c, 860, 600)),
    // Великі горщики біля дверей
    still(712, [330, 600, 120, 120], (c) => { castShadow(c, 380, 708, 34, 9, 0.38); decorPlant(c, 378, 712, 1.2, 'aloe', { pot: '#5f95a8', style: 'stripe', seed: 4 }) }),
    still(712, [560, 600, 120, 120], (c) => { castShadow(c, 624, 708, 34, 9, 0.38); decorPlant(c, 622, 712, 1.1, 'barrel', { pot: '#e9dcc3', bloom: '#f2b04a', seed: 6 }) }),
    still(700, [880, 560, 110, 150], (c) => { castShadow(c, 940, 696, 38, 10, 0.38); decorPlant(c, 936, 700, 1.4, 'snake', { pot: '#c96f45', style: 'zig', seed: 9 }) }),
    // Плакат «Будова квітки» й годинник на стіні
    still(1, [228, 30, 120, 110], (c) => {
      slab(c, 238, 40, 96, 88, '#fbf4e2', { r: 2, width: 1.6, depth: 0.1 })
      label(c, 'Квітка', 286, 54, 10, '#3f5a50')
      for (let i = 0; i < 5; i++) leaf(c, 286, 92, 22, 10, -1.57 + (i - 2) * 0.45, '#f28a5a', { width: 0.7, tip: '#f6c04c' })
      line(c, poly([[286, 92], [286, 120]], false), 2, '#6f9f73')
      fill(c, oval(286, 92, 4), '#f6d65a')
    }),
    still(1, [334, 40, 80, 80], (c) => {
      solid(c, oval(372, 78, 24), '#fbf8ee', [348, 54, 48, 48], { width: 2.2 })
      line(c, poly([[372, 78], [372, 61]], false), 2, INK)
      line(c, poly([[372, 78], [383, 84]], false), 2, INK)
    }),
    still(1, [100, 20, 140, 120], (c) => wallLight(c, 150, 80, o.night)),
    still(1, [580, 20, 140, 120], (c) => wallLight(c, 636, 80, o.night)),
    still(470, [420, 330, 170, 150], (c) => trolley(c, 500, 470)),
  ]
  if (o.night) props.push(nightfall(LAB_W, LAB_H, [
    { x: 170, y: 90, r: 170, power: 0.85 }, { x: 830, y: 90, r: 170, power: 0.85 }, { x: 825, y: 200, r: 200, flat: 0.8, power: 0.75, color: '#f0c8ff' },
    { x: 500, y: 420, r: 280, flat: 0.6, power: 0.6 }, { x: 300, y: 470, r: 170, flat: 0.8, power: 0.9 }, { x: 774, y: 470, r: 170, flat: 0.8, power: 0.8 },
    { x: 500, y: 650, r: 220, flat: 0.6, power: 0.5 },
  ], { dark: '#8088c4', edge: '#5d64aa' }))
  return {
    w: LAB_W,
    h: LAB_H,
    around: o.night ? '#1d2038' : '#33453f',
    back: (c) => paintRoom(c, o, ROOM),
    props,
    walls: [
      ...roomWalls(ROOM),
      [30, W + 24, 310, 50], [398, W + 8, 206, 46], [676, W + 26, 298, 48],
      [56, 520, 288, 42], [94, 588, 34, 14], [428, 452, 144, 18],
      [660, 520, 278, 42], [844, 588, 34, 14],
      [350, 694, 60, 22], [592, 694, 60, 22], [904, 680, 74, 24],
    ],
    spots: [
      { id: 'cross', label: 'Схрещування', area: [34, 120, 300, 170], stand: { x: 190, y: 322, dir: 'up' } },
      { id: 'seeds', label: 'Пророщування', area: [680, 50, 290, 240], stand: { x: 824, y: 322, dir: 'up' } },
      { id: 'notes', label: 'Журнал схрещувань', area: [60, 400, 280, 162], stand: { x: 224, y: 596, dir: 'up' } },
      { id: 'microscope', label: 'Мікроскоп', area: [664, 410, 270, 152], stand: { x: 770, y: 596, dir: 'up' } },
      { id: 'exit', label: 'До подвір’я', area: [430, 684, 140, 76], stand: { x: 500, y: 722, dir: 'down' } },
    ],
  }
}
