// js/runner.js - 跑酷游戏引擎
// 纯逻辑模块，负责游戏主循环、物理、碰撞、绘制
// 不依赖 Page/Component，通过 module.exports 导出

// ===== 游戏常量 =====
var GRAVITY = 0.6
var JUMP_POWER = -12
var MAX_SPEED = 10
var GROUND_HEIGHT = 60
var OBSTACLE_MIN_GAP = 60
var OBSTACLE_MAX_GAP = 120
var COIN_MIN_GAP = 40
var COIN_MAX_GAP = 100

// ===== 状态变量 =====
var ctx = null
var canvas = null
var W = 0
var H = 0
var groundY = 0
var animationId = null

// 玩家
var player = { x: 50, y: 0, width: 30, height: 40, velocityY: 0, isJumping: false }

// 场景
var obstacles = []
var coins_arr = []
var speed = 3
var scoreCounter = 0
var frameCount = 0
var obstacleTimer = 0
var coinTimer = 0

// 游戏状态
var score = 0
var coins = 0              // 本局收集的金币数
var distance = 0
var isPlaying = false
var isGameOver = false
var bestScore = 0
var lives = 3              // 生命值，初始3条命
var invincibleTimer = 0    // 无敌时间（帧数），碰到障碍物后短暂无敌
var lifeCoins = 0          // 用于计算加命的金币计数（每满20加1命）
var bonusLifeFlash = 0     // 加命提示闪烁计时器

// 回调
var onGameOverCallback = null

// ===== 初始化 =====
function init(context, canvasNode, w, h) {
  ctx = context
  canvas = canvasNode
  W = w
  H = h
  groundY = h - GROUND_HEIGHT
  player.y = groundY - player.height
  bestScore = wx.getStorageSync('bestScore') || 0
}

// ===== 开始游戏 =====
function startGame() {
  // 读取商店购买的 buff
  var buffs = wx.getStorageSync('buffs') || {}

  // 初始化障碍物随机种子，基于当前时间，确保每局障碍物序列完全不同
  obstacleSeed = Date.now() % 233280

  player.x = 50
  player.y = groundY - player.height
  player.velocityY = 0
  player.isJumping = false
  obstacles = []
  coins_arr = []
  speed = buffs.slowStart ? 2 : 3  // 慢速起步 buff
  scoreCounter = 0
  frameCount = 0
  obstacleTimer = 0
  coinTimer = 0
  score = 0
  coins = 0
  distance = 0
  lives = 3 + (buffs.extraLife || 0)  // 额外生命 buff
  invincibleTimer = 0
  lifeCoins = 0
  bonusLifeFlash = 0
  isPlaying = true
  isGameOver = false

  // 清除一次性 buff（extraLife 是每局叠加的，不清除；slowStart 和 doubleCoins 是一次性的）
  var newBuffs = {}
  if (buffs.extraLife) newBuffs.extraLife = buffs.extraLife
  wx.setStorageSync('buffs', newBuffs)

  gameLoop()
}

