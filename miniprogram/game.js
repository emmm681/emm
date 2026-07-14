// game.js - 跑酷大冒险小游戏入口
// 微信小游戏的入口文件，负责初始化 Canvas 和启动主控制器

const mainModule = require('./js/main')

// 获取全局唯一的 canvas
const canvas = wx.createCanvas()
const ctx = canvas.getContext('2d')

// 获取屏幕尺寸
const sysInfo = wx.getSystemInfoSync()
const screenWidth = sysInfo.screenWidth
const screenHeight = sysInfo.screenHeight

// 设置画布尺寸为逻辑像素（不使用 dpr 缩放，保证触摸坐标与绘制坐标一致）
canvas.width = screenWidth
canvas.height = screenHeight

// 初始化并启动主控制器
mainModule.init(ctx, canvas, screenWidth, screenHeight)

// 在 canvas 上监听触摸事件（最可靠的方式）
canvas.addEventListener('touchstart', function (e) {
  e.preventDefault()
  if (e.touches && e.touches.length > 0) {
    mainModule.onTouch(e.touches[0].clientX, e.touches[0].clientY)
  }
})
canvas.addEventListener('touchend', function (e) {
  e.preventDefault()
})
canvas.addEventListener('touchmove', function (e) {
  e.preventDefault()
})