
import { WeaponCore, WeaponElement, WeaponFunction, CharacterConfig, ItemType } from './types';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const BASE_PLAYER_STATS = {
  hp: 100,
  speed: 4.0,
  echoCooldown: 600,
  maxEchoes: 1,
  pickupRange: 80
};

export const COLORS = {
  background: '#050505',
  grid: '#1a1a1a',
  player: '#00ff9d',
  echo: 'rgba(0, 255, 157, 0.4)',
  enemy: {
    basic: '#ff3333',
    fast: '#ffaa00',
    tank: '#8c2c2c',
    ranged: '#aa00ff',
    exploder: '#ff4400',
    healer: '#00ff88',
    boss: '#ff0000',
  },
  bullets: {
    player: '#ccff00',
    enemy: '#ff00ff',
    swarm: '#00ffff',
    beam: '#ffffff',
  },
  items: {
    xp: '#00ffff',
    magnet: '#0000ff',
    bomb: '#ff0000',
    health: '#00ff00'
  },
  ui: {
    primary: '#00ff9d',
    secondary: '#00a8ff',
    danger: '#ff4d4d',
    gold: '#ffd700'
  }
};

export const INITIAL_WEAPON: any = {
  core: WeaponCore.STRAIGHT,
  element: WeaponElement.NONE,
  func: WeaponFunction.NONE,
  level: 1,
  cooldownMax: 25, 
  cooldownTimer: 0,
  damage: 15,
  color: '#ccff00'
};

export const CHARACTERS: CharacterConfig[] = [
  {
    id: 'drifter',
    name: '时空行者',
    description: '平衡型角色。擅长使用回响。',
    color: '#00ff9d',
    stats: { hp: 100, speed: 4.0, echoCooldown: 600, maxEchoes: 1, pickupRange: 80 },
    startingWeapon: { ...INITIAL_WEAPON, core: WeaponCore.STRAIGHT, damage: 15 }
  },
  {
    id: 'gunner',
    name: '重装炮手',
    description: '高生命，低机动。初始携带环形机炮。',
    color: '#ffaa00',
    stats: { hp: 150, speed: 3.0, echoCooldown: 720, maxEchoes: 1, pickupRange: 100 },
    startingWeapon: { ...INITIAL_WEAPON, core: WeaponCore.CIRCLE, cooldownMax: 40, damage: 12 }
  },
  {
    id: 'void',
    name: '虚空行者',
    description: '极速，脆弱。初始携带穿透射线。',
    color: '#aa00ff',
    stats: { hp: 70, speed: 5.5, echoCooldown: 500, maxEchoes: 2, pickupRange: 60 },
    startingWeapon: { ...INITIAL_WEAPON, core: WeaponCore.BEAM, cooldownMax: 50, damage: 30, func: WeaponFunction.PIERCE }
  }
];

export const WAVE_CONFIG = [
  { time: 0, maxEnemies: 15, spawnRate: 50, types: ['basic'] },
  { time: 45, maxEnemies: 25, spawnRate: 40, types: ['basic', 'fast'] },
  { time: 90, maxEnemies: 40, spawnRate: 35, types: ['basic', 'fast', 'ranged'] },
  { time: 120, maxEnemies: 50, spawnRate: 30, types: ['fast', 'exploder'] },
  { time: 180, maxEnemies: 60, spawnRate: 25, types: ['basic', 'tank', 'healer'] },
  { time: 240, maxEnemies: 80, spawnRate: 20, types: ['fast', 'tank', 'ranged', 'healer', 'exploder'] },
  { time: 300, maxEnemies: 1, spawnRate: 0, types: ['boss'] }, 
];