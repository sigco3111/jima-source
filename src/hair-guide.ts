import type {GroomGuide,GroomChain} from './groom/types.ts'
export type Card=GroomGuide&{region:'fringe'|'cheek'|'veil'|'part'|'sprig'}
export type Deck={guides:Card[],chains:GroomChain[]}
