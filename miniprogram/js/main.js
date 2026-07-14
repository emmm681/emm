// js/main.js - 跑酷大冒险主控制器
// 管理游戏状态机，绘制 UI 界面，处理触摸事件

var runner = require('./runner')
var request = require('./request')

// ===== 全局变量 =====
var ctx = null
var canvas = null
var W = 0
var H = 0

// 状态: 'login' | 'menu' | 'playing' | 'gameover' | 'ranking' | 'profile' | 'shop'
var state = 'login'
var loginLoading = false
var loginError = ''
var playerInfo = null  // 登录后保存的玩家信息

// 排行榜数据
var rankingData = []
var rankingLoading = false

// ===== 初始化（由 game.js 调用） =====
function init(context, canvasNode, w, h) {
  ctx = context
  canvas = canvasNode
  W = w
  H = h

  // 初始化跑酷引擎
  runner.init(ctx, canvas, W, H)
  runner.setOnGameOver(function (result) {
    state = 'gameover'
    submitScore(result)
    drawFrame()
  })

  // 检查是否已登录
  var openid = wx.getStorageSync('openid')
  if (openid) {
    state = 'menu'
    console.log('[main] 已登录，openid:', openid)
  } else {
    state = 'login'
    console.log('[main] 未登录，显示登录界面')
  }

  // 绘制初始界面
  drawFrame()
}

// ===== 触摸处理（由 game.js 调用） =====
function onTouch(x, y) {
  if (state === 'login') {
    handleLoginTouch(x, y)
  } else if (state === 'menu') {
    handleMenuTouch(x, y)
  } else if (state === 'playing') {
    // 检测是否点击了结束游戏按钮
    if (runner.isEndButtonClicked(x, y)) {
      runner.endGame()
    } else {
      runner.jump()
    }
  } else if (state === 'gameover') {
    handleGameOverTouch(x, y)
  } else if (state === 'ranking') {
    handleRankingTouch(x, y)
  } else if (state === 'profile') {
    handleProfileTouch(x, y)
  } else if (state === 'shop') {
    handleShopTouch(x, y)
  }
}

// ===== 每帧绘制 =====
function drawFrame() {
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)

  if (state === 'login') {
    drawLoginPage()
  } else if (state === 'menu') {
    drawMenu()
  } else if (state === 'playing') {
    // 游戏中由 runner 的 gameLoop 驱动绘制
  } else if (state === 'gameover') {
    runner.drawStatic()
    drawGameOverPanel()
  } else if (state === 'ranking') {
    drawRankingPage()
  } else if (state === 'profile') {
    drawProfilePage()
  } else if (state === 'shop') {
    drawShopPage()
  }
}

// ===== 登录界面 =====
function drawLoginPage() {
  // 渐变背景
  var grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, '#1E3A5F')
  grad.addColorStop(1, '#2563EB')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // 装饰性圆形
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.beginPath()
  ctx.arc(W * 0.8, H * 0.15, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(W * 0.2, H * 0.85, 80, 0, Math.PI * 2)
  ctx.fill()

  // 游戏图标/标题
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 36px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('跑酷大冒险', W / 2, H * 0.25)

  // 副标题
  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.font = '14px Arial'
  ctx.fillText('微信登录后同步成绩到云端', W / 2, H * 0.33)

  if (loginLoading) {
    // 加载中
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '16px Arial'
    ctx.fillText('登录中...', W / 2, H * 0.5)
    return
  }

  if (loginError) {
    // 错误提示
    ctx.fillStyle = '#FCA5A5'
    ctx.font = '13px Arial'
    ctx.fillText(loginError, W / 2, H * 0.43)
  }

  // 微信登录按钮
  var btnW = 220, btnH = 50
  var btnX = (W - btnW) / 2, btnY = H * 0.5 - btnH / 2
  ctx.fillStyle = '#07C160'
  roundRect(btnX, btnY, btnW, btnH, btnH / 2)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 18px Arial'
  ctx.fillText('微信一键登录', W / 2, H * 0.5)

  // 游客登录按钮
  var btnY2 = H * 0.5 + 65
  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
  ctx.lineWidth = 1.5
  roundRect(btnX, btnY2 - btnH / 2, btnW, btnH, btnH / 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.8)'
  ctx.font = '16px Arial'
  ctx.fillText('游客模式（离线体验）', W / 2, btnY2)

  // 底部说明
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  ctx.font = '11px Arial'
  ctx.fillText('登录后可同步成绩、查看排行榜', W / 2, H * 0.82)
}

