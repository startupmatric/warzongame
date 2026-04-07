// ============================================
// WARZONE: Core Game Engine
// Handles physics, AI, combat, and state
// ============================================

import type {
  GameState,
  Player,
  Enemy,
  Bullet,
  Particle,
  Zone,
  Obstacle,
  Pickup,
  Position,
  AIDifficulty,
  PerformanceMetrics,
  EnemyState,
} from './game-types'

// ============================================
// CONSTANTS
// ============================================
const TILE = 40
const MAP_W = 80 * TILE // 3200
const MAP_H = 50 * TILE // 2000
const PLAYER_SPEED = 3.5
const BULLET_SPEED = 10
const ENEMY_BULLET_SPEED = 6
const PLAYER_SHOT_COOLDOWN = 8
const PICKUP_RADIUS = 20

// ============================================
// MAP GENERATION
// ============================================
function createObstacles(zone: { x: number; y: number; w: number; h: number }, count: number, type: 'wall' | 'cover' | 'platform'): Obstacle[] {
  const obstacles: Obstacle[] = []
  for (let i = 0; i < count; i++) {
    const w = 30 + Math.random() * 60
    const h = 30 + Math.random() * 60
    obstacles.push({
      pos: {
        x: zone.x + 60 + Math.random() * (zone.w - 120 - w),
        y: zone.y + 60 + Math.random() * (zone.h - 120 - h),
      },
      width: w,
      height: h,
      type,
    })
  }
  return obstacles
}

function createEnemy(x: number, y: number, difficulty: AIDifficulty): Enemy {
  return {
    pos: { x, y },
    health: 30 + difficulty.level * 0.5,
    maxHealth: 30 + difficulty.level * 0.5,
    speed: 1.2 + difficulty.enemySpeed * 0.02,
    angle: Math.random() * Math.PI * 2,
    state: 'patrol',
    stateTimer: 0,
    shotCooldown: 0,
    alertLevel: 0,
    patrolTarget: null,
    utilityScores: {},
    lastAction: 'patrol',
  }
}

function createPickups(zone: { x: number; y: number; w: number; h: number }, count: number): Pickup[] {
  const pickups: Pickup[] = []
  for (let i = 0; i < count; i++) {
    pickups.push({
      pos: {
        x: zone.x + 50 + Math.random() * (zone.w - 100),
        y: zone.y + 50 + Math.random() * (zone.h - 100),
      },
      type: Math.random() > 0.5 ? 'health' : 'ammo',
      amount: Math.random() > 0.5 ? 25 : 15,
      collected: false,
    })
  }
  return pickups
}

