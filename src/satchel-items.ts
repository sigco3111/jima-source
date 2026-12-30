export const items = ['reed', 'sunplum', 'glass', 'braid', 'lens'] as const
export type Item = typeof items[number]
export const itemName: Record<Item, string> = {
  reed: 'Salt reed', sunplum: 'Sunplum', glass: 'Sea glass', braid: 'Reed braid', lens: 'Prism lens'
}
export const kilnRecipe = ['braid', 'sunplum', 'glass'] as const