function handleLoginTouch(x, y) {
  if (loginLoading) return

  var btnW = 220, btnH = 50
  var btnX = (W - btnW) / 2
  var btnY = H * 0.5 - btnH / 2
  var btnY2 = H * 0.5 + 65 - btnH / 2

  // 点击了微信登录按钮
  if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
    doWechatLogin()
  }
  // 点击了游客模式按钮
  else if (x >= btnX && x <= btnX + btnW && y >= btnY2 && y <= btnY2 + btnH) {
    doGuestLogin()
  }
}

function doWechatLogin() {
  loginLoading = true
  loginError = ''
  drawFrame()

  wx.login({
    success: function (res) {
      if (res.code) {
        console.log('[main] wx.login 成功, code:', res.code)
        // 发送 code 到后端换取 openid
        request.post('/login/', { code: res.code }).then(function (data) {
          console.log('[main] 登录成功', data)
          loginLoading = false
          wx.setStorageSync('openid', data.token)
          if (data.player && data.player.nickname) {
            wx.setStorageSync('nickname', data.player.nickname)
          }
          playerInfo = data.player
          state = 'menu'
          drawFrame()
        }).catch(function (err) {
          console.error('[main] 登录请求失败:', err)
          // 后端不可用时，生成临时 openid 用于本地测试
          loginLoading = false
          loginError = '无法连接服务器，使用本地模式'
          drawFrame()
          // 延迟 2 秒后自动用游客模式进入
          setTimeout(function () {
            doGuestLogin()
          }, 2000)
        })
      } else {
        loginLoading = false
        loginError = '获取登录凭证失败，请重试'
        drawFrame()
      }
    },
    fail: function (err) {
      console.error('[main] wx.login 失败:', err)
      loginLoading = false
      loginError = '微信登录失败，请使用游客模式'
      drawFrame()
    }
  })
}

function doGuestLogin() {
  // 游客模式：生成临时 openid 用于本地测试
  var guestOpenid = 'guest_' + Date.now()
  wx.setStorageSync('openid', guestOpenid)
  wx.setStorageSync('nickname', '游客')
  console.log('[main] 游客登录, openid:', guestOpenid)
  state = 'menu'
  drawFrame()
}

// ===== 菜单界面 =====
function drawMenu() {
  // 绘制背景（复用 runner 的背景绘制）
  runner.drawStatic()

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
  ctx.fillRect(0, 0, W, H)

  // 标题
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 32px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('跑酷大冒险', W / 2, H * 0.15)

  // 玩家登录ID
  var openid = wx.getStorageSync('openid') || '未知'
  // 截取ID后6位显示
  var shortId = openid.length > 6 ? '...' + openid.slice(-6) : openid
  ctx.fillStyle = '#93C5FD'
  ctx.font = '13px Arial'
  ctx.fillText('欢迎, ' + shortId, W / 2, H * 0.21)

  // 最高分
  var best = runner.getState().bestScore
  ctx.font = '16px Arial'
  ctx.fillStyle = '#FCD34D'
  ctx.fillText('最高分: ' + best, W / 2, H * 0.26)

  // 总金币余额
  var totalCoins = wx.getStorageSync('totalCoins') || 0
  ctx.font = '14px Arial'
  ctx.fillStyle = '#FCD34D'
  ctx.fillText('总金币: ' + totalCoins, W / 2, H * 0.32)

  // 开始游戏按钮
  drawButton(W / 2, H * 0.40, 200, 44, '开始游戏', '#3B82F6')

  // 排行榜按钮
  drawButton(W / 2, H * 0.50, 200, 44, '排行榜', '#8B5CF6')

  // 金币商店按钮
  drawButton(W / 2, H * 0.60, 200, 44, '金币商店', '#F59E0B')

  // 个人中心按钮
  drawButton(W / 2, H * 0.70, 200, 44, '我的成绩', '#10B981')
}

