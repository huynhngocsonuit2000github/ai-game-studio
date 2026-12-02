export const LANES = 4;
export const COLUMNS = 8;
export const HZ = 30;
export const ticks = (seconds: number) => Math.round(seconds * HZ);

export const originals = ['raincourt', 'pump-gallery', 'lightning-dome'] as const;
export const levels = [...originals, 'firefly-lane', 'veil-garden', 'lantern-festival', 'moon-canal', 'tidal-crossing', 'glass-koi'] as const;
export const puzzles = ['unveil', 'drum-stop', 'dry-foot', 'cross-arc'] as const;
export type PuzzleId = typeof puzzles[number];
export const adventureIds = ['exp-courtyard', 'exp-burrow'] as const;
export type AdventureId = typeof adventureIds[number];
export type ScenarioId = LevelId | PuzzleId | AdventureId;
export type AdventureEnemy = 'ceramic' | 'borer';
export const isAdventureEnemy = (id: string): id is AdventureEnemy => id === 'ceramic' || id === 'borer';
export const originalCards = ['fern', 'pitcher', 'bramble', 'orchid', 'moss', 'pod'] as const;
export const moonwaterCards = ['lamp', 'anchor', 'conductor'] as const;
export const cardIds = [...originalCards, ...moonwaterCards] as const;
export const moonwaterEnemies = ['digger', 'drummer', 'parasol', 'carrier', 'skater', 'glass-koi'] as const;
export const moonwaterUnits = new Set<string>([...moonwaterCards, ...moonwaterEnemies]);
export const bosses = new Set<string>(['keeper', 'glass-koi']);
export type Rank = 1 | 2 | 3;
export type LevelId = typeof levels[number];
export type CardId = typeof cardIds[number];
export type EnemyId = 'walker' | 'courier' | 'porter' | 'raincoat' | 'mender' | 'keeper' | typeof moonwaterEnemies[number] | AdventureEnemy;
export type Card = { id: CardId; label: string; cost: number; hp: number; placementCooldownSeconds: number; rank?: Rank } & (
  | { id: 'pitcher'; payout: number; payoutSeconds: number }
  | { id: 'fern'; damage: number; cooldownSeconds: number; rangeTiles: number; flightSeconds: number }
  | { id: 'bramble'; damage: number; cooldownSeconds: number; rangeTiles: number; rootSeconds: number }
  | { id: 'orchid'; damage: number; cooldownSeconds: number; rangeTiles: number; armSeconds: number;
        dryAdditionalTargets: number; wetAdditionalTargets: number; jumpRangeTiles: number; jumpDamage: number[] }
  | { id: 'moss'; wetHealPerSecond: number; regenDelaySeconds: number }
  | { id: 'lamp'; revealTiles: number }
  | { id: 'anchor'; protectTiles: number }
  | { id: 'conductor'; nearOrchidTiles: number; transferReachTiles: number; damage: number; transferCooldownSeconds: number }
  | { id: 'pod'; damage: number; triggerRadius: number; blastRadius: number; armSeconds: number }
);
type Ability = {
  digger: { triggerX: number; emergeX: number; tunnelSeconds: number };
  drummer: { cadenceSeconds: number; tellSeconds: number; reachTiles: number; maxAllies: number; buffSeconds: number; speedMultiplier: number };
  parasol: { lobMultiplier: number; foldedSeconds: number };
  carrier: { dropX: number; tellSeconds: number; hatchSeconds: number; hatchEnemy: EnemyId; maxHatches: number };
  skater: { floodedSpeedMultiplier: number };
  'glass-koi': { phaseTwoHpRatio: number; biteTellSeconds: number; diveCadenceSeconds: number; diveTellSeconds: number; diveAdvanceTiles: number; diveMinX: number };
};
export type Hostile = {
  id: EnemyId; label: string; hp: number; speedTilesPerSecond: number;
  armor?: number; biteDamage: number; biteSeconds: number; coreDamage: number;
} & ({ id: Exclude<EnemyId, keyof Ability>; ability?: never } |
  { [Id in keyof Ability]: { id: Id; ability: Ability[Id] } }[keyof Ability]);