// ===== 主循环 =====
function gameLoop() {
  if (!ctx || !canvas || !isPlaying) return
  frameCount++

  ctx.clearRect(0, 0, W, H)
  drawBackground()
  drawGround()
  updatePlayer()
  updateObstacles()
  updateCoins()
  drawPlayer()
  for (var i = 0; i < obstacles.length; i++) { drawObstacle(obstacles[i]) }
  for (var i = 0; i < coins_arr.length; i++) { drawCoin(coins_arr[i]) }

  // 碰撞检测：障碍物（无敌时间内跳过检测）
  if (invincibleTimer > 0) {
    invincibleTimer--
  } else {
    for (var i = 0; i < obstacles.length; i++) {
      if (checkCollision(player, obstacles[i])) {
        lives--
        wx.vibrateShort({ type: 'medium' })
        if (lives <= 0) {
          doGameOver()
          return
        }
        // 扣命后进入短暂无敌（90帧≈1.5秒），并移除该障碍物
        invincibleTimer = 90
        obstacles.splice(i, 1)
        break
      }
    }
  }
  // 碰撞检测：金币
  var buffs = wx.getStorageSync('buffs') || {}
  var coinMultiplier = buffs.doubleCoins ? 2 : 1  // 双倍金币 buff
  for (var i = coins_arr.length - 1; i >= 0; i--) {
    if (checkCoinCollision(player, coins_arr[i])) {
      coins_arr.splice(i, 1)
      scoreCounter += 10 * coinMultiplier
      coins += coinMultiplier
      lifeCoins += coinMultiplier
      // 每收集20个金币自动加1条命
      if (lifeCoins >= 20) {
        lives++
        lifeCoins = 0
        bonusLifeFlash = 60  // 显示加命提示60帧
        wx.vibrateShort({ type: 'heavy' })
      } else {
        wx.vibrateShort({ type: 'light' })
      }
    }
  }

  // 速度递增
  if (frameCount % 500 === 0 && speed < MAX_SPEED) {
    speed = Math.min(speed + 0.5, MAX_SPEED)
  }

  // 生成障碍物（间隔随速度增加而缩短，同时加入更多随机性）
  obstacleTimer++
  // 基础间隔根据当前速度动态调整：速度越快，间隔越短
  var dynamicMinGap = Math.max(35, OBSTACLE_MIN_GAP - Math.floor((speed - 3) * 4))
  var dynamicMaxGap = Math.max(70, OBSTACLE_MAX_GAP - Math.floor((speed - 3) * 6))
  // 使用种子随机确保局内一致性
  var gapThreshold = randomInt(dynamicMinGap, dynamicMaxGap)
  if (obstacleTimer > gapThreshold) {
    spawnObstacle()
    obstacleTimer = 0
  }
  // 生成金币
  coinTimer++
  if (coinTimer > randomBetween(COIN_MIN_GAP, COIN_MAX_GAP)) {
    spawnCoin()
    coinTimer = 0
  }

  // 更新分数
  distance = Math.floor(frameCount / 10)
  score = distance + scoreCounter

  // HUD
  drawHUD()

  animationId = requestAnimationFrame(gameLoop)
}

// ===== 跳跃 =====
function jump() {
  if (!isPlaying || isGameOver) return
  if (!player.isJumping) {
    player.velocityY = JUMP_POWER
    player.isJumping = true
  }
}

// ===== 游戏结束 =====
function doGameOver() {
  if (animationId) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
  isPlaying = false
  isGameOver = true
  distance = Math.floor(frameCount / 10)
  score = distance + scoreCounter

  if (score > bestScore) {
    bestScore = score
    wx.setStorageSync('bestScore', bestScore)
  }

  // 保存历史记录
  var historyList = wx.getStorageSync('historyList') || []
  historyList.unshift({
    score: score,
    coins: coins,
    distance: distance,
    time: getCurrentTime()
  })
  if (historyList.length > 50) { historyList.length = 50 }
  wx.setStorageSync('historyList', historyList)

  // 更新统计
  var oldStats = wx.getStorageSync('stats') || { highScore: 0, totalGames: 0, totalCoins: 0 }
  var newStats = {
    highScore: Math.max(oldStats.highScore || 0, score),
    totalGames: (oldStats.totalGames || 0) + 1,
    totalCoins: (oldStats.totalCoins || 0) + coins
  }
  wx.setStorageSync('stats', newStats)
  wx.setStorageSync('highScore', newStats.highScore)

  // 把本局金币加到总金币余额（用于商店兑换）
  var totalCoins = wx.getStorageSync('totalCoins') || 0
  totalCoins += coins
  wx.setStorageSync('totalCoins', totalCoins)

  wx.vibrateShort({ type: 'medium' })

  // 回调通知主控制器
  if (onGameOverCallback) {
    onGameOverCallback({ score: score, coins: coins, distance: distance, bestScore: bestScore })
  }
}

// ===== 绘制函数 =====

