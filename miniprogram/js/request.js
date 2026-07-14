// js/request.js - 小游戏网络请求封装
var BASE_URL = 'http://127.0.0.1:8000/api'

function get(url, data) {
  return new Promise(function (resolve, reject) {
    var openid = wx.getStorageSync('openid') || ''
    wx.request({
      url: BASE_URL + url,
      method: 'GET',
      header: {
        'content-type': 'application/json',
        'X-Openid': openid
      },
      data: data || {},
      success: function (res) {
        if (res.statusCode === 200) {
          resolve(res.data)
        } else {
          reject(res)
        }
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

function post(url, data) {
  return new Promise(function (resolve, reject) {
    var openid = wx.getStorageSync('openid') || ''
    wx.request({
      url: BASE_URL + url,
      method: 'POST',
      header: {
        'content-type': 'application/json',
        'X-Openid': openid
      },
      data: data || {},
      success: function (res) {
        if (res.statusCode === 200) {
          resolve(res.data)
        } else {
          reject(res)
        }
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

module.exports = { get: get, post: post, BASE_URL: BASE_URL }