function handleMenuTouch(x, y) {
  if (isInButton(x, y, W / 2, H * 0.40, 200, 44)) {
    state = 'playing'
    runner.startGame()
  } else if (isInButton(x, y, W / 2, H * 0.50, 200, 44)) {
    state = 'ranking'
    fetchRanking()
    drawFrame()
  } else if (isInButton(x, y, W / 2, H * 0.60, 200, 44)) {
    state = 'shop'
    drawFrame()
  } else if (isInButton(x, y, W / 2, H * 0.70, 200, 44)) {
    state = 'profile'
    drawFrame()
  }
}

// ===== 游戏结束界面 =====
function drawGameOverPanel() {
  // 遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(0, 0, W, H)

  // 面板背景
  var panelW = 280
  var panelH = 300
  var panelX = (W - panelW) / 2
  var panelY = (H - panelH) / 2
  ctx.fillStyle = '#FFFFFF'
  roundRect(panelX, panelY, panelW, panelH, 16)
  ctx.fill()

  // 标题
  ctx.fillStyle = '#1F2937'
  ctx.font = 'bold 24px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('游戏结束', W / 2, panelY + 40)

  // 分数信息
  var s = runner.getState()
  ctx.font = '16px Arial'
  ctx.fillStyle = '#6B7280'
  ctx.fillText('分数: ' + s.score, W / 2, panelY + 85)
  ctx.fillText('金币: ' + s.coins, W / 2, panelY + 115)
  ctx.fillText('距离: ' + s.distance + 'm', W / 2, panelY + 145)

  // 最高分
  ctx.fillStyle = '#F59E0B'
  ctx.font = 'bold 16px Arial'
  ctx.fillText('最高分: ' + s.bestScore, W / 2, panelY + 185)

  // 再来一局按钮
  drawButton(W / 2, panelY + 225, 200, 40, '再来一局', '#3B82F6')

  // 返回菜单按钮
  drawButton(W / 2, panelY + 275, 200, 40, '返回菜单', '#6B7280')
}

function handleGameOverTouch(x, y) {
  var panelH = 300
  var panelY = (H - panelH) / 2
  if (isInButton(x, y, W / 2, panelY + 225, 200, 40)) {
    state = 'playing'
    runner.startGame()
  } else if (isInButton(x, y, W / 2, panelY + 275, 200, 40)) {
    // 点击返回菜单按钮
    state = 'menu'
    drawFrame()
  } else if (y < panelY) {
    // 点击面板上方返回菜单
    state = 'menu'
    drawFrame()
  }
}