function drawHUD() {
  // 半透明背景条（加高一点，放两行）
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.fillRect(0, 0, W, 50)

  // 第一行：生命值（左上角）
  ctx.font = 'bold 13px Arial'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  for (var i = 0; i < 3; i++) {
    if (i < lives) {
      ctx.fillStyle = '#EF4444'  // 红心：有命
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'  // 灰心：已失去
    }
    ctx.fillText('\u2764', 10 + i * 22, 15)  // ❤ 字符
  }
  // 超过3条命时显示 +N
  if (lives > 3) {
    ctx.fillStyle = '#EF4444'
    ctx.font = 'bold 12px Arial'
    ctx.fillText('+' + (lives - 3), 10 + 3 * 22, 15)
  }

  // 第一行：分数（右上偏左）
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 13px Arial'
  ctx.textAlign = 'right'
  ctx.fillText('分数: ' + score, W - 70, 15)

  // 结束游戏按钮（右上角）
  var endBtnX = W - 52
  var endBtnY = 8
  var endBtnW = 44
  var endBtnH = 22
  ctx.fillStyle = 'rgba(239, 68, 68, 0.85)'
  roundRect(endBtnX, endBtnY, endBtnW, endBtnH, 4)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 10px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('结束', endBtnX + endBtnW / 2, endBtnY + endBtnH / 2 + 1)

  // 第二行：金币+进度（左）、距离（右）
  ctx.fillStyle = '#FCD34D'
  ctx.font = 'bold 13px Arial'
  ctx.textAlign = 'left'
  ctx.fillText('金币: ' + coins + ' (' + lifeCoins + '/20)', 10, 38)
  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'right'
  ctx.fillText('距离: ' + distance + 'm', W - 12, 38)

  // 加命提示闪烁
  if (bonusLifeFlash > 0) {
    bonusLifeFlash--
    if (Math.floor(bonusLifeFlash / 5) % 2 === 0) {
      ctx.fillStyle = '#EF4444'
      ctx.font = 'bold 16px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('+1 命！', W / 2, 65)
    }
  }
}

