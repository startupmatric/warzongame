// ============================================
// WARZONE: Canvas Renderer
// Handles all drawing operations
// ============================================

import type { GameState, Zone, Enemy } from './game-types'

// ============================================
// COLORS
// ============================================
const COLORS = {
  bg: '#0a0f1a',
  grid: '#141c2e',
  gridLine: '#1a2540',
  player: '#22c55e',
  playerGlow: 'rgba(34, 197, 94, 0.3)',
  enemy: '#ef4444',
  enemyGlow: 'rgba(239, 68, 68, 0.3)',
  bullet: '#fbbf24',
  enemyBullet: '#ef4444',
  wall: '#2a3650',
  cover: '#1e2d45',
  platform: '#1a3a5c',
  health: '#22c55e',
  ammo: '#3b82f6',
  zoneColors: {
    tutorial: '#22c55e',
    puzzle: '#eab308',
    combat: '#ef4444',
    final: '#3b82f6',
  } as Record<string, string>,
}

// ============================================
// DRAW GRID BACKGROUND
// ============================================
function drawGrid(ctx: CanvasRenderingContext2D, state: GameState, w: number, h: number) {
  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)

  const gridSize = 40
  const startX = -(state.camera.x % gridSize)
  const startY = -(state.camera.y % gridSize)

  ctx.strokeStyle = COLORS.gridLine
  ctx.lineWidth = 0.5
  ctx.globalAlpha = 0.3

  for (let x = startX; x < w; x += gridSize) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = startY; y < h; y += gridSize) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

// ============================================
// DRAW ZONES
// ============================================
function drawZones(ctx: CanvasRenderingContext2D, state: GameState) {
  for (const zone of state.zones) {
    const b = zone.bounds
    const sx = b.x - state.camera.x
    const sy = b.y - state.camera.y
    const color = COLORS.zoneColors[zone.id] || '#fff'

    // Zone fill
    ctx.globalAlpha = 0.04
    ctx.fillStyle = color
    ctx.fillRect(sx, sy, b.w, b.h)

    // Zone border
    ctx.globalAlpha = zone.id === state.currentZone ? 0.5 : 0.15
    ctx.strokeStyle = color
    ctx.lineWidth = zone.id === state.currentZone ? 3 : 1
    ctx.setLineDash([10, 5])
    ctx.strokeRect(sx, sy, b.w, b.h)
    ctx.setLineDash([])

    // Zone label
    ctx.globalAlpha = zone.id === state.currentZone ? 0.8 : 0.3
    ctx.fillStyle = color
    ctx.font = 'bold 14px "Geist", monospace'
    ctx.fillText(zone.label, sx + 15, sy + 25)

    if (zone.cleared) {
      ctx.fillStyle = '#22c55e'
      ctx.font = 'bold 12px "Geist", monospace'
      ctx.fillText('CLEARED', sx + 15, sy + 45)
    }

    ctx.globalAlpha = 1
  }
}

// ============================================
// DRAW OBSTACLES
// ============================================
function drawObstacles(ctx: CanvasRenderingContext2D, state: GameState) {
  const currentZone = state.zones.find(z => z.id === state.currentZone)
  if (!currentZone) return

  for (const obs of currentZone.obstacles) {
    const sx = obs.pos.x - state.camera.x
    const sy = obs.pos.y - state.camera.y

    switch (obs.type) {
      case 'wall':
        ctx.fillStyle = COLORS.wall
        ctx.strokeStyle = '#3a4a6a'
        break
      case 'cover':
        ctx.fillStyle = COLORS.cover
        ctx.strokeStyle = '#2a3d5a'
        break
      case 'platform':
        ctx.fillStyle = COLORS.platform
        ctx.strokeStyle = '#2a5580'
        break
    }

    ctx.fillRect(sx, sy, obs.width, obs.height)
    ctx.lineWidth = 1
    ctx.strokeRect(sx, sy, obs.width, obs.height)

    // Top edge highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.lineTo(sx + obs.width, sy)
    ctx.stroke()
  }
}