export function createInitialState(): GameState {
  const difficulty: AIDifficulty = {
    level: 30,
    enemyAccuracy: 0.3,
    enemySpeed: 1,
    enemyAggression: 0.4,
    puzzleComplexity: 1,
    reactionTime: 60,
  }

  const zones: Zone[] = [
    {
      id: 'tutorial',
      label: 'ZONE 1 - ENTRY',
      bounds: { x: 0, y: 0, w: MAP_W / 2, h: MAP_H / 2 },
      color: '#22c55e',
      enemies: [createEnemy(400, 300, { ...difficulty, level: 10 })],
      obstacles: createObstacles({ x: 0, y: 0, w: MAP_W / 2, h: MAP_H / 2 }, 6, 'wall'),
      pickups: createPickups({ x: 0, y: 0, w: MAP_W / 2, h: MAP_H / 2 }, 3),
      cleared: false,
      puzzleRequired: false,
    },
    {
      id: 'puzzle',
      label: 'ZONE 2 - PUZZLE CHAMBER',
      bounds: { x: MAP_W / 2, y: 0, w: MAP_W / 2, h: MAP_H / 2 },
      color: '#eab308',
      enemies: [],
      obstacles: createObstacles({ x: MAP_W / 2, y: 0, w: MAP_W / 2, h: MAP_H / 2 }, 3, 'wall'),
      pickups: createPickups({ x: MAP_W / 2, y: 0, w: MAP_W / 2, h: MAP_H / 2 }, 2),
      cleared: false,
      puzzleRequired: true,
    },
    {
      id: 'combat',
      label: 'ZONE 3 - COMBAT ARENA',
      bounds: { x: 0, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 },
      color: '#ef4444',
      enemies: [
        createEnemy(300, MAP_H / 2 + 200, difficulty),
        createEnemy(600, MAP_H / 2 + 400, difficulty),
        createEnemy(900, MAP_H / 2 + 300, difficulty),
      ],
      obstacles: [
        ...createObstacles({ x: 0, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 }, 10, 'cover'),
        ...createObstacles({ x: 0, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 }, 4, 'platform'),
      ],
      pickups: createPickups({ x: 0, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 }, 5),
      cleared: false,
      puzzleRequired: false,
    },
    {
      id: 'final',
      label: 'ZONE 4 - FINAL STAGE',
      bounds: { x: MAP_W / 2, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 },
      color: '#3b82f6',
      enemies: [
        createEnemy(MAP_W / 2 + 300, MAP_H / 2 + 200, { ...difficulty, level: 60 }),
        createEnemy(MAP_W / 2 + 600, MAP_H / 2 + 400, { ...difficulty, level: 60 }),
        createEnemy(MAP_W / 2 + 400, MAP_H / 2 + 600, { ...difficulty, level: 60 }),
        createEnemy(MAP_W / 2 + 800, MAP_H / 2 + 300, { ...difficulty, level: 60 }),
      ],
      obstacles: [
        ...createObstacles({ x: MAP_W / 2, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 }, 8, 'cover'),
        ...createObstacles({ x: MAP_W / 2, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 }, 3, 'platform'),
      ],
      pickups: createPickups({ x: MAP_W / 2, y: MAP_H / 2, w: MAP_W / 2, h: MAP_H / 2 }, 4),
      cleared: false,
      puzzleRequired: true,
    },
  ]

  const player: Player = {
    pos: { x: 200, y: 200 },
    health: 100,
    maxHealth: 100,
    ammo: 30,
    maxAmmo: 30,
    speed: PLAYER_SPEED,
    angle: 0,
    shotCooldown: 0,
    invincibleTimer: 0,
  }

  return {
    phase: 'menu',
    player,
    bullets: [],
    particles: [],
    zones,
    currentZone: 'tutorial',
    activePuzzle: null,
    metrics: {
      shotsHired: 0,
      shotsHit: 0,
      accuracy: 0,
      headshotRatio: 0,
      puzzlesSolved: 0,
      puzzleTime: 0,
      damageTaken: 0,
      timeSurvived: 0,
      killCount: 0,
      retryAttempts: 0,
      performanceScore: 50,
    },
    difficulty,
    score: 0,
    waveNumber: 1,
    gameTime: 0,
    camera: { x: 0, y: 0 },
    mapWidth: MAP_W,
    mapHeight: MAP_H,
    keys: new Set(),
    mouse: { x: 0, y: 0 },
    mouseDown: false,
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function dist(a: Position, b: Position): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
}

function angleTo(from: Position, to: Position): number {
  return Math.atan2(to.y - from.y, to.x - from.x)
}

function rectCollision(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by
}

function pointInRect(px: number, py: number, rx: number, ry: number, rw: number, rh: number): boolean {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function lineOfSight(from: Position, to: Position, obstacles: Obstacle[]): boolean {
  const steps = Math.ceil(dist(from, to) / 20)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const px = from.x + (to.x - from.x) * t
    const py = from.y + (to.y - from.y) * t
    for (const obs of obstacles) {
      if (pointInRect(px, py, obs.pos.x, obs.pos.y, obs.width, obs.height)) {
        return false
      }
    }
  }
  return true
}

// ============================================
// SPAWN PARTICLES
// ============================================
function spawnParticles(state: GameState, pos: Position, color: string, count: number) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 1 + Math.random() * 3
    state.particles.push({
      pos: { x: pos.x, y: pos.y },
      vel: { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed },
      life: 20 + Math.random() * 20,
      maxLife: 40,
      color,
      size: 2 + Math.random() * 3,
    })
  }
}

