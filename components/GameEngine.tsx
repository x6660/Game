
import React, { useEffect, useRef, useCallback, useState } from 'react';
import { GameState, PlayerState, Enemy, Bullet, Particle, Echo, EnemyType, WeaponCore, WeaponElement, WeaponFunction, WeaponConfig, UpgradeOption, Entity, FloatingText, CharacterConfig, Item, ItemType } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, COLORS, BASE_PLAYER_STATS, INITIAL_WEAPON, WAVE_CONFIG } from '../constants';

// --- Math & Helper Utils ---
const getDistance = (e1: { x: number; y: number }, e2: { x: number; y: number }) => Math.hypot(e1.x - e2.x, e1.y - e2.y);

interface GameEngineProps {
  onGameStateChange: (state: GameState) => void;
  onLevelUp: (currentLevel: number) => void;
  onGameOver: (stats: any) => void;
  globalState: GameState;
  selectedUpgrade: UpgradeOption | null;
  characterConfig: CharacterConfig | null;
}

const GameEngine: React.FC<GameEngineProps> = ({ onGameStateChange, onLevelUp, onGameOver, globalState, selectedUpgrade, characterConfig }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  
  // Input State
  const keys = useRef<{ [key: string]: boolean }>({});
  const mouse = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isMobile = useRef<boolean>(false);

  // Touch Controls State
  const joystick = useRef({ active: false, id: -1, startX: 0, startY: 0, currX: 0, currY: 0, vecX: 0, vecY: 0 });
  const echoBtn = useRef({ active: false, id: -1, x: 0, y: 0, radius: 50, pressed: false });

  // Game Entities
  const playerRef = useRef<PlayerState>({
    id: 0, x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, radius: 16, color: COLORS.player,
    hp: BASE_PLAYER_STATS.hp, maxHp: BASE_PLAYER_STATS.hp, markedForDeletion: false,
    speed: BASE_PLAYER_STATS.speed,
    history: [],
    echoCooldown: 0, echoMaxCooldown: BASE_PLAYER_STATS.echoCooldown, echoCount: 0, maxEchoes: 1,
    xp: 0, level: 1, nextLevelXp: 20, gold: 0,
    weapons: [{ ...INITIAL_WEAPON }],
    invulnerable: 0,
    facing: 0,
    characterId: 'drifter',
    pickupRange: BASE_PLAYER_STATS.pickupRange
  });
  
  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const echoesRef = useRef<Echo[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);

  // Camera Shake
  const shakeRef = useRef<number>(0);

  // --- Initialization ---
  const initGame = () => {
    if (!characterConfig) return;

    playerRef.current = {
      id: 0, x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2, radius: 16, color: characterConfig.color,
      hp: characterConfig.stats.hp, maxHp: characterConfig.stats.hp, markedForDeletion: false,
      speed: characterConfig.stats.speed,
      history: [],
      echoCooldown: 0, echoMaxCooldown: characterConfig.stats.echoCooldown, echoCount: 0, maxEchoes: characterConfig.stats.maxEchoes,
      xp: 0, level: 1, nextLevelXp: 20, gold: 0,
      weapons: [{ ...characterConfig.startingWeapon }],
      invulnerable: 0,
      facing: 0,
      characterId: characterConfig.id,
      pickupRange: characterConfig.stats.pickupRange
    };
    enemiesRef.current = [];
    bulletsRef.current = [];
    particlesRef.current = [];
    echoesRef.current = [];
    itemsRef.current = [];
    floatingTextsRef.current = [];
    frameCountRef.current = 0;
    scoreRef.current = 0;

    // Setup mobile controls positions
    echoBtn.current.x = CANVAS_WIDTH - 100;
    echoBtn.current.y = CANVAS_HEIGHT - 120;
  };

  // --- Apply Upgrade Hook ---
  useEffect(() => {
    if (selectedUpgrade && globalState === GameState.PLAYING) {
      applyUpgrade(selectedUpgrade);
    }
  }, [selectedUpgrade, globalState]);

  // Re-init when character changes or game starts
  useEffect(() => {
    if (globalState === GameState.PLAYING && frameCountRef.current === 0) {
        initGame();
    }
  }, [globalState, characterConfig]);

  const applyUpgrade = (upgrade: UpgradeOption) => {
     const p = playerRef.current;
     switch(upgrade.type) {
        case 'stat':
            if(upgrade.id === 'hp') { p.maxHp += 20; p.hp += 20; spawnText(p.x, p.y, "HP UP!", '#00ff00'); }
            if(upgrade.id === 'speed') { p.speed += 0.5; spawnText(p.x, p.y, "SPEED UP!", '#00ffff'); }
            if(upgrade.id === 'cd') { p.echoMaxCooldown = Math.max(300, p.echoMaxCooldown - 60); spawnText(p.x, p.y, "CD DOWN!", '#ffff00'); }
            break;
        case 'weapon_upgrade':
            const weapon = p.weapons[0];
            if (upgrade.payload.stat === 'damage') weapon.damage *= 1.2;
            if (upgrade.payload.stat === 'cooldown') weapon.cooldownMax *= 0.9;
            if (upgrade.payload.core) { weapon.core = upgrade.payload.core; weapon.damage *= 1.1; }
            if (upgrade.payload.element) { weapon.element = upgrade.payload.element; weapon.color = upgrade.payload.color || weapon.color; }
            if (upgrade.payload.func) weapon.func = upgrade.payload.func;
            spawnText(p.x, p.y, "WEAPON UPGRADED", '#ff00ff');
            break;
        case 'echo':
            if(upgrade.id === 'echo_count') { p.maxEchoes += 1; spawnText(p.x, p.y, "+1 ECHO SLOT", COLORS.ui.primary); }
            break;
        case 'heal':
            p.hp = Math.min(p.maxHp, p.hp + 50);
            spawnText(p.x, p.y, "REPAIRED", '#00ff00');
            break;
     }
  };

  // --- Game Loop ---
  const loop = useCallback(() => {
    if (globalState === GameState.PLAYING) {
        update();
        draw();
    } else if (globalState === GameState.GAME_OVER) {
        draw();
    }
    requestRef.current = requestAnimationFrame(loop);
  }, [globalState]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loop]);

  // --- Input Handling ---
  useEffect(() => {
    // Check for touch capability roughly
    isMobile.current = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    const handleKeyDown = (e: KeyboardEvent) => {
        keys.current[e.code] = true;
        if (e.code === 'KeyE') trySpawnEcho();
    };
    const handleKeyUp = (e: KeyboardEvent) => keys.current[e.code] = false;
    const handleMouseMove = (e: MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
            const scaleX = CANVAS_WIDTH / rect.width;
            const scaleY = CANVAS_HEIGHT / rect.height;
            mouse.current = { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
        }
    };

    // Touch Handlers
    const handleTouchStart = (e: TouchEvent) => {
        e.preventDefault();
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const scaleX = CANVAS_WIDTH / rect.width;
        const scaleY = CANVAS_HEIGHT / rect.height;

        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            const tx = (t.clientX - rect.left) * scaleX;
            const ty = (t.clientY - rect.top) * scaleY;

            // Check Echo Button
            if (isMobile.current && getDistance({x: tx, y: ty}, {x: echoBtn.current.x, y: echoBtn.current.y}) < echoBtn.current.radius * 1.5) {
                echoBtn.current.active = true;
                echoBtn.current.id = t.identifier;
                echoBtn.current.pressed = true;
                trySpawnEcho();
                continue;
            }

            // Joystick (Left half of screen)
            if (isMobile.current && tx < CANVAS_WIDTH / 2 && !joystick.current.active) {
                joystick.current.active = true;
                joystick.current.id = t.identifier;
                joystick.current.startX = tx;
                joystick.current.startY = ty;
                joystick.current.currX = tx;
                joystick.current.currY = ty;
                joystick.current.vecX = 0;
                joystick.current.vecY = 0;
            }
        }
    };

    const handleTouchMove = (e: TouchEvent) => {
        e.preventDefault();
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const scaleX = CANVAS_WIDTH / rect.width;
        const scaleY = CANVAS_HEIGHT / rect.height;

        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            
            if (joystick.current.active && t.identifier === joystick.current.id) {
                const tx = (t.clientX - rect.left) * scaleX;
                const ty = (t.clientY - rect.top) * scaleY;
                joystick.current.currX = tx;
                joystick.current.currY = ty;

                // Calculate vector
                const maxDist = 80; // Increased range for smoother control
                let dx = tx - joystick.current.startX;
                let dy = ty - joystick.current.startY;
                const dist = Math.hypot(dx, dy);
                
                if (dist > maxDist) {
                    dx = (dx / dist) * maxDist;
                    dy = (dy / dist) * maxDist;
                    joystick.current.currX = joystick.current.startX + dx;
                    joystick.current.currY = joystick.current.startY + dy;
                }
                
                joystick.current.vecX = dx / maxDist;
                joystick.current.vecY = dy / maxDist;
            }
        }
    };

    const handleTouchEnd = (e: TouchEvent) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (joystick.current.active && t.identifier === joystick.current.id) {
                joystick.current.active = false;
                joystick.current.vecX = 0;
                joystick.current.vecY = 0;
            }
            if (echoBtn.current.active && t.identifier === echoBtn.current.id) {
                echoBtn.current.active = false;
                echoBtn.current.pressed = false;
            }
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    
    // Add touch listeners to canvas strictly
    const cvs = canvasRef.current;
    if (cvs) {
        cvs.addEventListener('touchstart', handleTouchStart, { passive: false });
        cvs.addEventListener('touchmove', handleTouchMove, { passive: false });
        cvs.addEventListener('touchend', handleTouchEnd, { passive: false });
        cvs.addEventListener('touchcancel', handleTouchEnd, { passive: false });
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      if (cvs) {
          cvs.removeEventListener('touchstart', handleTouchStart);
          cvs.removeEventListener('touchmove', handleTouchMove);
          cvs.removeEventListener('touchend', handleTouchEnd);
          cvs.removeEventListener('touchcancel', handleTouchEnd);
      }
    };
  }, []);

  // --- Logic ---
  const spawnText = (x: number, y: number, text: string, color: string) => {
      floatingTextsRef.current.push({
          id: Math.random(), x, y, text, color, life: 60, vy: -1
      });
  };

  const trySpawnEcho = () => {
      const p = playerRef.current;
      if (p.echoCooldown <= 0 && echoesRef.current.length < p.maxEchoes) {
          if (p.history.length > 30) {
              echoesRef.current.push({
                  id: Math.random(),
                  x: p.history[0].x,
                  y: p.history[0].y,
                  radius: p.radius,
                  color: COLORS.echo,
                  hp: 999, maxHp: 999, markedForDeletion: false,
                  path: [...p.history],
                  pathIndex: 0,
                  weapon: { ...p.weapons[0], damage: p.weapons[0].damage * 0.6 },
                  facing: p.history[0].facing
              });
              p.echoCooldown = p.echoMaxCooldown;
              createExplosion(p.x, p.y, 60, COLORS.ui.secondary);
              spawnText(p.x, p.y - 20, "ECHO SPAWNED", COLORS.ui.secondary);
          }
      }
  };

  const update = () => {
    frameCountRef.current++;
    const p = playerRef.current;

    if (shakeRef.current > 0) shakeRef.current *= 0.9;

    // Movement (Keyboard + Joystick)
    let dx = 0;
    let dy = 0;
    if (keys.current['KeyW']) dy -= 1;
    if (keys.current['KeyS']) dy += 1;
    if (keys.current['KeyA']) dx -= 1;
    if (keys.current['KeyD']) dx += 1;

    // Combine with Joystick
    if (joystick.current.active) {
        dx += joystick.current.vecX;
        dy += joystick.current.vecY;
    }

    if (dx !== 0 || dy !== 0) {
        // Clamp vector length to 1
        const len = Math.hypot(dx, dy);
        if (len > 1) {
            dx /= len;
            dy /= len;
        }
    }
    p.x += dx * p.speed;
    p.y += dy * p.speed;
    p.x = Math.max(p.radius, Math.min(CANVAS_WIDTH - p.radius, p.x));
    p.y = Math.max(p.radius, Math.min(CANVAS_HEIGHT - p.radius, p.y));

    // Calculate Facing
    const target = findNearestEnemy(p.x, p.y);
    if (target) {
        p.facing = Math.atan2(target.y - p.y, target.x - p.x);
    } else if (dx !== 0 || dy !== 0) {
        p.facing = Math.atan2(dy, dx);
    }

    // History Recording
    p.history.push({ x: p.x, y: p.y, facing: p.facing, shooting: true });
    if (p.history.length > 300) p.history.shift();

    if (p.echoCooldown > 0) p.echoCooldown--;
    if (p.invulnerable > 0) p.invulnerable--;

    // Weapons
    updateWeapons(p, p.x, p.y, true, p.facing);

    // Echoes
    echoesRef.current.forEach(echo => {
        if (echo.pathIndex < echo.path.length) {
            const frame = echo.path[echo.pathIndex];
            echo.x = frame.x;
            echo.y = frame.y;
            echo.facing = frame.facing;
            echo.pathIndex++;
            updateWeapons({ ...p, weapons: [echo.weapon] } as any, echo.x, echo.y, false, echo.facing);
        } else {
            echo.markedForDeletion = true;
            createExplosion(echo.x, echo.y, 80, COLORS.ui.secondary);
        }
    });
    echoesRef.current = echoesRef.current.filter(e => !e.markedForDeletion);

    // Spawning
    const currentSeconds = frameCountRef.current / 60;
    const wave = WAVE_CONFIG.find(w => currentSeconds >= w.time && (WAVE_CONFIG[WAVE_CONFIG.indexOf(w)+1]?.time > currentSeconds || !WAVE_CONFIG[WAVE_CONFIG.indexOf(w)+1]));
    
    if (wave && enemiesRef.current.length < wave.maxEnemies) {
        if (Math.random() < (wave.spawnRate / 3600)) spawnEnemy(wave.types);
    }

    // Enemies
    enemiesRef.current.forEach(enemy => {
        let speed = enemy.speed;
        if (enemy.effect === 'frozen') speed *= 0.5;

        if (enemy.type === EnemyType.HEALER) {
            // Healer Logic: Find injured enemy and move to it
            if (!enemy.targetId || frameCountRef.current % 60 === 0) {
                const injured = enemiesRef.current.find(e => e.id !== enemy.id && e.hp < e.maxHp);
                enemy.targetId = injured ? injured.id : undefined;
            }
            
            if (enemy.targetId) {
                const targetEnemy = enemiesRef.current.find(e => e.id === enemy.targetId);
                if (targetEnemy && targetEnemy.hp > 0) {
                    const dist = getDistance(enemy, targetEnemy);
                    if (dist > 50) {
                         const angle = Math.atan2(targetEnemy.y - enemy.y, targetEnemy.x - enemy.x);
                         enemy.x += Math.cos(angle) * speed;
                         enemy.y += Math.sin(angle) * speed;
                    } else {
                        // Heal
                        if (frameCountRef.current % 30 === 0) {
                            targetEnemy.hp = Math.min(targetEnemy.maxHp, targetEnemy.hp + 20);
                            spawnText(targetEnemy.x, targetEnemy.y, "+20", '#00ff00');
                            createParticle(targetEnemy.x, targetEnemy.y, '#00ff00', 3);
                        }
                    }
                } else {
                    enemy.targetId = undefined; // Target dead or full
                }
            } else {
                // Run away from player if no target
                const angle = Math.atan2(enemy.y - p.y, enemy.x - p.x); // Opposite direction
                enemy.x += Math.cos(angle) * speed;
                enemy.y += Math.sin(angle) * speed;
            }

        } else if (enemy.type === EnemyType.RANGED) {
            const dist = getDistance(enemy, p);
            if (dist > 300) {
                const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
                enemy.x += Math.cos(angle) * speed;
                enemy.y += Math.sin(angle) * speed;
            } else if (dist < 150) {
                 const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
                 enemy.x -= Math.cos(angle) * speed;
                 enemy.y -= Math.sin(angle) * speed;
            }
            
            enemy.attackCooldown--;
            if (enemy.attackCooldown <= 0) {
                 const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
                 spawnBullet(enemy.x, enemy.y, angle, { ...INITIAL_WEAPON, damage: 10, func: WeaponFunction.NONE, element: WeaponElement.NONE }, false);
                 enemy.attackCooldown = 120;
            }
        } else if (enemy.type === EnemyType.EXPLODER) {
             // Rushes player recklessly
             const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
             // Zigzag motion
             const wobble = Math.sin(frameCountRef.current * 0.2) * 1.5;
             enemy.x += Math.cos(angle + wobble) * speed;
             enemy.y += Math.sin(angle + wobble) * speed;
        } else {
             // Basic follow
             const angle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
             enemy.x += Math.cos(angle) * speed;
             enemy.y += Math.sin(angle) * speed;
        }

        // Collision with Player
        if (p.invulnerable <= 0 && getDistance(p, enemy) < p.radius + enemy.radius) {
            if (enemy.type === EnemyType.EXPLODER) {
                // Exploder deals massive damage and dies
                takePlayerDamage(30);
                enemy.hp = 0; // Will trigger death logic below
            } else {
                takePlayerDamage(10);
            }
        }

        if (enemy.effectTimer > 0) enemy.effectTimer--;
        else enemy.effect = null;

        if (enemy.effect === 'burning' && frameCountRef.current % 30 === 0) {
            enemy.hp -= 5;
            spawnText(enemy.x, enemy.y - 10, "5", '#ff8800');
            createParticle(enemy.x, enemy.y, 'orange', 2);
        }
    });

    // Bullets
    bulletsRef.current.forEach(b => {
        // Swarm Logic
        if (b.color === COLORS.bullets.swarm && b.targetId) {
            const target = enemiesRef.current.find(e => e.id === b.targetId);
            if (target) {
                const angle = Math.atan2(target.y - b.y, target.x - b.x);
                // Smooth turn
                b.vx = b.vx * 0.9 + Math.cos(angle) * 1.5;
                b.vy = b.vy * 0.9 + Math.sin(angle) * 1.5;
            }
        }

        b.x += b.vx;
        b.y += b.vy;
        b.duration--;
        if (b.duration <= 0 || b.x < -100 || b.x > CANVAS_WIDTH + 100 || b.y < -100 || b.y > CANVAS_HEIGHT + 100) {
            b.markedForDeletion = true;
        }

        if (b.owner === 'player') {
            enemiesRef.current.forEach(e => {
                if (!b.markedForDeletion && getDistance(b, e) < e.radius + b.radius + 5) {
                     hitEnemy(e, b);
                }
            });
        } else {
            if (!b.markedForDeletion && getDistance(b, p) < p.radius + 5 && p.invulnerable <= 0) {
                takePlayerDamage(b.damage);
                b.markedForDeletion = true;
            }
        }
    });
    bulletsRef.current = bulletsRef.current.filter(b => !b.markedForDeletion);

    // Enemy Death
    enemiesRef.current.forEach(e => {
        if (e.hp <= 0) {
            e.markedForDeletion = true;
            shakeRef.current = 5;
            
            // Exploder Mechanic: Damage nearby enemies
            if (e.type === EnemyType.EXPLODER) {
                createExplosion(e.x, e.y, 100, '#ff4400');
                enemiesRef.current.forEach(other => {
                    if (other !== e && getDistance(e, other) < 100) {
                        other.hp -= 50; // Chain reaction
                        spawnText(other.x, other.y, "BLAST", '#ff4400');
                    }
                });
            } else {
                createExplosion(e.x, e.y, e.radius * 3, e.color);
            }

            // Loot Drop
            const rand = Math.random();
            if (rand < 0.01) { // 1% chance for Magnet
                 itemsRef.current.push({ id: Math.random(), x: e.x, y: e.y, radius: 8, color: COLORS.items.magnet, type: ItemType.MAGNET, value: 0, hp: 1, maxHp: 1, markedForDeletion: false, bobOffset: Math.random() * Math.PI });
            } else if (rand < 0.015) { // 0.5% chance for Bomb
                 itemsRef.current.push({ id: Math.random(), x: e.x, y: e.y, radius: 8, color: COLORS.items.bomb, type: ItemType.BOMB, value: 0, hp: 1, maxHp: 1, markedForDeletion: false, bobOffset: Math.random() * Math.PI });
            } else if (rand < 0.05) { // 3.5% chance for Health
                 itemsRef.current.push({ id: Math.random(), x: e.x, y: e.y, radius: 6, color: COLORS.items.health, type: ItemType.HEALTH, value: 20, hp: 1, maxHp: 1, markedForDeletion: false, bobOffset: Math.random() * Math.PI });
            } else {
                 // Standard XP
                 itemsRef.current.push({
                    id: Math.random(), x: e.x, y: e.y, radius: 4, color: COLORS.items.xp,
                    type: ItemType.XP, value: e.xpValue, hp: 1, maxHp: 1, markedForDeletion: false, bobOffset: Math.random() * Math.PI
                 });
            }

            if(e.type !== EnemyType.EXPLODER) {
                spawnText(e.x, e.y, `+${e.xpValue}`, '#ffff00');
            }
            scoreRef.current += e.xpValue;
        }
    });
    enemiesRef.current = enemiesRef.current.filter(e => !e.markedForDeletion);

    // Item Pickup
    itemsRef.current.forEach(item => {
        // Bob animation
        item.bobOffset += 0.1;
        
        const d = getDistance(p, item);
        if (d < p.pickupRange) {
            item.x += (p.x - item.x) * 0.15;
            item.y += (p.y - item.y) * 0.15;
            if (d < p.radius) {
                item.markedForDeletion = true;
                
                if (item.type === ItemType.XP) {
                    p.xp += item.value;
                    if (p.xp >= p.nextLevelXp) {
                        p.level++;
                        p.xp = 0;
                        p.nextLevelXp = Math.floor(p.nextLevelXp * 1.4);
                        onLevelUp(p.level);
                    }
                } else if (item.type === ItemType.MAGNET) {
                    spawnText(p.x, p.y - 30, "MAGNET!", COLORS.items.magnet);
                    // Pull all items
                    p.pickupRange = 2000; 
                    setTimeout(() => { if(playerRef.current) playerRef.current.pickupRange = characterConfig?.stats.pickupRange || 80; }, 2000);
                } else if (item.type === ItemType.BOMB) {
                     spawnText(p.x, p.y - 30, "NUKE!", COLORS.items.bomb);
                     createExplosion(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 1000, 'white');
                     enemiesRef.current.forEach(e => e.hp = 0); // Kill all
                } else if (item.type === ItemType.HEALTH) {
                     p.hp = Math.min(p.maxHp, p.hp + item.value);
                     spawnText(p.x, p.y - 30, "HEAL", COLORS.items.health);
                }
            }
        }
    });
    itemsRef.current = itemsRef.current.filter(i => !i.markedForDeletion);

    // Particles
    particlesRef.current.forEach(pt => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life--;
        pt.alpha = pt.life / pt.maxLife;
    });
    particlesRef.current = particlesRef.current.filter(pt => pt.life > 0);

    // Text
    floatingTextsRef.current.forEach(t => {
        t.y += t.vy;
        t.life--;
    });
    floatingTextsRef.current = floatingTextsRef.current.filter(t => t.life > 0);
  };

  const takePlayerDamage = (amount: number) => {
      const p = playerRef.current;
      p.hp -= amount;
      p.invulnerable = 30;
      shakeRef.current = 10;
      createExplosion(p.x, p.y, 40, '#ff0000');
      spawnText(p.x, p.y - 30, `-${amount}`, '#ff0000');
      if (p.hp <= 0) {
          onGameOver({ score: scoreRef.current, level: p.level });
      }
  };

  const hitEnemy = (e: Enemy, b: Bullet) => {
      e.hp -= b.damage;
      createParticle(b.x, b.y, b.element === WeaponElement.FIRE ? 'orange' : b.color, 3);
      spawnText(e.x, e.y - 15, Math.floor(b.damage).toString(), '#ffffff');

      // Status
      if (b.element === WeaponElement.FIRE) { e.effect = 'burning'; e.effectTimer = 120; }
      if (b.element === WeaponElement.ICE) { e.effect = 'frozen'; e.effectTimer = 90; }

      // Mechanics
      if (b.func === WeaponFunction.SPLIT && b.pierceCount === 0) {
          spawnBullet(b.x, b.y, Math.random() * 6, { ...INITIAL_WEAPON, damage: b.damage * 0.5, func: WeaponFunction.NONE, color: b.color } as any, true);
          spawnBullet(b.x, b.y, Math.random() * 6, { ...INITIAL_WEAPON, damage: b.damage * 0.5, func: WeaponFunction.NONE, color: b.color } as any, true);
      }

      if (b.func === WeaponFunction.BOUNCE && b.bounces > 0) {
          const nextTarget = findNearestEnemy(b.x, b.y, [e]); 
          if (nextTarget) {
              const angle = Math.atan2(nextTarget.y - b.y, nextTarget.x - b.x);
              b.vx = Math.cos(angle) * 8;
              b.vy = Math.sin(angle) * 8;
              b.bounces--;
              return; 
          }
      }

      if (b.pierceCount > 0) {
          b.pierceCount--;
      } else {
          b.markedForDeletion = true;
      }
  };

  const findNearestEnemy = (x: number, y: number, exclude: Enemy[] = []): Enemy | null => {
      let nearest: Enemy | null = null;
      let minDist = Infinity;
      enemiesRef.current.forEach(e => {
          if (exclude.includes(e)) return;
          const d = Math.hypot(e.x - x, e.y - y);
          if (d < minDist) {
              minDist = d;
              nearest = e;
          }
      });
      return nearest;
  };

  const updateWeapons = (entity: PlayerState, x: number, y: number, isPlayer: boolean, facingAngle: number) => {
      entity.weapons.forEach(w => {
          if (w.cooldownTimer > 0) {
              w.cooldownTimer--;
          } else {
              fireWeapon(w, x, y, isPlayer, facingAngle);
              w.cooldownTimer = w.cooldownMax;
          }
      });
  };

  const fireWeapon = (w: WeaponConfig, x: number, y: number, isPlayer: boolean, facingAngle: number) => {
      if (w.core === WeaponCore.CIRCLE) {
           for(let i=0; i<12; i++) spawnBullet(x, y, (Math.PI * 2 / 12) * i, w, isPlayer);
           return;
      }
      
      if (w.core === WeaponCore.SWARM) {
          for (let i = 0; i < 3; i++) {
              const target = findNearestEnemy(x, y);
              const angle = Math.random() * Math.PI * 2;
              spawnBullet(x, y, angle, { ...w, color: COLORS.bullets.swarm }, isPlayer, target?.id);
          }
          return;
      }

      if (w.core === WeaponCore.BEAM) {
           // Instant line damage in facing direction (visualized as fast bullet for now)
           // A "Beam" in this engine is a super-fast, high-pierce bullet with a trail
           spawnBullet(x, y, facingAngle, { ...w, color: COLORS.bullets.beam }, isPlayer);
           return;
      }
      
      let angle = facingAngle;
      if (w.core === WeaponCore.TRACKING && isPlayer) {
          const t = findNearestEnemy(x, y);
          if (t) angle = Math.atan2(t.y - y, t.x - x);
      }

      spawnBullet(x, y, angle, w, isPlayer);
      
      // Multishot logic for high level standard weapons
      if (w.level > 3 && w.core === WeaponCore.STRAIGHT) {
          spawnBullet(x, y, angle + 0.15, w, isPlayer);
          spawnBullet(x, y, angle - 0.15, w, isPlayer);
      }
  };

  const spawnBullet = (x: number, y: number, angle: number, w: WeaponConfig, isPlayer: boolean, targetId?: number) => {
      const speed = w.core === WeaponCore.SWARM ? 6 : w.core === WeaponCore.BEAM ? 25 : 10;
      bulletsRef.current.push({
          id: Math.random(),
          x, y, radius: w.core === WeaponCore.SWARM ? 3 : w.core === WeaponCore.BEAM ? 20 : 4, // Large hitbox for beam
          color: w.color || (isPlayer ? COLORS.bullets.player : COLORS.bullets.enemy),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          damage: w.damage,
          owner: isPlayer ? 'player' : 'enemy',
          core: w.core,
          element: w.element,
          func: w.func,
          pierceCount: w.core === WeaponCore.BEAM ? 99 : (w.func === WeaponFunction.PIERCE ? 3 : 0),
          bounces: w.func === WeaponFunction.BOUNCE ? 2 : 0,
          hp: 1, maxHp: 1, markedForDeletion: false,
          duration: w.core === WeaponCore.SWARM ? 180 : w.core === WeaponCore.BEAM ? 10 : 90,
          targetId
      });
  };

  const spawnEnemy = (allowedTypes: string[]) => {
      const typeStr = allowedTypes[Math.floor(Math.random() * allowedTypes.length)];
      let type = EnemyType.BASIC;
      let radius = 14;
      let hp = 30;
      let speed = 2;
      let color = COLORS.enemy.basic;
      let xpValue = 10;
      let attackCooldown = 0;

      if (typeStr === 'fast') { type = EnemyType.FAST; speed = 4.5; hp = 15; color = COLORS.enemy.fast; xpValue = 15; }
      if (typeStr === 'tank') { type = EnemyType.TANK; speed = 1.2; hp = 120; radius = 24; color = COLORS.enemy.tank; xpValue = 40; }
      if (typeStr === 'ranged') { type = EnemyType.RANGED; speed = 2.5; hp = 40; color = COLORS.enemy.ranged; xpValue = 25; attackCooldown = 60; }
      if (typeStr === 'exploder') { type = EnemyType.EXPLODER; speed = 3.5; hp = 20; radius = 16; color = COLORS.enemy.exploder; xpValue = 20; }
      if (typeStr === 'healer') { type = EnemyType.HEALER; speed = 3.0; hp = 50; radius = 16; color = COLORS.enemy.healer; xpValue = 50; }
      if (typeStr === 'boss') { type = EnemyType.BOSS; speed = 1.5; hp = 5000; radius = 50; color = COLORS.enemy.boss; xpValue = 5000; }

      const edge = Math.floor(Math.random() * 4);
      let x = 0, y = 0;
      if (edge === 0) { x = Math.random() * CANVAS_WIDTH; y = -40; }
      else if (edge === 1) { x = CANVAS_WIDTH + 40; y = Math.random() * CANVAS_HEIGHT; }
      else if (edge === 2) { x = Math.random() * CANVAS_WIDTH; y = CANVAS_HEIGHT + 40; }
      else { x = -40; y = Math.random() * CANVAS_HEIGHT; }

      enemiesRef.current.push({
          id: Math.random(), x, y, radius, color,
          hp, maxHp: hp, markedForDeletion: false,
          type, speed, damage: 10, xpValue,
          effect: null, effectTimer: 0,
          attackCooldown,
          angle: 0
      });
  };

  const createParticle = (x: number, y: number, color: string, count: number = 1) => {
      for(let i=0; i<count; i++) {
        particlesRef.current.push({
            id: Math.random(), x, y, radius: Math.random() * 3 + 1, color,
            vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5,
            life: 20 + Math.random() * 20, maxLife: 40, alpha: 1, hp: 0, maxHp: 0, markedForDeletion: false
        });
      }
  };

  const createExplosion = (x: number, y: number, size: number, color: string) => {
      createParticle(x, y, color, 10);
  };

  // --- Drawing Helpers ---
  const drawGrid = (ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number, time: number) => {
      const gridSize = 60;
      const scrollX = offsetX % gridSize;
      const scrollY = offsetY % gridSize;
      
      const minutes = Math.floor(time / 3600); 
      let r = 20, g = 30, b = 40;
      let lineWidth = 1;

      if (minutes === 0) { r = 0; g = 40 + Math.sin(time * 0.01) * 20; b = 0; }
      else if (minutes === 1) { r = 40 + Math.sin(time * 0.01) * 20; g = 0; b = 0; lineWidth = 2; }
      else if (minutes >= 2) { r = 30; g = 0; b = 40 + Math.sin(time * 0.01) * 30; lineWidth = 1; }
      
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
      ctx.lineWidth = lineWidth;

      for (let x = -gridSize; x < CANVAS_WIDTH + gridSize; x += gridSize) {
          ctx.beginPath(); ctx.moveTo(x - scrollX, 0); ctx.lineTo(x - scrollX, CANVAS_HEIGHT); ctx.stroke();
      }
      for (let y = -gridSize; y < CANVAS_HEIGHT + gridSize; y += gridSize) {
          ctx.beginPath(); ctx.moveTo(0, y - scrollY); ctx.lineTo(CANVAS_WIDTH, y - scrollY); ctx.stroke();
      }
      
      // Floor patterns
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.05)`;
      for (let x = 0; x < CANVAS_WIDTH; x += 300) {
          for(let y = 0; y < CANVAS_HEIGHT; y += 300) {
               if ((Math.floor((x + offsetX)/300) + Math.floor((y + offsetY)/300)) % 2 === 0) {
                   ctx.fillRect(x - (offsetX % 300), y - (offsetY % 300), 150, 150);
               }
          }
      }
  };

  const drawPlayer = (ctx: CanvasRenderingContext2D, p: PlayerState, isEcho: boolean) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.facing);
      
      ctx.fillStyle = isEcho ? COLORS.echo : p.color;
      ctx.shadowBlur = isEcho ? 5 : 15;
      ctx.shadowColor = isEcho ? COLORS.echo : p.color;

      if (p.characterId === 'gunner') {
          // Tanky block shape
          ctx.fillRect(-12, -12, 24, 24);
          ctx.strokeRect(-8, -8, 16, 16);
      } else if (p.characterId === 'void') {
          // Sleek triangle
          ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, 8); ctx.lineTo(-8, -8); ctx.fill();
      } else {
          // Default Drone
          ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, 12); ctx.lineTo(-4, 0); ctx.lineTo(-8, -12); ctx.fill();
      }

      if (!isEcho) {
          // Rotating ring
          const t = frameCountRef.current * 0.1;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 20 + Math.sin(t) * 2, t, t + Math.PI * 1.5);
          ctx.stroke();
      }

      ctx.restore();

      if (p.invulnerable > 0) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${Math.random()})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI*2); ctx.stroke();
      }
  };

  const drawEnemy = (ctx: CanvasRenderingContext2D, e: Enemy) => {
      ctx.save();
      ctx.translate(e.x, e.y);
      const wobble = Math.sin(frameCountRef.current * 0.2) * 2;
      
      ctx.shadowBlur = 10; ctx.shadowColor = e.color; ctx.fillStyle = e.color;

      switch (e.type) {
          case EnemyType.BASIC:
             ctx.rotate(Math.atan2(playerRef.current.y - e.y, playerRef.current.x - e.x));
             ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-10, 10 + wobble); ctx.lineTo(-10, -10 - wobble); ctx.fill();
             break;
          case EnemyType.HEALER:
             ctx.fillStyle = COLORS.enemy.healer;
             // Cross shape
             ctx.fillRect(-e.radius/2, -e.radius, e.radius, e.radius*2);
             ctx.fillRect(-e.radius, -e.radius/2, e.radius*2, e.radius);
             break;
          case EnemyType.TANK:
             ctx.rotate(frameCountRef.current * 0.02);
             ctx.fillRect(-e.radius, -e.radius, e.radius*2, e.radius*2);
             break;
          case EnemyType.EXPLODER:
             const pulse = 1 + Math.sin(frameCountRef.current * 0.5) * 0.2;
             ctx.scale(pulse, pulse);
             ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI*2); ctx.fill();
             break;
          default:
             ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI*2); ctx.fill();
      }

      if (e.effect === 'frozen') {
          ctx.fillStyle = 'rgba(0, 255, 255, 0.5)';
          ctx.beginPath(); ctx.arc(0, 0, e.radius + 2, 0, Math.PI*2); ctx.fill();
      }
      ctx.restore();

      if (e.hp < e.maxHp) {
          ctx.fillStyle = 'red'; ctx.fillRect(e.x - 15, e.y - e.radius - 10, 30, 4);
          ctx.fillStyle = '#00ff00'; ctx.fillRect(e.x - 15, e.y - e.radius - 10, 30 * (e.hp / e.maxHp), 4);
      }
  };

  // --- Render ---
  const draw = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const shakeX = (Math.random() - 0.5) * shakeRef.current;
    const shakeY = (Math.random() - 0.5) * shakeRef.current;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(-20, -20, CANVAS_WIDTH + 40, CANVAS_HEIGHT + 40); 
    
    drawGrid(ctx, playerRef.current.x * 0.5, playerRef.current.y * 0.5, frameCountRef.current);

    itemsRef.current.forEach(g => {
        ctx.shadowBlur = 10; ctx.shadowColor = g.color; ctx.fillStyle = g.color;
        const yOffset = Math.sin(g.bobOffset) * 3;
        if (g.type === ItemType.XP) {
            ctx.beginPath(); ctx.arc(g.x, g.y + yOffset, 4, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.beginPath(); ctx.rect(g.x - 6, g.y - 6 + yOffset, 12, 12); ctx.fill();
            ctx.fillStyle = 'white'; ctx.font = '10px Arial'; ctx.textAlign='center'; 
            ctx.fillText(g.type === ItemType.MAGNET ? 'M' : g.type === ItemType.BOMB ? 'B' : '+', g.x, g.y + yOffset + 4);
        }
        ctx.shadowBlur = 0;
    });

    echoesRef.current.forEach(e => drawPlayer(ctx, e as any, true));
    if (playerRef.current.hp > 0) drawPlayer(ctx, playerRef.current, false);

    enemiesRef.current.forEach(e => drawEnemy(ctx, e));

    bulletsRef.current.forEach(b => {
        ctx.shadowBlur = 5; ctx.shadowColor = b.color; ctx.fillStyle = b.color;
        ctx.beginPath();
        
        if (b.core === WeaponCore.BEAM) {
             // Beam visualization: Stretch based on velocity
             ctx.shadowBlur = 15;
             ctx.moveTo(b.x - b.vx * 2, b.y - b.vy * 2);
             ctx.lineTo(b.x + b.vx, b.y + b.vy);
             ctx.lineWidth = 4;
             ctx.strokeStyle = b.color;
             ctx.stroke();
        } else if (b.duration > 100 && b.targetId) { 
            // Swarm
            ctx.moveTo(b.x + Math.cos(Math.atan2(b.vy, b.vx)) * 6, b.y + Math.sin(Math.atan2(b.vy, b.vx)) * 6);
            ctx.arc(b.x, b.y, 2, 0, Math.PI*2);
            ctx.fill();
        } else {
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.shadowBlur = 0;
    });

    particlesRef.current.forEach(pt => {
        ctx.fillStyle = pt.color; ctx.globalAlpha = pt.alpha;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1;
    });

    ctx.font = "bold 12px Courier New"; ctx.textAlign = "center";
    floatingTextsRef.current.forEach(t => {
        ctx.fillStyle = t.color; ctx.globalAlpha = t.life / 30; ctx.fillText(t.text, t.x, t.y); ctx.globalAlpha = 1;
    });

    // --- Mobile Controls Overlay ---
    if (isMobile.current) {
        ctx.restore(); 

        if (joystick.current.active) {
            ctx.beginPath();
            ctx.arc(joystick.current.startX, joystick.current.startY, 60, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(joystick.current.currX, joystick.current.currY, 30, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0, 255, 157, 0.5)';
            ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(echoBtn.current.x, echoBtn.current.y, echoBtn.current.radius, 0, Math.PI * 2);
        ctx.fillStyle = echoBtn.current.pressed ? 'rgba(0, 168, 255, 0.8)' : 'rgba(0, 168, 255, 0.3)';
        ctx.strokeStyle = 'rgba(0, 168, 255, 1)';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = 'white'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ECHO', echoBtn.current.x, echoBtn.current.y);
        
        return; 
    }

    ctx.restore();
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-neutral-900 overflow-hidden touch-none">
        <canvas 
            ref={canvasRef} 
            width={CANVAS_WIDTH} 
            height={CANVAS_HEIGHT}
            className="border border-gray-800 shadow-2xl bg-black touch-none select-none"
            style={{ width: '100%', height: '100%', objectFit: 'contain', maxHeight: '100vh' }}
        />
    </div>
  );
};

export default GameEngine;