// ============================================
// DRAW PICKUPS
// ============================================
function drawPickups(ctx: CanvasRenderingContext2D, state: GameState) {
  const currentZone = state.zones.find(z => z.id === state.currentZone)
  if (!currentZone) return

  for (const pickup of currentZone.pickups) {
    if (pickup.collected) continue
    const sx = pickup.pos.x - state.camera.x
    const sy = pickup.pos.y - state.camera.y

    const color = pickup.type === 'health' ? COLORS.health : COLORS.ammo
    const pulse = Math.sin(state.gameTime * 0.05) * 3

    // Glow
    ctx.globalAlpha = 0.3
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(sx, sy, 14 + pulse, 0, Math.PI * 2)
    ctx.fill()

    // Core
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(sx, sy, 8, 0, Math.PI * 2)
    ctx.fill()

    // Icon
    ctx.fillStyle = '#0a0f1a'
    ctx.font = 'bold 10px "Geist", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(pickup.type === 'health' ? '+' : 'A', sx, sy)
    ctx.textAlign = 'start'
    ctx.textBaseline = 'alphabetic'
  }
}

// ============================================
// DRAW PLAYER
// ============================================
function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player
  const sx = p.pos.x - state.camera.x
  const sy = p.pos.y - state.camera.y

  // Invincibility flash
  if (p.invincibleTimer > 0 && Math.floor(p.invincibleTimer / 3) % 2 === 0) return

  // Glow
  ctx.globalAlpha = 0.2
  ctx.fillStyle = COLORS.playerGlow
  ctx.beginPath()
  ctx.arc(sx, sy, 25, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Body
  ctx.save()
  ctx.translate(sx, sy)
  ctx.rotate(p.angle)

  // Main body
  ctx.fillStyle = COLORS.player
  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, Math.PI * 2)
  ctx.fill()

  // Gun barrel
  ctx.fillStyle = '#b0b8c8'
  ctx.fillRect(8, -3, 14, 6)

  // Direction indicator
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(6, 0, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()

  // Health bar above player
  const barWidth = 30
  const barHeight = 4
  const healthRatio = p.health / p.maxHealth
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(sx - barWidth / 2, sy - 24, barWidth, barHeight)
  ctx.fillStyle = healthRatio > 0.5 ? '#22c55e' : healthRatio > 0.25 ? '#eab308' : '#ef4444'
  ctx.fillRect(sx - barWidth / 2, sy - 24, barWidth * healthRatio, barHeight)
}