// ============================================
// AI: UTILITY-BASED DECISION ENGINE
// ============================================
function computeUtility(enemy: Enemy, player: Player, difficulty: AIDifficulty, obstacles: Obstacle[]): EnemyState {
  const d = dist(enemy.pos, player.pos)
  const canSee = lineOfSight(enemy.pos, player.pos, obstacles)
  const healthRatio = enemy.health / enemy.maxHealth
  const playerHealthRatio = player.health / player.maxHealth

  // Utility scores for each action
  const scores: Record<EnemyState, number> = {
    idle: 0.05,
    patrol: 0.2,
    chase: 0,
    attack: 0,
    flank: 0,
    retreat: 0,
    hide: 0,
  }

  if (canSee) {
    // Attack utility - higher when player is close and we have health
    scores.attack = (1 - d / 600) * difficulty.enemyAggression * healthRatio * 1.5

    // Chase utility - when player is medium range
    scores.chase = (d > 200 ? 0.6 : 0.2) * difficulty.enemyAggression

    // Flank utility - when player is close and we're healthy
    scores.flank = (d < 400 ? 0.5 : 0.1) * difficulty.enemyAggression * healthRatio

    // Retreat utility - when health is low
    scores.retreat = (1 - healthRatio) * 0.8 * (1 - difficulty.enemyAggression)

    // Hide utility - when health is very low
    scores.hide = healthRatio < 0.3 ? 0.7 : 0.1
  } else {
    scores.patrol = 0.6
    scores.chase = enemy.alertLevel > 0.5 ? 0.4 : 0.1
  }

  // Factor in player health - more aggressive when player is weak
  if (playerHealthRatio < 0.3 && canSee) {
    scores.attack *= 1.5
    scores.chase *= 1.3
  }

  // Find highest utility action
  let bestAction: EnemyState = 'patrol'
  let bestScore = -1
  for (const [action, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score
      bestAction = action as EnemyState
    }
  }

  // Store for HUD display
  enemy.utilityScores = scores as Record<string, number>
  enemy.lastAction = bestAction

  return bestAction
}

// ============================================
// AI: Q-LEARNING DIFFICULTY ADJUSTMENT
// ============================================
function updateDifficulty(state: GameState): void {
  const m = state.metrics
  const d = state.difficulty

  // Calculate performance score
  const accuracy = m.shotsHired > 0 ? m.shotsHit / m.shotsHired : 0
  m.accuracy = accuracy

  const killEfficiency = m.killCount / Math.max(1, state.gameTime / 600)
  const survivalFactor = state.player.health / state.player.maxHealth
  const puzzleFactor = m.puzzlesSolved * 10

  // Performance score is a weighted combination
  const newScore = clamp(
    accuracy * 30 + killEfficiency * 25 + survivalFactor * 20 + puzzleFactor,
    0,
    100
  )

  // Smooth difficulty adjustment (Q-learning inspired)
  const alpha = 0.1 // learning rate
  const targetDifficulty = newScore
  d.level = d.level + alpha * (targetDifficulty - d.level)
  d.level = clamp(d.level, 10, 90)

  // Derive parameters from difficulty level
  d.enemyAccuracy = 0.15 + (d.level / 100) * 0.45
  d.enemySpeed = 0.8 + (d.level / 100) * 1.5
  d.enemyAggression = 0.2 + (d.level / 100) * 0.6
  d.puzzleComplexity = 1 + Math.floor(d.level / 25)
  d.reactionTime = Math.max(15, 60 - (d.level / 100) * 40)

  m.performanceScore = Math.round(newScore)
}