// ===== 排行榜界面 =====
function drawRankingPage() {
  // 背景
  ctx.fillStyle = '#F1F5F9'
  ctx.fillRect(0, 0, W, H)

  // 标题栏
  ctx.fillStyle = '#1E293B'
  ctx.fillRect(0, 0, W, 50)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 18px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('排行榜', W / 2, 25)

  // 返回按钮
  ctx.fillStyle = '#93C5FD'
  ctx.font = '14px Arial'
  ctx.textAlign = 'left'
  ctx.fillText('< 返回', 12, 25)

  if (rankingLoading) {
    ctx.fillStyle = '#94A3B8'
    ctx.font = '14px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('加载中...', W / 2, H / 2)
    return
  }

  if (rankingData.length === 0) {
    ctx.fillStyle = '#94A3B8'
    ctx.font = '14px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('暂无排行数据', W / 2, H / 2)
    ctx.fillText('快去玩一局吧！', W / 2, H / 2 + 25)
    return
  }

  // 绘制排行列表
  var startY = 65
  var itemH = 50
  var count = Math.min(rankingData.length, 10)
  for (var i = 0; i < count; i++) {
    var item = rankingData[i]
    var y = startY + i * itemH

    // 背景条
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#F8FAFC'
    ctx.fillRect(10, y, W - 20, itemH - 4)

    // 排名
    ctx.font = 'bold 18px Arial'
    ctx.textAlign = 'center'
    if (i === 0) { ctx.fillStyle = '#F59E0B' }
    else if (i === 1) { ctx.fillStyle = '#9CA3AF' }
    else if (i === 2) { ctx.fillStyle = '#CD7F32' }
    else { ctx.fillStyle = '#6B7280' }
    ctx.fillText('' + (i + 1), 35, y + itemH / 2 - 2)

    // 昵称
    ctx.fillStyle = '#1F2937'
    ctx.font = '14px Arial'
    ctx.textAlign = 'left'
    ctx.fillText(item.nickname || '匿名玩家', 60, y + itemH / 2 - 2)

    // 分数
    ctx.fillStyle = '#3B82F6'
    ctx.font = 'bold 16px Arial'
    ctx.textAlign = 'right'
    ctx.fillText('' + item.score, W - 25, y + itemH / 2 - 2)
  }
}

function handleRankingTouch(x, y) {
  // 返回按钮区域
  if (y < 50 && x < 80) {
    state = 'menu'
    drawFrame()
  }
}

function fetchRanking() {
  rankingLoading = true
  rankingData = []
  request.get('/ranking/').then(function (res) {
    rankingData = res.ranking || []
    rankingLoading = false
    drawFrame()
  }).catch(function () {
    rankingLoading = false
    // 离线时使用本地数据
    var history = wx.getStorageSync('historyList') || []
    rankingData = history.map(function (item) {
      return { nickname: '我', score: item.score, coins: item.coins }
    })
    drawFrame()
  })
}

// ===== 个人中心界面 =====
function drawProfilePage() {
  // 背景
  ctx.fillStyle = '#F1F5F9'
  ctx.fillRect(0, 0, W, H)

  // 标题栏
  ctx.fillStyle = '#1E293B'
  ctx.fillRect(0, 0, W, 50)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 18px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('我的成绩', W / 2, 25)

  // 返回按钮
  ctx.fillStyle = '#93C5FD'
  ctx.font = '14px Arial'
  ctx.textAlign = 'left'
  ctx.fillText('< 返回', 12, 25)

  // 统计数据
  var stats = wx.getStorageSync('stats') || { highScore: 0, totalGames: 0, totalCoins: 0 }
  var statY = 75
  var statW = (W - 40) / 3

  // 三个统计卡片
  drawStatCard(15, statY, statW, 80, '最高分', stats.highScore || 0, '#3B82F6')
  drawStatCard(15 + statW + 5, statY, statW, 80, '总场次', stats.totalGames || 0, '#8B5CF6')
  drawStatCard(15 + (statW + 5) * 2, statY, statW, 80, '总金币', stats.totalCoins || 0, '#F59E0B')

  // 历史记录标题
  ctx.fillStyle = '#1F2937'
  ctx.font = 'bold 16px Arial'
  ctx.textAlign = 'left'
  ctx.fillText('历史记录', 15, statY + 105)

  // 历史记录列表
  var history = wx.getStorageSync('historyList') || []
  if (history.length === 0) {
    ctx.fillStyle = '#94A3B8'
    ctx.font = '14px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('暂无记录，快去玩一局吧！', W / 2, statY + 155)
    return
  }

  var startY = statY + 125
  var count = Math.min(history.length, 8)
  for (var i = 0; i < count; i++) {
    var item = history[i]
    var y = startY + i * 45

    // 背景条
    ctx.fillStyle = '#FFFFFF'
    roundRect(15, y, W - 30, 40, 8)
    ctx.fill()

    // 分数
    ctx.fillStyle = '#1F2937'
    ctx.font = 'bold 15px Arial'
    ctx.textAlign = 'left'
    ctx.fillText('' + item.score + ' 分', 28, y + 15)

    // 金币和距离
    ctx.fillStyle = '#6B7280'
    ctx.font = '12px Arial'
    ctx.fillText('金币 ' + item.coins + '  距离 ' + item.distance + 'm', 28, y + 32)

    // 时间
    ctx.fillStyle = '#94A3B8'
    ctx.font = '11px Arial'
    ctx.textAlign = 'right'
    ctx.fillText(item.time || '', W - 25, y + 22)
  }
}

