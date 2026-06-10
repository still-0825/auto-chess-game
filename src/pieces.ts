import { GamePiece, PieceType } from './types';

export interface PieceMetadata {
  name: string;
  icon: string;
  label: string;
  color: string;
  subColor: string;
  shadowColor: string;
  baseCoords: [number, number][];
  effectName: string;
  effectUnit: string;
  effectScaling: [number, number, number]; // Values for rarity 1, 2, 3
}

export const PIECE_METADATA: Record<PieceType, PieceMetadata> = {
  sword: {
    name: '攻撃の剣',
    icon: 'Sword',
    label: '攻撃力',
    color: 'bg-red-500 border-red-700 text-white',
    subColor: 'text-red-400',
    shadowColor: 'shadow-red-500/50',
    baseCoords: [[0, -1], [0, 0], [0, 1], [0, 2]], // I shape
    effectName: '攻撃力',
    effectUnit: '',
    effectScaling: [15, 30, 45],
  },
  shield: {
    name: '鉄壁の盾',
    icon: 'Shield',
    label: '防御力',
    color: 'bg-blue-500 border-blue-700 text-white',
    subColor: 'text-blue-400',
    shadowColor: 'shadow-blue-500/50',
    baseCoords: [[0, 0], [0, 1], [1, 0], [1, 1]], // O shape
    effectName: 'HP/防御力',
    effectUnit: '',
    effectScaling: [20, 40, 60], // Will grant larger HP boost + flat defense boost (Rarity * 4) [4, 8, 12]
  },
  heart: {
    name: '心魂の結晶',
    icon: 'Heart',
    label: '秒間回復',
    color: 'bg-pink-500 border-pink-700 text-white',
    subColor: 'text-pink-400',
    shadowColor: 'shadow-pink-500/50',
    baseCoords: [[0, -1], [0, 0], [0, 1], [1, 0]], // T shape
    effectName: '秒間回復',
    effectUnit: 'HP/秒',
    effectScaling: [2, 4, 6],
  },
  lightning: {
    name: '疾風の雷',
    icon: 'Zap',
    label: '攻撃速度',
    color: 'bg-amber-500 border-amber-700 text-amber-950',
    subColor: 'text-amber-800',
    shadowColor: 'shadow-amber-500/50',
    baseCoords: [[-1, 0], [0, 0], [1, 0], [1, 1]], // L shape
    effectName: '攻撃速度',
    effectUnit: '%',
    effectScaling: [20, 40, 60],
  },
  eye: {
    name: '賢者の魔眼',
    icon: 'Eye',
    label: 'クリティカル',
    color: 'bg-purple-500 border-purple-700 text-white',
    subColor: 'text-purple-400',
    shadowColor: 'shadow-purple-500/50',
    baseCoords: [[-1, 0], [0, 0], [1, 0], [1, -1]], // J shape
    effectName: 'クリティカル率',
    effectUnit: '%',
    effectScaling: [15, 30, 45],
  },
  wing: {
    name: '神速の翼',
    icon: 'Wind',
    label: '回避率',
    color: 'bg-emerald-500 border-emerald-700 text-white',
    subColor: 'text-emerald-400',
    shadowColor: 'shadow-emerald-500/50',
    baseCoords: [[0, 0], [0, 1], [1, -1], [1, 0]], // S shape
    effectName: '回避率',
    effectUnit: '%',
    effectScaling: [10, 20, 30],
  },
  blood: {
    name: '不死の血晶',
    icon: 'Droplet',
    label: 'ライフ吸血',
    color: 'bg-rose-700 border-rose-900 text-white',
    subColor: 'text-rose-400',
    shadowColor: 'shadow-rose-950/50',
    baseCoords: [[0, -1], [0, 0], [1, 0], [1, 1]], // Z shape
    effectName: '吸血率',
    effectUnit: '%',
    effectScaling: [8, 16, 24],
  },
};

// Rotate coords 90deg clockwise: (row, col) => (col, -row)
export function rotateCoords(coords: [number, number][]): [number, number][] {
  return coords.map(([r, c]) => [c, -r]);
}