// ============================================
// PLAYER UPDATE
// ============================================
function updatePlayer(state: GameState): void {
  const { player, keys } = state

  if (player.shotCooldown > 0) player.shotCooldown--
  if (player.invincibleTimer > 0) player.invincibleTimer--

  // Movement
  let dx = 0, dy = 0
  if (keys.has('w') || keys.has('arrowup')) dy = -1
  if (keys.has('s') || keys.has('arrowdown')) dy = 1
  if (keys.has('a') || keys.has('arrowleft')) dx = -1
  if (keys.has('d') || keys.has('arrowright')) dx = 1

  if (dx !== 0 && dy !== 0) {
    dx *= 0.707
    dy *= 0.707
  }

  const newX = player.pos.x + dx * player.speed
  const newY = player.pos.y + dy * player.speed

  // Check obstacle collision
  const currentZone = state.zones.find(z => z.id === state.currentZone)
  let canMoveX = true, canMoveY = true

  if (currentZone) {
    for (const obs of currentZone.obstacles) {
      if (rectCollision(newX - 12, player.pos.y - 12, 24, 24, obs.pos.x, obs.pos.y, obs.width, obs.height)) {
        canMoveX = false
      }
      if (rectCollision(player.pos.x - 12, newY - 12, 24, 24, obs.pos.x, obs.pos.y, obs.width, obs.height)) {
        canMoveY = false
      }
    }
  }

  if (canMoveX) player.pos.x = clamp(newX, 15, state.mapWidth - 15)
  if (canMoveY) player.pos.y = clamp(newY, 15, state.mapHeight - 15)

  // Angle toward mouse (world coords)
  player.angle = angleTo(player.pos, {
    x: state.mouse.x + state.camera.x,
    y: state.mouse.y + state.camera.y,
  })

  // Shooting
  if (state.mouseDown && player.shotCooldown <= 0 && player.ammo > 0) {
    player.shotCooldown = PLAYER_SHOT_COOLDOWN
    player.ammo--
    state.metrics.shotsHired++

    state.bullets.push({
      pos: { x: player.pos.x, y: player.pos.y },
      vel: {
        vx: Math.cos(player.angle) * BULLET_SPEED,
        vy: Math.sin(player.angle) * BULLET_SPEED,
      },
      isPlayer: true,
      damage: 15,
      lifetime: 60,
    })

    spawnParticles(state, {
      x: player.pos.x + Math.cos(player.angle) * 18,
      y: player.pos.y + Math.sin(player.angle) * 18,
    }, '#fbbf24', 3)
  }

  // Pickup collection
  if (currentZone) {
    for (const pickup of currentZone.pickups) {
      if (!pickup.collected && dist(player.pos, pickup.pos) < PICKUP_RADIUS) {
        pickup.collected = true
        if (pickup.type === 'health') {
          player.health = Math.min(player.maxHealth, player.health + pickup.amount)
          spawnParticles(state, pickup.pos, '#22c55e', 8)
        } else {
          player.ammo = Math.min(player.maxAmmo, player.ammo + pickup.amount)
          spawnParticles(state, pickup.pos, '#3b82f6', 8)
        }
        state.score += 50
      }
    }
  }

  // Detect current zone
  for (const zone of state.zones) {
    const b = zone.bounds
    if (pointInRect(player.pos.x, player.pos.y, b.x, b.y, b.w, b.h)) {
      if (state.currentZone !== zone.id) {
        state.currentZone = zone.id

        // Check if puzzle zone and puzzle required
        if (zone.puzzleRequired && !zone.cleared && !state.activePuzzle) {
          state.phase = 'puzzle'
          state.activePuzzle = generatePuzzle(state.difficulty)
        }
      }
      break
    }
  }
}