function drawStatCard(x, y, w, h, label, value, color) {
  ctx.fillStyle = '#FFFFFF'
  roundRect(x, y, w, h, 10)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  roundRect(x, y, w, h, 10)
  ctx.stroke()
  // 标签
  ctx.fillStyle = '#94A3B8'
  ctx.font = '12px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(label, x + w / 2, y + 28)
  // 数值
  ctx.fillStyle = color
  ctx.font = 'bold 22px Arial'
  ctx.fillText('' + value, x + w / 2, y + 58)
}

function handleProfileTouch(x, y) {
  if (y < 50 && x < 80) {
    state = 'menu'
    drawFrame()
  }
}

// ===== 金币商店界面 =====
var shopMessage = ''
var shopMsgTimer = 0

function drawShopPage() {
  // 背景
  ctx.fillStyle = '#FFF7ED'
  ctx.fillRect(0, 0, W, H)

  // 标题栏
  ctx.fillStyle = '#1E293B'
  ctx.fillRect(0, 0, W, 50)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 18px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('金币商店', W / 2, 25)

  // 返回按钮
  ctx.fillStyle = '#93C5FD'
  ctx.font = '14px Arial'
  ctx.textAlign = 'left'
  ctx.fillText('< 返回', 12, 25)

  // 总金币余额卡片
  var totalCoins = wx.getStorageSync('totalCoins') || 0
  ctx.fillStyle = '#FFFFFF'
  roundRect(15, 65, W - 30, 70, 12)
  ctx.fill()
  ctx.strokeStyle = '#F59E0B'
  ctx.lineWidth = 2
  roundRect(15, 65, W - 30, 70, 12)
  ctx.stroke()
  ctx.fillStyle = '#F59E0B'
  ctx.font = 'bold 28px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(totalCoins, W / 2, 100)
  ctx.fillStyle = '#94A3B8'
  ctx.font = '12px Arial'
  ctx.fillText('当前金币余额', W / 2, 125)

  // 说明
  ctx.fillStyle = '#6B7280'
  ctx.font = '13px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('每局游戏结束后，收集的金币会存入这里', W / 2, 155)

  // 商品列表标题
  ctx.fillStyle = '#1F2937'
  ctx.font = 'bold 16px Arial'
  ctx.textAlign = 'left'
  ctx.fillText('可兑换', 15, 185)

  // 商品1：生命+1
  drawShopItem(15, 200, W - 30, 70, '生命 +1', '下一局开始时额外获得1条命', 50, '#EF4444')

  // 商品2：初始速度减慢
  drawShopItem(15, 280, W - 30, 70, '慢速起步', '下一局初始速度降低30%', 80, '#3B82F6')

  // 商品3：双倍金币
  drawShopItem(15, 360, W - 30, 70, '双倍金币', '下一局金币收集量翻倍（1局有效）', 100, '#8B5CF6')

  // 提示消息
  if (shopMsgTimer > 0) {
    shopMsgTimer--
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 16px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(shopMessage, W / 2, H / 2)
  }
}

