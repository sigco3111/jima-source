// Job names stay English in the data files because several maps are keyed by
// them. This is the only place they are turned into Korean for the player.
export const jobKo:Record<string,string>={
  'reed mat weaver':'갈대 매트 장인','net mender':'그물 수선공','dye keeper':'염색지기',
  'thread runner':'실심부름꾼','citrus grower':'감귤 재배자','marmalade cook':'마멀레이드 장인',
  'bee tender':'양봉가','shell inlayer':'조개 상감공','hull carpenter':'선체 목수',
  'weather reader':'날씨 읽는 사람','coastal pilot':'연안 도선사','lamp warden':'등잔지기',
  'glass cutter':'유리 세공인','seed librarian':'씨앗 사서','field surveyor':'들판 측량사',
  'seedling keeper':'모종지기','clay artist':'흙 공예가','tile painter':'기와 화공',
  'retired coxswain':'은퇴한 키잡이','bread baker':'빵 굽는 사람','mill keeper':'방앗간지기',
  'pastry apprentice':'제과 견습','tree surgeon':'나무 의사','blossom keeper':'꽃지기',
  'soil reader':'흙 읽는 사람','map painter':'지도 화공','bookbinder':'제본공',
  'ferry bell tuner':'나룻배 종 조율사','potter':'도공','bell caster':'종 주조공',
  'turtle keeper':'거북지기','tide recorder':'조수 기록관','tea blender':'차 배합사',
  'orchard keeper':'과수원지기','herbalist':'약초지기','telescope maker':'망원경 제작자'
}
export const jobLabel=(job:string)=>jobKo[job]??job