export type SpawnGroup = { offsetSeconds: number; lane: number; enemy: EnemyId; count: number; gapSeconds: number };
export type Wave = { number: number; atSeconds: number; announceLeadSeconds: number; groups: SpawnGroup[] };
export type Sprite = { asset: string; size: [number, number]; anchorPx: [number, number] };
export type Window = { lane: number; startSeconds: number; endSeconds: number; warningSeconds?: number };
export type Puzzle = { maxPlacements: number; objective: string; hint: string };
export type Content = {
  adventure?: { columns: readonly { lane: number; col: number; hp: number }[]; keeper: 'sprout' };
  level: { id: ScenarioId; zone?: 'grove' | 'canal'; loanCardId?: CardId | null; suggestedDeck?: CardId[];
    fog?: Window[]; tide?: Window[]; puzzle?: Puzzle; title: string; startingStock: number; coreHealth: number;
    waterEnabled: boolean; cardUnlocks: Partial<Record<CardId, { wave: number; trigger: 'announcement' }>>; waves: Wave[]; faults: { atSeconds: number; lane: number; warningSeconds: number; closedSeconds: number }[] };
  cards: Card[];
  hostiles: Hostile[];
  arena: {
    artSize: [number, number]; boardAsset: string; xPlantSpan: [number, number];
    cardAsset?: string; visualRowEdges: number[]; feetY: number[]; valveX: number; entranceX: number;
  };
  sprites: Record<CardId | Exclude<EnemyId, AdventureEnemy>, Sprite>;
  preparationSeconds: number;
  drops: {
    ambientFirstSeconds: number; ambientEverySeconds: number; ambientValue: number;
    openingAmbientValue: number; openingAmbientPayouts: number; eliteValue: number;
    eliteIds: EnemyId[]; maxEliteOnField: number; autoCreditSeconds: number; maxOnField: number; maxPitchers: number;
  };
  bell: { charges: number; ordinaryLaneStunSeconds: number };
  rerouteCooldownSeconds: number;
};

export type Campaign = Record<LevelId | PuzzleId, Content>;
export type NurseryData = {
  schemaVersion: 1; saveKey: string;
  economy: { stageClearRewardOriginal: number; stageClearRewardExpansion: number; additionalStarReward: number; rankPrice: Record<2 | 3, number> };
  plants: { id: CardId; rank2: Modifiers; rank3: Modifiers; visualCue: string }[];
};
type Modifiers = Partial<Record<'payoutAdd' | 'damagePct' | 'hpPct' | 'rootSecondsAdd' | 'wetHealRatePct' | 'radiusTilesAdd' | 'targetReachTilesAdd', number>>;
export type GameData = { campaign: Campaign; nursery: NurseryData; plants: Card[]; portraits: Record<CardId, Sprite> };

export function rankedCard(card: Card, rank: Rank, nursery: NurseryData): Card {
  const spec = nursery.plants.find(({ id }) => id === card.id);
  const mod = rank === 1 ? {} : (rank === 2 ? spec?.rank2 : spec?.rank3) ?? {};
  const scale = (value: number, pct = 100) => Math.round(value * pct / 100);
  const base = { ...card, rank, hp: scale(card.hp, mod.hpPct) };
  switch (base.id) {
    case 'pitcher': base.payout += mod.payoutAdd ?? 0; break;
    case 'fern': case 'pod': base.damage = scale(base.damage, mod.damagePct); break;
    case 'orchid':
      base.damage = scale(base.damage, mod.damagePct);
      base.jumpDamage = base.jumpDamage.map((damage) => scale(damage, mod.damagePct));
      Object.freeze(base.jumpDamage);
      break;
    case 'bramble': base.rootSeconds += mod.rootSecondsAdd ?? 0; break;
    case 'moss': base.wetHealPerSecond *= (mod.wetHealRatePct ?? 100) / 100; break;
    case 'lamp': base.revealTiles += mod.radiusTilesAdd ?? 0; break;
    case 'anchor': base.protectTiles += mod.radiusTilesAdd ?? 0; break;
    case 'conductor':
      base.damage = scale(base.damage, mod.damagePct);
      base.transferReachTiles += mod.targetReachTilesAdd ?? 0;
      break;
  }
  return Object.freeze(base);
}