// ============================================
// ENEMY UPDATE WITH UTILITY AI
// ============================================
function updateEnemies(state: GameState): void {
  const currentZone = state.zones.find(z => z.id === state.currentZone)
  if (!currentZone) return

  for (const enemy of currentZone.enemies) {
    if (enemy.health <= 0) continue

    enemy.stateTimer++
    if (enemy.shotCooldown > 0) enemy.shotCooldown--

    const d = dist(enemy.pos, state.player.pos)

    // Update alert level
    if (d < 300) {
      enemy.alertLevel = Math.min(1, enemy.alertLevel + 0.02)
    } else {
      enemy.alertLevel = Math.max(0, enemy.alertLevel - 0.005)
    }

    // Compute utility-based decision every 30 frames
    if (enemy.stateTimer % 30 === 0) {
      enemy.state = computeUtility(enemy, state.player, state.difficulty, currentZone.obstacles)
      enemy.stateTimer = 0
    }

    // Execute behavior based on state
    switch (enemy.state) {
      case 'patrol': {
        if (!enemy.patrolTarget || dist(enemy.pos, enemy.patrolTarget) < 20) {
          const b = currentZone.bounds
          enemy.patrolTarget = {
            x: b.x + 50 + Math.random() * (b.w - 100),
            y: b.y + 50 + Math.random() * (b.h - 100),
          }
        }
        const a = angleTo(enemy.pos, enemy.patrolTarget)
        enemy.pos.x += Math.cos(a) * enemy.speed * 0.5
        enemy.pos.y += Math.sin(a) * enemy.speed * 0.5
        enemy.angle = a
        break
      }

      case 'chase': {
        const a = angleTo(enemy.pos, state.player.pos)
        enemy.pos.x += Math.cos(a) * enemy.speed
        enemy.pos.y += Math.sin(a) * enemy.speed
        enemy.angle = a
        break
      }

      case 'attack': {
        enemy.angle = angleTo(enemy.pos, state.player.pos)
        // Shoot at player
        if (enemy.shotCooldown <= 0 && d < 500) {
          const reactionDelay = state.difficulty.reactionTime
          if (enemy.stateTimer > reactionDelay / 3) {
            enemy.shotCooldown = Math.max(20, 60 - state.difficulty.level * 0.4)

            // Accuracy-based aiming with spread
            const spread = (1 - state.difficulty.enemyAccuracy) * 0.4
            const aimAngle = enemy.angle + (Math.random() - 0.5) * spread

            state.bullets.push({
              pos: { x: enemy.pos.x, y: enemy.pos.y },
              vel: {
                vx: Math.cos(aimAngle) * ENEMY_BULLET_SPEED,
                vy: Math.sin(aimAngle) * ENEMY_BULLET_SPEED,
              },
              isPlayer: false,
              damage: 8 + state.difficulty.level * 0.1,
              lifetime: 50,
            })

            spawnParticles(state, enemy.pos, '#ef4444', 2)
          }
        }
        break
      }

      case 'flank': {
        // Move perpendicular to player
        const a = angleTo(enemy.pos, state.player.pos)
        const flankAngle = a + (Math.PI / 2) * (enemy.stateTimer % 2 === 0 ? 1 : -1)
        enemy.pos.x += Math.cos(flankAngle) * enemy.speed * 0.8
        enemy.pos.y += Math.sin(flankAngle) * enemy.speed * 0.8
        enemy.angle = a

        // Still shoot while flanking
        if (enemy.shotCooldown <= 0 && d < 400) {
          enemy.shotCooldown = 40
          const spread = (1 - state.difficulty.enemyAccuracy) * 0.5
          const aimAngle = a + (Math.random() - 0.5) * spread
          state.bullets.push({
            pos: { x: enemy.pos.x, y: enemy.pos.y },
            vel: {
              vx: Math.cos(aimAngle) * ENEMY_BULLET_SPEED,
              vy: Math.sin(aimAngle) * ENEMY_BULLET_SPEED,
            },
            isPlayer: false,
            damage: 6,
            lifetime: 50,
          })
        }
        break
      }

      case 'retreat': {
        const a = angleTo(state.player.pos, enemy.pos) // away from player
        enemy.pos.x += Math.cos(a) * enemy.speed * 1.2
        enemy.pos.y += Math.sin(a) * enemy.speed * 1.2
        enemy.angle = angleTo(enemy.pos, state.player.pos)
        break
      }

      case 'hide': {
        // Find nearest obstacle and move behind it
        let nearestObs: Obstacle | null = null
        let nearestDist = Infinity
        for (const obs of currentZone.obstacles) {
          const od = dist(enemy.pos, { x: obs.pos.x + obs.width / 2, y: obs.pos.y + obs.height / 2 })
          if (od < nearestDist) {
            nearestDist = od
            nearestObs = obs
          }
        }
        if (nearestObs) {
          const target = {
            x: nearestObs.pos.x + nearestObs.width / 2,
            y: nearestObs.pos.y + nearestObs.height / 2,
          }
          const a = angleTo(enemy.pos, target)
          enemy.pos.x += Math.cos(a) * enemy.speed * 0.6
          enemy.pos.y += Math.sin(a) * enemy.speed * 0.6
        }
        break
      }

      default:
        break
    }

    // Keep enemy in bounds
    const b = currentZone.bounds
    enemy.pos.x = clamp(enemy.pos.x, b.x + 20, b.x + b.w - 20)
    enemy.pos.y = clamp(enemy.pos.y, b.y + 20, b.y + b.h - 20)
  }
}

