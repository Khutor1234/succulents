/**
 * Вкладки розділів адмінки — одним списком і для самих сторінок, і для огляду (AdminHome.tsx): нова вкладка,
 * додана сюди, сама з'являється кнопкою на головній адмінки (прохання власниці 19.12.2026 — щоб нічого не губилось).
 * Перша вкладка розділу — без параметра в адресі, решта — ?tab=<id>.
 */
export const ORDER_TABS = ['orders', 'chats', 'flow'] as const
export const PRODUCT_TABS = ['list', 'lists', 'disabled', 'categories'] as const
export const CUSTOMER_TABS = ['customers', 'collections', 'visits', 'reviews'] as const
export const ANALYTICS_TABS = ['sales', 'levels', 'plants', 'pedigrees'] as const
export const TOOL_TABS = ['claude', 'fixes', 'import', 'deleted'] as const

/** Кнопки розділу на огляді: адреса й назва кожної вкладки */
export const tabLinks = <T extends string>(to: string, tabs: readonly T[], label: (id: T) => string) =>
  tabs.map((id, i) => ({ to: i === 0 ? to : `${to}?tab=${id}`, label: label(id) }))
