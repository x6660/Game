
import React, { useState, useRef, useEffect } from 'react';
import GameEngine from './components/GameEngine';
import { MainMenu, LevelUpScreen, GameOver, HUD, CharacterSelect } from './components/UI';
import { GameState, UpgradeOption, WeaponCore, WeaponElement, WeaponFunction, PlayerState, WeaponConfig, CharacterConfig } from './types';
import { INITIAL_WEAPON, BASE_PLAYER_STATS } from './constants';

// --- Upgrade Logic Helpers ---
const generateUpgrades = (currentLevel: number): UpgradeOption[] => {
    const options: UpgradeOption[] = [];
    
    const pool: UpgradeOption[] = [
        { id: 'hp', title: '纳米修复', description: '回复 50 HP 并增加 20% 最大生命值。', rarity: 'common', type: 'stat' },
        { id: 'speed', title: '伺服过载', description: '移动速度提升 15%。', rarity: 'common', type: 'stat' },
        { id: 'cd', title: '快速缓存', description: '回响冷却时间减少 1 秒。', rarity: 'common', type: 'stat' },
        { id: 'dmg_up', title: '电压激增', description: '所有武器伤害提升 20%。', rarity: 'common', type: 'weapon_upgrade', payload: { stat: 'damage' } },
        
        { id: 'fire_mod', title: '燃烧协议', description: '武器附加火焰伤害 (持续伤害)。', rarity: 'rare', type: 'weapon_upgrade', payload: { element: WeaponElement.FIRE, color: '#ff6600' } },
        { id: 'ice_mod', title: '液氮冷却', description: '武器附加冰冻效果 (减速敌人)。', rarity: 'rare', type: 'weapon_upgrade', payload: { element: WeaponElement.ICE, color: '#00ffff' } },
        
        { id: 'pierce_mod', title: '钨金弹头', description: '子弹穿透能力 +1。', rarity: 'rare', type: 'weapon_upgrade', payload: { func: WeaponFunction.PIERCE } },
        { id: 'split_mod', title: '多线程处理', description: '击中时分裂成两枚小子弹。', rarity: 'legendary', type: 'weapon_upgrade', payload: { func: WeaponFunction.SPLIT } },
        { id: 'bounce_mod', title: '橡胶算法', description: '子弹在敌人之间弹射。', rarity: 'legendary', type: 'weapon_upgrade', payload: { func: WeaponFunction.BOUNCE } },

        { id: 'core_circle', title: '环形缓冲区', description: '武器改为向四周发射弹幕。', rarity: 'rare', type: 'weapon_upgrade', payload: { core: WeaponCore.CIRCLE } },
        { id: 'core_tracking', title: '逻辑寻址', description: '武器改为发射追踪导弹。', rarity: 'rare', type: 'weapon_upgrade', payload: { core: WeaponCore.TRACKING } },
        { id: 'core_swarm', title: '蜂群协议', description: '召唤自动攻击敌人的微型无人机。', rarity: 'legendary', type: 'weapon_upgrade', payload: { core: WeaponCore.SWARM } },
        { id: 'core_beam', title: '射线投射', description: '发射超高速穿透射线。', rarity: 'legendary', type: 'weapon_upgrade', payload: { core: WeaponCore.BEAM } },
        
        { id: 'echo_count', title: '并行计算', description: '最大时间分身数量 +1。', rarity: 'legendary', type: 'echo' },
    ];

    while(options.length < 3) {
        const rnd = Math.floor(Math.random() * pool.length);
        const opt = pool[rnd];
        if (!options.find(o => o.id === opt.id)) {
            options.push(opt);
        }
    }
    return options;
};

function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [upgrades, setUpgrades] = useState<UpgradeOption[]>([]);
  const [selectedUpgrade, setSelectedUpgrade] = useState<UpgradeOption | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterConfig | null>(null);
  
  // UI State (Synced loosely with game engine)
  const [hudState, setHudState] = useState({
      level: 1,
      hp: BASE_PLAYER_STATS.hp,
      maxHp: BASE_PLAYER_STATS.hp,
      xp: 0,
      nextXp: 20,
      time: 0,
      weapon: { core: INITIAL_WEAPON.core, element: INITIAL_WEAPON.element, func: INITIAL_WEAPON.func },
      echoReady: false,
      echoCooldown: 0,
      maxEchoCooldown: BASE_PLAYER_STATS.echoCooldown
  });
  
  const [finalStats, setFinalStats] = useState({ score: 0, level: 1 });
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);

  useEffect(() => {
      if (gameState === GameState.PLAYING) {
          timerRef.current = setInterval(() => {
             setHudState(prev => {
                 const newCd = prev.echoCooldown > 0 ? prev.echoCooldown - 60 : 0;
                 return {
                     ...prev, 
                     time: prev.time + 1,
                     echoCooldown: newCd,
                     echoReady: newCd <= 0
                 };
             });
          }, 1000);
      } else {
          if (timerRef.current) clearInterval(timerRef.current);
      }
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState]);

  const goToCharSelect = () => {
      setGameState(GameState.CHARACTER_SELECT);
  };

  const startGame = (char: CharacterConfig) => {
      setSelectedCharacter(char);
      setGameState(GameState.PLAYING);
      setHudState({
        level: 1, hp: char.stats.hp, maxHp: char.stats.hp, xp: 0, nextXp: 20, time: 0,
        weapon: char.startingWeapon, echoReady: false,
        echoCooldown: char.stats.echoCooldown,
        maxEchoCooldown: char.stats.echoCooldown
      });
  };

  const handleLevelUp = (level: number) => {
      setGameState(GameState.LEVEL_UP);
      setUpgrades(generateUpgrades(level));
      setHudState(prev => ({ ...prev, level }));
  };

  const handleUpgradeSelect = (option: UpgradeOption) => {
      setSelectedUpgrade(option); 
      setGameState(GameState.PLAYING);
      setTimeout(() => setSelectedUpgrade(null), 100);
  };

  const handleGameOver = (stats: any) => {
      setFinalStats(stats);
      setGameState(GameState.GAME_OVER);
  };

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative font-sans select-none text-white touch-none">
      <GameEngine 
        globalState={gameState}
        onGameStateChange={setGameState}
        onLevelUp={handleLevelUp}
        onGameOver={handleGameOver}
        selectedUpgrade={selectedUpgrade}
        characterConfig={selectedCharacter}
      />

      {gameState === GameState.MENU && <MainMenu onStart={goToCharSelect} />}
      
      {gameState === GameState.CHARACTER_SELECT && (
          <CharacterSelect onSelect={startGame} onBack={() => setGameState(GameState.MENU)} />
      )}
      
      {gameState === GameState.PLAYING && (
          <HUD {...hudState} />
      )}

      {gameState === GameState.LEVEL_UP && (
          <LevelUpScreen options={upgrades} onSelect={handleUpgradeSelect} />
      )}

      {gameState === GameState.GAME_OVER && (
          <GameOver score={finalStats.score} level={finalStats.level} onRestart={() => setGameState(GameState.MENU)} />
      )}
    </div>
  );
}

export default App;
