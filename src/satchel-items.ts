export const items = ['reed', 'sunplum', 'glass', 'braid', 'lens'] as const
export type Item = typeof items[number]
export const itemName: Record<Item, string> = {
  reed: '소금 갈대', sunplum: 'Sunplum', glass: '바다 유리', braid: '갈대 땋기', lens: '프리즘 렌즈'
}
export const kilnRecipe = ['braid', 'sunplum', 'glass'] as const