// ============================================
// BULLET UPDATE
// ============================================
function updateBullets(state: GameState): void {
  const currentZone = state.zones.find(z => z.id === state.currentZone)

  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i]
    b.pos.x += b.vel.vx
    b.pos.y += b.vel.vy
    b.lifetime--

    // Check out of bounds
    if (b.lifetime <= 0 || b.pos.x < 0 || b.pos.x > state.mapWidth || b.pos.y < 0 || b.pos.y > state.mapHeight) {
      state.bullets.splice(i, 1)
      continue
    }

    // Obstacle collision
    if (currentZone) {
      let hitObs = false
      for (const obs of currentZone.obstacles) {
        if (pointInRect(b.pos.x, b.pos.y, obs.pos.x, obs.pos.y, obs.width, obs.height)) {
          spawnParticles(state, b.pos, '#888', 3)
          state.bullets.splice(i, 1)
          hitObs = true
          break
        }
      }
      if (hitObs) continue
    }

    if (b.isPlayer && currentZone) {
      // Hit enemies
      for (const enemy of currentZone.enemies) {
        if (enemy.health <= 0) continue
        if (dist(b.pos, enemy.pos) < 18) {
          enemy.health -= b.damage
          state.metrics.shotsHit++
          state.score += 10
          spawnParticles(state, b.pos, '#ef4444', 6)
          state.bullets.splice(i, 1)

          if (enemy.health <= 0) {
            state.metrics.killCount++
            state.score += 100
            spawnParticles(state, enemy.pos, '#ef4444', 15)

            // Check zone cleared
            if (currentZone.enemies.every(e => e.health <= 0)) {
              currentZone.cleared = true
              state.score += 500

              // Check victory
              if (state.zones.every(z => z.cleared)) {
                state.phase = 'victory'
              }
            }
          }
          break
        }
      }
    } else if (!b.isPlayer) {
      // Hit player
      if (dist(b.pos, state.player.pos) < 14 && state.player.invincibleTimer <= 0) {
        state.player.health -= b.damage
        state.metrics.damageTaken += b.damage
        state.player.invincibleTimer = 15
        spawnParticles(state, b.pos, '#fbbf24', 5)
        state.bullets.splice(i, 1)

        if (state.player.health <= 0) {
          state.player.health = 0
          state.phase = 'gameover'
        }
      }
    }
  }
}