// Normalize coords so that pivot/center is adjusted (optional standard centering)
export function normalizeCoords(coords: [number, number][]): [number, number][] {
  return coords;
}

// Generate new game piece with specific configuration
export function generatePiece(type: PieceType, rarity: 1 | 2 | 3): GamePiece {
  const metadata = PIECE_METADATA[type];
  let currentCoords = [...metadata.baseCoords] as [number, number][];

  // Randomly rotate 0 to 3 times to vary start rotation
  const rotateCount = Math.floor(Math.random() * 4);
  for (let i = 0; i < rotateCount; i++) {
    currentCoords = rotateCoords(currentCoords);
  }

  const rotations = [0, 90, 180, 270];

  return {
    id: `piece_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type,
    rarity,
    coords: currentCoords,
    rotation: rotations[rotateCount] as 0 | 90 | 180 | 270,
    isPlaced: false,
    gridRow: null,
    gridCol: null,
  };
}

// Random pick piece
export function generateRandomPiece(waveNum: number): GamePiece {
  const types: PieceType[] = ['sword', 'shield', 'heart', 'lightning', 'eye', 'wing', 'blood'];
  const randomType = types[Math.floor(Math.random() * types.length)];

  // Rarity determination based on wave level
  // Wave 1-2: mainly rarity 1 (90%), rarity 2 (10%), rarity 3 (0%)
  // Wave 3-5: rarity 1 (60%), rarity 2 (30%), rarity 3 (10%)
  // Wave 6-9: rarity 1 (30%), rarity 2 (50%), rarity 3 (20%)
  const rng = Math.random() * 100;
  let rarity: 1 | 2 | 3 = 1;

  if (waveNum <= 2) {
    if (rng > 90) rarity = 2;
  } else if (waveNum <= 5) {
    if (rng > 90) rarity = 3;
    else if (rng > 60) rarity = 2;
  } else {
    if (rng > 80) rarity = 3;
    else if (rng > 30) rarity = 2;
  }

  return generatePiece(randomType, rarity);
}

// Calculate the active stats of the Hero based on placed pieces in the 5x5 grid
export function calculateHeroStats(placedPieces: GamePiece[]) {
  // Base Hero Stats
  let bonusAttack = 0;
  let bonusMaxHp = 0;
  let bonusDefense = 0;
  let bonusRecovery = 0;
  let bonusSpeedPercent = 0; // Cumulative attack speed percent increase
  let bonusCritRate = 0; // Decimal rate
  let bonusDodgeRate = 0; // Decimal rate
  let bonusLifeSteal = 0; // Decimal rate

  placedPieces.forEach((p) => {
    const scale = p.rarity - 1; // index 0, 1, 2
    const ratingValues = PIECE_METADATA[p.type].effectScaling;
    const value = ratingValues[scale];

    switch (p.type) {
      case 'sword':
        bonusAttack += value;
        break;
      case 'shield':
        bonusMaxHp += value * 2; // Rarity 1: +40, 2: +80, 3: +120
        bonusDefense += p.rarity * 4; // Rarity 1: +4, 2: +8, 3: +12
        break;
      case 'heart':
        bonusRecovery += value; // +2, +4, +6
        break;
      case 'lightning':
        bonusSpeedPercent += value; // +20%, +40%, +60%
        break;
      case 'eye':
        bonusCritRate += value / 100; // +15%, +30%, +45%
        break;
      case 'wing':
        bonusDodgeRate += value / 100; // +10%, +20%, +30%
        break;
      case 'blood':
        bonusLifeSteal += value / 100; // +8%, +16%, +24%
        break;
    }
  });

  return {
    attack: 12 + bonusAttack,
    maxHp: 100 + bonusMaxHp,
    defense: bonusDefense,
    recovery: bonusRecovery,
    speed: 1.0 + bonusSpeedPercent / 100, // Speed factor: 1.0 = baseline, 1.6 = 60% faster attack rate
    critRate: 0.05 + bonusCritRate,
    dodgeRate: 0.0 + bonusDodgeRate,
    lifeSteal: 0.0 + bonusLifeSteal,
  };
}