function drawPlayer() {
  // 无敌时间内角色闪烁（每隔6帧显示/隐藏）
  if (invincibleTimer > 0 && Math.floor(frameCount / 6) % 2 === 1) return

  var x = player.x, y = player.y, w = player.width, h = player.height
  // 阴影
  ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
  ctx.beginPath()
  ctx.ellipse(x + w / 2, groundY + 2, w * 0.6, 5, 0, 0, Math.PI * 2)
  ctx.fill()
  // 身体
  ctx.fillStyle = '#3B82F6'
  roundRect(x, y, w, h, 6)
  ctx.fill()
  // 高光
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
  roundRect(x + 3, y + 3, w * 0.3, h - 6, 4)
  ctx.fill()
  // 眼睛
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(x + w * 0.68, y + h * 0.3, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1F2937'
  ctx.beginPath()
  ctx.arc(x + w * 0.72, y + h * 0.3, 2, 0, Math.PI * 2)
  ctx.fill()
  // 嘴巴
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 2
  ctx.beginPath()
  if (player.isJumping) {
    ctx.arc(x + w * 0.68, y + h * 0.6, 3, 0, Math.PI * 2)
  } else {
    ctx.moveTo(x + w * 0.55, y + h * 0.62)
    ctx.lineTo(x + w * 0.85, y + h * 0.62)
  }
  ctx.stroke()
}

function drawObstacle(o) {
  ctx.fillStyle = o.color || '#EF4444'
  roundRect(o.x, o.y, o.width, o.height, 4)
  ctx.fill()

  // 不同类型障碍物的特色绘制
  if (o.type === 'ground_low') {
    // 矮障碍：白色高光条
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.fillRect(o.x + 3, o.y + 3, 4, o.height - 6)
    // 底部暗色阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'
    ctx.fillRect(o.x + 2, o.y + o.height - 4, o.width - 4, 3)
  } else if (o.type === 'ground_high') {
    // 高障碍：侧面刺状装饰（更危险的感觉）
    ctx.fillStyle = o.detailColor || '#DC2626'
    // 左侧刺
    roundRect(o.x - 5, o.y + o.height * 0.25, 5, o.height * 0.2, 2)
    ctx.fill()
    roundRect(o.x - 5, o.y + o.height * 0.55, 5, o.height * 0.15, 2)
    ctx.fill()
    // 右侧刺
    roundRect(o.x + o.width, o.y + o.height * 0.35, 5, o.height * 0.2, 2)
    ctx.fill()
    roundRect(o.x + o.width, o.y + o.height * 0.6, 5, o.height * 0.15, 2)
    ctx.fill()
    // 顶部高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
    ctx.fillRect(o.x + 3, o.y + 3, o.width - 6, 4)
  } else if (o.type === 'air') {
    // 空中障碍：悬浮感，绘制底部阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)'
    ctx.beginPath()
    ctx.ellipse(o.x + o.width / 2, groundY + 4, o.width * 0.5, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    // 主体高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
    ctx.fillRect(o.x + 3, o.y + 2, o.width - 6, 3)
    // 中心警示标志
    ctx.fillStyle = '#92400E'
    ctx.font = 'bold 12px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('!', o.x + o.width / 2, o.y + o.height / 2 + 1)
  } else if (o.type === 'wide') {
    // 宽障碍：横向条纹装饰
    ctx.fillStyle = o.detailColor || '#059669'
    var stripeCount = Math.floor(o.width / 12)
    for (var s = 0; s < stripeCount; s++) {
      var sx = o.x + 6 + s * 12
      ctx.fillRect(sx, o.y + 4, 4, o.height - 8)
    }
    // 顶部和底部边框
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
    ctx.fillRect(o.x + 2, o.y + 2, o.width - 4, 2)
    ctx.fillRect(o.x + 2, o.y + o.height - 4, o.width - 4, 2)
  }
}

function drawCoin(c) {
  var cx = c.x + c.width / 2, cy = c.y + c.height / 2, r = c.width / 2
  ctx.fillStyle = '#F59E0B'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#FCD34D'
  ctx.beginPath()
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#92400E'
  ctx.font = 'bold 14px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('$', cx, cy + 1)
}

function drawGround() {
  ctx.fillStyle = '#9CA3AF'
  ctx.fillRect(0, groundY, W, H - groundY)
  ctx.strokeStyle = '#6B7280'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, groundY)
  ctx.lineTo(W, groundY)
  ctx.stroke()
  ctx.strokeStyle = '#6B7280'
  ctx.lineWidth = 1
  var segWidth = 40
  var offset = (frameCount * speed) % segWidth
  for (var x = -offset; x < W; x += segWidth) {
    ctx.beginPath()
    ctx.moveTo(x, groundY + 16)
    ctx.lineTo(x + segWidth / 2, groundY + 16)
    ctx.stroke()
  }
  for (var x = -offset * 1.5; x < W; x += segWidth * 1.5) {
    ctx.beginPath()
    ctx.moveTo(x, groundY + 34)
    ctx.lineTo(x + segWidth * 0.6, groundY + 34)
    ctx.stroke()
  }
}

function drawBackground() {
  var grad = ctx.createLinearGradient(0, 0, 0, groundY)
  grad.addColorStop(0, '#87CEEB')
  grad.addColorStop(1, '#E0F7FA')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, groundY)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  var drift = (frameCount * 0.3) % (W + 120)
  drawCloud(W - drift, 70)
  drawCloud(W - drift + 220, 140)
  drawCloud(W - drift + 440, 95)
}

function drawCloud(x, y) {
  if (x < -60 || x > W + 60) return
  ctx.beginPath()
  ctx.arc(x, y, 16, 0, Math.PI * 2)
  ctx.arc(x + 16, y - 10, 20, 0, Math.PI * 2)
  ctx.arc(x + 36, y, 16, 0, Math.PI * 2)
  ctx.arc(x + 18, y + 6, 14, 0, Math.PI * 2)
  ctx.fill()
}

// ===== 物理更新 =====

function updatePlayer() {
  player.velocityY += GRAVITY
  player.y += player.velocityY
  if (player.y >= groundY - player.height) {
    player.y = groundY - player.height
    player.velocityY = 0
    player.isJumping = false
  }
}

function updateObstacles() {
  for (var i = obstacles.length - 1; i >= 0; i--) {
    obstacles[i].x -= speed
    if (obstacles[i].x + obstacles[i].width < 0) { obstacles.splice(i, 1) }
  }
}

function updateCoins() {
  for (var i = coins_arr.length - 1; i >= 0; i--) {
    coins_arr[i].x -= speed
    if (coins_arr[i].x + coins_arr[i].width < 0) { coins_arr.splice(i, 1) }
  }
}