export function cardStats(card: Card): Record<string, number> {
  const base = { 'Sức bền': card.hp };
  switch (card.id) {
    case 'pitcher': return { ...base, 'Ánh Hạt mỗi lần': card.payout };
    case 'fern': case 'pod': return { ...base, 'Sát thương': card.damage };
    case 'bramble': return { ...base, 'Giữ chân (giây)': card.rootSeconds };
    case 'orchid': return { ...base, 'Sát thương': card.damage, 'Tia nối 1': card.jumpDamage[0], 'Tia nối 2': card.jumpDamage[1], 'Tia nối 3': card.jumpDamage[2] };
    case 'moss': return { ...base, 'Hồi HP/giây': card.wetHealPerSecond };
    case 'lamp': return { ...base, 'Tầm chiếu (ô)': card.revealTiles };
    case 'anchor': return { ...base, 'Tầm bảo vệ (ô)': card.protectTiles };
    case 'conductor': return { ...base, 'Sát thương chuyển luống': card.damage, 'Tầm nối (ô)': card.transferReachTiles, 'Hồi chuyển tia (giây)': card.transferCooldownSeconds };
  }
}

export const roles: Record<CardId, string> = {
  pitcher: 'Kinh tế', fern: 'Bắn cầu vồng', bramble: 'Giữ chân',
  orchid: 'Sét dây chuyền', moss: 'Chắn luống', pod: 'Nổ một lần',
  lamp: 'Chiếu sáng', anchor: 'Chặn và giữ nền', conductor: 'Nối sét sang luống',
};

export function cardDescription(card: Card, content: Content) {
  switch (card.id) {
    case 'pitcher': return `Thả ${card.payout} Ánh Hạt mỗi ${card.payoutSeconds} giây. Tối đa ${content.drops.maxPitchers} bình.`;
    case 'fern': return content.adventure
      ? `Phá vỏ Kén Sành. Cột Gốm chặn đạn. Tầm ${card.rangeTiles} ô.`
      : `Đạn vòng qua giáp. Tầm ${card.rangeTiles} ô.`;
    case 'bramble': return `Giữ chân địch ${card.rootSeconds} giây. Chỉ làm chậm Thợ Vườn Gốm.`;
    case 'orchid': return content.level.waterEnabled
      ? `Nối tối đa ${1 + card.dryAdditionalTargets} địch, hoặc ${1 + card.wetAdditionalTargets} khi tưới. Áo Mưa miễn nhiễm.`
      : `Nối tối đa ${1 + card.dryAdditionalTargets} địch. Áo Mưa miễn nhiễm.`;
    case 'moss': return `Khi có nước, hồi ${card.wetHealPerSecond} HP/giây sau ${card.regenDelaySeconds} giây không bị đánh.`;
    case 'lamp': return `Rọi sương trong ${card.revealTiles} ô cùng luống.`;
    case 'anchor': return `Giữ nhịp hồi cho cây trong ${card.protectTiles} ô cùng luống khi ngập.`;
    case 'conductor': return `Nối ${card.damage} sát thương từ Lan Sét đang tưới. Hồi ${card.transferCooldownSeconds} giây.`;
    case 'pod': return `Nạp ${card.armSeconds} giây rồi nổ một lần khi địch đến gần.`;
  }
}
