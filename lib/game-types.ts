// ============================================
// WARZONE: Utility-Based Puzzle Shooter
// Game Type Definitions
// ============================================

export type GamePhase = 'menu' | 'playing' | 'puzzle' | 'gameover' | 'victory'
export type ZoneType = 'tutorial' | 'puzzle' | 'combat' | 'final'

export interface Position {
  x: number
  y: number
}

export interface Velocity {
  vx: number
  vy: number
}

export interface Player {
  pos: Position
  health: number
  maxHealth: number
  ammo: number
  maxAmmo: number
  speed: number
  angle: number
  shotCooldown: number
  invincibleTimer: number
}

export interface Bullet {
  pos: Position
  vel: Velocity
  isPlayer: boolean
  damage: number
  lifetime: number
}

export type EnemyState = 'idle' | 'patrol' | 'chase' | 'attack' | 'flank' | 'retreat' | 'hide'

export interface Enemy {
  pos: Position
  health: number
  maxHealth: number
  speed: number
  angle: number
  state: EnemyState
  stateTimer: number
  shotCooldown: number
  alertLevel: number
  patrolTarget: Position | null
  utilityScores: Record<string, number>
  lastAction: string
}

export interface Obstacle {
  pos: Position
  width: number
  height: number
  type: 'wall' | 'cover' | 'platform'
}

export interface Pickup {
  pos: Position
  type: 'health' | 'ammo'
  amount: number
  collected: boolean
}

export interface Particle {
  pos: Position
  vel: Velocity
  life: number
  maxLife: number
  color: string
  size: number
}

export interface Zone {
  id: ZoneType
  label: string
  bounds: { x: number; y: number; w: number; h: number }
  color: string
  enemies: Enemy[]
  obstacles: Obstacle[]
  pickups: Pickup[]
  cleared: boolean
  puzzleRequired: boolean
}

// Puzzle types
export type PuzzleType = 'grid' | 'memory' | 'decrypt'

export interface GridPuzzle {
  type: 'grid'
  size: number
  pattern: boolean[][]
  playerPattern: boolean[][]
  timeLimit: number
  timeRemaining: number
  revealed: boolean
}

export interface MemoryPuzzle {
  type: 'memory'
  sequence: number[]
  playerSequence: number[]
  currentStep: number
  showingSequence: boolean
  showIndex: number
  timeLimit: number
  timeRemaining: number
}

export interface DecryptPuzzle {
  type: 'decrypt'
  cipher: string
  answer: string
  playerInput: string
  hint: string
  timeLimit: number
  timeRemaining: number
}

export type Puzzle = GridPuzzle | MemoryPuzzle | DecryptPuzzle

// AI Performance tracking
export interface PerformanceMetrics {
  shotsHired: number
  shotsHit: number
  accuracy: number
  headshotRatio: number
  puzzlesSolved: number
  puzzleTime: number
  damageTaken: number
  timeSurvived: number
  killCount: number
  retryAttempts: number
  performanceScore: number
}

// AI Difficulty
export interface AIDifficulty {
  level: number // 0-100
  enemyAccuracy: number
  enemySpeed: number
  enemyAggression: number
  puzzleComplexity: number
  reactionTime: number
}

// Full game state
export interface GameState {
  phase: GamePhase
  player: Player
  bullets: Bullet[]
  particles: Particle[]
  zones: Zone[]
  currentZone: ZoneType
  activePuzzle: Puzzle | null
  metrics: PerformanceMetrics
  difficulty: AIDifficulty
  score: number
  waveNumber: number
  gameTime: number
  camera: Position
  mapWidth: number
  mapHeight: number
  keys: Set<string>
  mouse: Position
  mouseDown: boolean
}