function drawShopItem(x, y, w, h, title, desc, price, color) {
  ctx.fillStyle = '#FFFFFF'
  roundRect(x, y, w, h, 10)
  ctx.fill()
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 1
  roundRect(x, y, w, h, 10)
  ctx.stroke()

  // 图标圆点
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x + 25, y + h / 2, 14, 0, Math.PI * 2)
  ctx.fill()

  // 标题
  ctx.fillStyle = '#1F2937'
  ctx.font = 'bold 15px Arial'
  ctx.textAlign = 'left'
  ctx.fillText(title, x + 50, y + 22)

  // 描述
  ctx.fillStyle = '#6B7280'
  ctx.font = '11px Arial'
  ctx.fillText(desc, x + 50, y + 42)

  // 价格按钮
  var totalCoins = wx.getStorageSync('totalCoins') || 0
  var canBuy = totalCoins >= price
  ctx.fillStyle = canBuy ? color : '#9CA3AF'
  roundRect(x + w - 90, y + 15, 75, 36, 18)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 13px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(price + ' 币', x + w - 52, y + 36)
}

function handleShopTouch(x, y) {
  if (y < 50 && x < 80) {
    state = 'menu'
    drawFrame()
    return
  }
  if (shopMsgTimer > 0) return

  var totalCoins = wx.getStorageSync('totalCoins') || 0
  var itemH = 70

  // 商品1：生命+1（50金币）
  if (x >= 15 && x <= W - 15 && y >= 200 && y <= 200 + itemH) {
    if (totalCoins >= 50) {
      totalCoins -= 50
      wx.setStorageSync('totalCoins', totalCoins)
      // 保存购买的道具
      var buffs = wx.getStorageSync('buffs') || {}
      buffs.extraLife = (buffs.extraLife || 0) + 1
      wx.setStorageSync('buffs', buffs)
      showShopMessage('兑换成功！下一局 +1 命')
    } else {
      showShopMessage('金币不足！')
    }
    drawFrame()
    return
  }

  // 商品2：慢速起步（80金币）
  if (x >= 15 && x <= W - 15 && y >= 280 && y <= 280 + itemH) {
    if (totalCoins >= 80) {
      totalCoins -= 80
      wx.setStorageSync('totalCoins', totalCoins)
      var buffs = wx.getStorageSync('buffs') || {}
      buffs.slowStart = true
      wx.setStorageSync('buffs', buffs)
      showShopMessage('兑换成功！下一局慢速起步')
    } else {
      showShopMessage('金币不足！')
    }
    drawFrame()
    return
  }

  // 商品3：双倍金币（100金币）
  if (x >= 15 && x <= W - 15 && y >= 360 && y <= 360 + itemH) {
    if (totalCoins >= 100) {
      totalCoins -= 100
      wx.setStorageSync('totalCoins', totalCoins)
      var buffs = wx.getStorageSync('buffs') || {}
      buffs.doubleCoins = true
      wx.setStorageSync('buffs', buffs)
      showShopMessage('兑换成功！下一局双倍金币')
    } else {
      showShopMessage('金币不足！')
    }
    drawFrame()
  }
}

function showShopMessage(msg) {
  shopMessage = msg
  shopMsgTimer = 90  // 显示约1.5秒
}

// ===== 提交分数 =====
function submitScore(result) {
  var openid = wx.getStorageSync('openid') || ''
  if (!openid) {
    console.warn('[main] 跳过分数提交：未登录')
    return
  }
  request.post('/scores/', {
    score: result.score,
    coins: result.coins,
    distance: result.distance
  }).then(function (res) {
    console.log('[main] 分数提交成功', res)
  }).catch(function (err) {
    console.error('[main] 分数提交失败', err)
  })
}

// ===== UI 工具函数 =====

function drawButton(cx, cy, w, h, text, color) {
  // 按钮背景
  ctx.fillStyle = color
  roundRect(cx - w / 2, cy - h / 2, w, h, h / 2)
  ctx.fill()
  // 文字
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 18px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, cx, cy)
}

function isInButton(x, y, cx, cy, w, h) {
  return x >= cx - w / 2 && x <= cx + w / 2 && y >= cy - h / 2 && y <= cy + h / 2
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

module.exports = {
  init: init,
  onTouch: onTouch
}