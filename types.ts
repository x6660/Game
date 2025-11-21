
export enum GameState {
  MENU,
  CHARACTER_SELECT,
  PLAYING,
  PAUSED,
  LEVEL_UP,
  GAME_OVER,
  VICTORY
}

export enum EnemyType {
  BASIC = '数据工蚁',
  FAST = '迅捷Glitch',
  TANK = '防火墙巨盾',
  RANGED = '病毒炮塔',
  EXPLODER = '自爆蠕虫',
  HEALER = '修复单元',
  BOSS = '核心异常'
}

export enum WeaponCore {
  STRAIGHT = '线性驱动',
  CIRCLE = '环形缓冲区',
  TRACKING = '逻辑寻址',
  BEAM = '射线投射',
  SWARM = '蜂群协议'
}

export enum WeaponElement {
  NONE = '无属性',
  FIRE = '燃烧.exe',
  ICE = '冻结.dll',
  LIGHTNING = '过载.sh',
  POISON = '腐蚀.bat'
}

export enum WeaponFunction {
  NONE = '空',
  PIERCE = '穿透协议',
  SPLIT = '多线程分裂',
  BOUNCE = '递归弹射',
  LEECH = '垃圾回收'
}

export enum ItemType {
  XP = 'xp',
  MAGNET = 'magnet',
  BOMB = 'bomb',
  HEALTH = 'health'
}

export interface CharacterConfig {
  id: string;
  name: string;
  description: string;
  stats: {
    hp: number;
    speed: number;
    echoCooldown: number; // frames
    maxEchoes: number;
    pickupRange: number;
  };
  startingWeapon: WeaponConfig;
  color: string;
}

export interface WeaponConfig {
  core: WeaponCore;
  element: WeaponElement;
  func: WeaponFunction;
  level: number;
  cooldownMax: number;
  cooldownTimer: number;
  damage: number;
  color: string;
}

export interface Entity {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  hp: number;
  maxHp: number;
  markedForDeletion: boolean;
  angle?: number; // For rotation rendering
}

export interface Particle extends Entity {
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  alpha: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy: number;
}

export interface Item extends Entity {
  type: ItemType;
  value: number;
  bobOffset: number;
}

export interface PlayerState extends Entity {
  characterId: string;
  speed: number;
  history: { x: number; y: number; facing: number; shooting: boolean }[]; // Circular buffer or array
  echoCooldown: number;
  echoMaxCooldown: number;
  echoCount: number;
  maxEchoes: number;
  xp: number;
  level: number;
  nextLevelXp: number;
  gold: number;
  weapons: WeaponConfig[];
  invulnerable: number;
  facing: number;
  pickupRange: number;
}

export interface Enemy extends Entity {
  type: EnemyType;
  speed: number;
  damage: number;
  xpValue: number;
  effect: 'burning' | 'frozen' | 'shocked' | 'poisoned' | null;
  effectTimer: number;
  attackCooldown: number; // For ranged enemies
  targetId?: number; // For healers
}

export interface Bullet extends Entity {
  vx: number;
  vy: number;
  damage: number;
  owner: 'player' | 'enemy';
  core: WeaponCore;
  element: WeaponElement;
  func: WeaponFunction;
  pierceCount: number;
  bounces: number;
  duration: number;
  targetId?: number; // For Swarm/Tracking
}

export interface Echo extends Entity {
  path: { x: number; y: number; facing: number; shooting: boolean }[];
  pathIndex: number;
  weapon: WeaponConfig; // Echoes copy main weapon
  facing: number;
}

export interface UpgradeOption {
  id: string;
  title: string;
  description: string;
  rarity: 'common' | 'rare' | 'legendary';
  type: 'stat' | 'weapon_new' | 'weapon_upgrade' | 'echo' | 'heal';
  payload?: any;
}