// ============================================
// PARTICLE UPDATE
// ============================================
function updateParticles(state: GameState): void {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i]
    p.pos.x += p.vel.vx
    p.pos.y += p.vel.vy
    p.vel.vx *= 0.95
    p.vel.vy *= 0.95
    p.life--
    if (p.life <= 0) {
      state.particles.splice(i, 1)
    }
  }
}

// ============================================
// CAMERA UPDATE
// ============================================
function updateCamera(state: GameState, canvasWidth: number, canvasHeight: number): void {
  const targetX = state.player.pos.x - canvasWidth / 2
  const targetY = state.player.pos.y - canvasHeight / 2
  state.camera.x += (targetX - state.camera.x) * 0.1
  state.camera.y += (targetY - state.camera.y) * 0.1
  state.camera.x = clamp(state.camera.x, 0, state.mapWidth - canvasWidth)
  state.camera.y = clamp(state.camera.y, 0, state.mapHeight - canvasHeight)
}

// ============================================
// PUZZLE GENERATION
// ============================================
export function generatePuzzle(difficulty: AIDifficulty): GameState['activePuzzle'] {
  const types = ['grid', 'memory', 'decrypt'] as const
  const type = types[Math.floor(Math.random() * types.length)]

  switch (type) {
    case 'grid': {
      const size = 3 + Math.floor(difficulty.puzzleComplexity / 2)
      const pattern: boolean[][] = []
      for (let r = 0; r < size; r++) {
        pattern.push([])
        for (let c = 0; c < size; c++) {
          pattern[r].push(Math.random() > 0.5)
        }
      }
      const playerPattern: boolean[][] = []
      for (let r = 0; r < size; r++) {
        playerPattern.push(new Array(size).fill(false))
      }
      return {
        type: 'grid',
        size,
        pattern,
        playerPattern,
        timeLimit: Math.max(15, 30 - difficulty.puzzleComplexity * 3),
        timeRemaining: Math.max(15, 30 - difficulty.puzzleComplexity * 3),
        revealed: true,
      }
    }

    case 'memory': {
      const len = 3 + Math.floor(difficulty.puzzleComplexity)
      const seq = []
      for (let i = 0; i < len; i++) {
        seq.push(Math.floor(Math.random() * 4))
      }
      return {
        type: 'memory',
        sequence: seq,
        playerSequence: [],
        currentStep: 0,
        showingSequence: true,
        showIndex: 0,
        timeLimit: 30,
        timeRemaining: 30,
      }
    }

    case 'decrypt': {
      const words = ['WARZONE', 'COMBAT', 'PUZZLE', 'ATTACK', 'DEFEND', 'SHIELD', 'STRIKE']
      const word = words[Math.floor(Math.random() * words.length)]
      const shift = 1 + Math.floor(difficulty.puzzleComplexity)
      const cipher = word
        .split('')
        .map(c => String.fromCharCode(((c.charCodeAt(0) - 65 + shift) % 26) + 65))
        .join('')
      return {
        type: 'decrypt',
        cipher,
        answer: word,
        playerInput: '',
        hint: `Caesar cipher, shift ${shift} backwards`,
        timeLimit: Math.max(20, 40 - difficulty.puzzleComplexity * 3),
        timeRemaining: Math.max(20, 40 - difficulty.puzzleComplexity * 3),
      }
    }
  }
}

// ============================================
// MAIN UPDATE LOOP
// ============================================
export function updateGame(state: GameState, canvasWidth: number, canvasHeight: number): void {
  if (state.phase !== 'playing') return

  state.gameTime++
  state.metrics.timeSurvived = state.gameTime / 60

  updatePlayer(state)
  updateEnemies(state)
  updateBullets(state)
  updateParticles(state)
  updateCamera(state, canvasWidth, canvasHeight)

  // Update AI difficulty every 5 seconds
  if (state.gameTime % 300 === 0) {
    updateDifficulty(state)
  }
}