// ============================================
// DRAW ENEMIES
// ============================================
function drawEnemies(ctx: CanvasRenderingContext2D, state: GameState) {
  const currentZone = state.zones.find(z => z.id === state.currentZone)
  if (!currentZone) return

  for (const enemy of currentZone.enemies) {
    if (enemy.health <= 0) continue

    const sx = enemy.pos.x - state.camera.x
    const sy = enemy.pos.y - state.camera.y

    // Alert radius indicator
    if (enemy.alertLevel > 0.1) {
      ctx.globalAlpha = enemy.alertLevel * 0.1
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.arc(sx, sy, 40 + enemy.alertLevel * 20, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.globalAlpha = 1
    }

    // Glow
    ctx.globalAlpha = 0.2
    ctx.fillStyle = COLORS.enemyGlow
    ctx.beginPath()
    ctx.arc(sx, sy, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Body
    ctx.save()
    ctx.translate(sx, sy)
    ctx.rotate(enemy.angle)

    ctx.fillStyle = COLORS.enemy
    ctx.beginPath()
    ctx.moveTo(14, 0)
    ctx.lineTo(-10, -10)
    ctx.lineTo(-6, 0)
    ctx.lineTo(-10, 10)
    ctx.closePath()
    ctx.fill()

    // Gun
    ctx.fillStyle = '#888'
    ctx.fillRect(6, -2, 10, 4)

    ctx.restore()

    // Health bar
    const barWidth = 28
    const barHeight = 3
    const healthRatio = enemy.health / enemy.maxHealth
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(sx - barWidth / 2, sy - 22, barWidth, barHeight)
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(sx - barWidth / 2, sy - 22, barWidth * healthRatio, barHeight)

    // State label
    ctx.globalAlpha = 0.6
    ctx.fillStyle = '#ef4444'
    ctx.font = '9px "Geist Mono", monospace'
    ctx.textAlign = 'center'
    ctx.fillText(enemy.state.toUpperCase(), sx, sy - 28)
    ctx.textAlign = 'start'
    ctx.globalAlpha = 1
  }
}

// ============================================
// DRAW BULLETS
// ============================================
function drawBullets(ctx: CanvasRenderingContext2D, state: GameState) {
  for (const b of state.bullets) {
    const sx = b.pos.x - state.camera.x
    const sy = b.pos.y - state.camera.y

    const color = b.isPlayer ? COLORS.bullet : COLORS.enemyBullet

    // Trail
    ctx.globalAlpha = 0.3
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(sx - b.vel.vx, sy - b.vel.vy, 3, 0, Math.PI * 2)
    ctx.fill()

    // Core
    ctx.globalAlpha = 1
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(sx, sy, 3, 0, Math.PI * 2)
    ctx.fill()

    // Glow
    ctx.globalAlpha = 0.5
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(sx, sy, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
}

// ============================================
// DRAW PARTICLES
// ============================================
function drawParticles(ctx: CanvasRenderingContext2D, state: GameState) {
  for (const p of state.particles) {
    const sx = p.pos.x - state.camera.x
    const sy = p.pos.y - state.camera.y
    ctx.globalAlpha = p.life / p.maxLife
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(sx, sy, p.size * (p.life / p.maxLife), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

// ============================================
// DRAW CROSSHAIR
// ============================================
function drawCrosshair(ctx: CanvasRenderingContext2D, state: GameState) {
  const mx = state.mouse.x
  const my = state.mouse.y
  const size = 12

  ctx.strokeStyle = '#22c55e'
  ctx.lineWidth = 1.5
  ctx.globalAlpha = 0.8

  ctx.beginPath()
  ctx.moveTo(mx - size, my)
  ctx.lineTo(mx - 4, my)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(mx + 4, my)
  ctx.lineTo(mx + size, my)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(mx, my - size)
  ctx.lineTo(mx, my - 4)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(mx, my + 4)
  ctx.lineTo(mx, my + size)
  ctx.stroke()

  // Center dot
  ctx.fillStyle = '#22c55e'
  ctx.beginPath()
  ctx.arc(mx, my, 1.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.globalAlpha = 1
}

// ============================================
// DRAW MINIMAP
// ============================================
function drawMinimap(ctx: CanvasRenderingContext2D, state: GameState, canvasW: number) {
  const mmW = 160
  const mmH = 100
  const mmX = canvasW - mmW - 15
  const mmY = 15
  const scaleX = mmW / state.mapWidth
  const scaleY = mmH / state.mapHeight

  // Background
  ctx.globalAlpha = 0.85
  ctx.fillStyle = '#0a0f1a'
  ctx.fillRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4)
  ctx.strokeStyle = '#2a3a5a'
  ctx.lineWidth = 1
  ctx.strokeRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4)
  ctx.globalAlpha = 1

  // Zones
  for (const zone of state.zones) {
    const color = COLORS.zoneColors[zone.id] || '#fff'
    ctx.globalAlpha = zone.id === state.currentZone ? 0.25 : 0.08
    ctx.fillStyle = color
    ctx.fillRect(
      mmX + zone.bounds.x * scaleX,
      mmY + zone.bounds.y * scaleY,
      zone.bounds.w * scaleX,
      zone.bounds.h * scaleY
    )
  }
  ctx.globalAlpha = 1

  // Obstacles
  const currentZone = state.zones.find(z => z.id === state.currentZone)
  if (currentZone) {
    ctx.fillStyle = '#3a4a6a'
    for (const obs of currentZone.obstacles) {
      ctx.fillRect(
        mmX + obs.pos.x * scaleX,
        mmY + obs.pos.y * scaleY,
        Math.max(2, obs.width * scaleX),
        Math.max(2, obs.height * scaleY)
      )
    }

    // Enemies
    for (const e of currentZone.enemies) {
      if (e.health <= 0) continue
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(mmX + e.pos.x * scaleX - 1.5, mmY + e.pos.y * scaleY - 1.5, 3, 3)
    }
  }

  // Player
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(mmX + state.player.pos.x * scaleX - 2, mmY + state.player.pos.y * scaleY - 2, 4, 4)

  // Camera viewport
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 0.5
  ctx.strokeRect(
    mmX + state.camera.x * scaleX,
    mmY + state.camera.y * scaleY,
    800 * scaleX,
    500 * scaleY
  )

  // Label
  ctx.fillStyle = '#6a7a9a'
  ctx.font = '9px "Geist Mono", monospace'
  ctx.fillText('TACTICAL MAP', mmX, mmY + mmH + 12)
}

// ============================================
// MAIN RENDER FUNCTION
// ============================================
export function renderGame(ctx: CanvasRenderingContext2D, state: GameState, w: number, h: number) {
  ctx.clearRect(0, 0, w, h)

  drawGrid(ctx, state, w, h)
  drawZones(ctx, state)
  drawObstacles(ctx, state)
  drawPickups(ctx, state)
  drawEnemies(ctx, state)
  drawBullets(ctx, state)
  drawParticles(ctx, state)
  drawPlayer(ctx, state)
  drawCrosshair(ctx, state)
  drawMinimap(ctx, state, w)
}