// ===== 碰撞检测 =====

function checkCollision(p, o) {
  return p.x < o.x + o.width && p.x + p.width > o.x && p.y < o.y + o.height && p.y + p.height > o.y
}

function checkCoinCollision(p, c) {
  return p.x < c.x + c.width && p.x + p.width > c.x && p.y < c.y + c.height && p.y + p.height > c.y
}

// ===== 生成 =====

// 随机数生成器（带种子，确保每局障碍物序列不同但局内一致）
var obstacleSeed = 0
function seededRandom() {
  obstacleSeed = (obstacleSeed * 9301 + 49297) % 233280
  return obstacleSeed / 233280
}
function randomRange(min, max) {
  return min + seededRandom() * (max - min)
}
function randomInt(min, max) {
  return Math.floor(randomRange(min, max))
}

function spawnObstacle() {
  // 4种障碍物类型，按概率分布
  // 0: ground_low  地面矮障碍（35%）- 容易跳
  // 1: ground_high 地面高障碍（25%）- 需要提前跳
  // 2: air         空中障碍（25%）- 需要从下方穿过
  // 3: wide        宽障碍（15%）- 需要精准长跳
  var r = seededRandom()
  var type
  if (r < 0.35) type = 'ground_low'
  else if (r < 0.60) type = 'ground_high'
  else if (r < 0.85) type = 'air'
  else type = 'wide'

  var o = { x: W, type: type }

  if (type === 'ground_low') {
    o.width = randomInt(22, 38)
    o.height = randomInt(25, 35)
    o.y = groundY - o.height
    o.color = '#EF4444'
    o.detailColor = '#DC2626'
  } else if (type === 'ground_high') {
    o.width = randomInt(14, 22)
    o.height = randomInt(48, 65)
    o.y = groundY - o.height
    o.color = '#7C3AED'
    o.detailColor = '#6D28D9'
  } else if (type === 'air') {
    // 空中障碍：悬浮在空中，玩家需要从下方穿过
    o.width = randomInt(28, 42)
    o.height = randomInt(18, 26)
    // y坐标在 groundY-95 到 groundY-140 之间（玩家跳跃高度约80-120）
    o.y = groundY - randomInt(95, 140)
    o.color = '#F59E0B'
    o.detailColor = '#D97706'
  } else if (type === 'wide') {
    o.width = randomInt(60, 100)
    o.height = randomInt(22, 32)
    o.y = groundY - o.height
    o.color = '#10B981'
    o.detailColor = '#059669'
  }

  obstacles.push(o)
}

function spawnCoin() {
  var size = 20
  var inAir = Math.random() > 0.4
  var y = inAir ? (groundY - 95 - Math.random() * 40) : (groundY - size - 5)
  coins_arr.push({ x: W, y: y, width: size, height: size })
}

// ===== 工具 =====

function roundRect(x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function getCurrentTime() {
  var d = new Date()
  var pad = function (n) { return n < 10 ? '0' + n : '' + n }
  return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

// 绘制静态画面（开始界面背景）
function drawStatic() {
  drawBackground()
  drawGround()
  drawPlayer()
}

// 获取当前状态
function getState() {
  return { score: score, coins: coins, distance: distance, isPlaying: isPlaying, isGameOver: isGameOver, bestScore: bestScore, lives: lives, lifeCoins: lifeCoins }
}

// 检测是否点击了结束按钮
function isEndButtonClicked(x, y) {
  var endBtnX = W - 52
  var endBtnY = 8
  var endBtnW = 44
  var endBtnH = 22
  return x >= endBtnX && x <= endBtnX + endBtnW && y >= endBtnY && y <= endBtnY + endBtnH
}

// 主动结束游戏
function endGame() {
  if (!isPlaying || isGameOver) return
  doGameOver()
}

module.exports = {
  init: init,
  startGame: startGame,
  jump: jump,
  endGame: endGame,
  isEndButtonClicked: isEndButtonClicked,
  drawStatic: drawStatic,
  getState: getState,
  setOnGameOver: function (cb) { onGameOverCallback = cb }
}