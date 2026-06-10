export type PieceType = 'sword' | 'shield' | 'heart' | 'lightning' | 'eye' | 'wing' | 'blood';

export interface GamePiece {
  id: string;
  type: PieceType;
  rarity: 1 | 2 | 3; // 1 = Common, 2 = Rare, 3 = Epic
  coords: [number, number][]; // shape offsets: relative [rowOffset, colOffset] from pivot [0, 0]
  rotation: 0 | 90 | 180 | 270;
  isPlaced: boolean;
  gridRow: number | null; // top-left or pivot anchor on grid
  gridCol: number | null;
}

export interface HeroStats {
  maxHp: number;
  attack: number;
  defense: number;
  speed: number; // multiplier for attack timer
  recovery: number; // hp regen per tick
  critRate: number; // decimal (e.g. 0.15 = 15%)
  dodgeRate: number; // decimal
  lifeSteal: number; // decimal
}

export interface EnemyType {
  name: string;
  maxHp: number;
  hp: number;
  attack: number;
  speed: number;
  color: string;
  icon: string;
}

export interface ShopItem {
  id: string;
  piece: GamePiece;
  price: number;
  sold: boolean;
}
