"""
游戏应用URL路由配置
定义游戏相关的API接口路由
"""
from django.urls import path
from . import views

urlpatterns = [
    # 微信登录接口
    # POST /api/login/
    path('login/', views.login_view, name='login'),

    # 分数接口（同一URL根据HTTP方法区分功能）
    # POST /api/scores/  - 提交分数记录
    # GET  /api/scores/  - 获取我的分数记录
    path('scores/', views.scores_view, name='scores'),

    # 排行榜接口
    # GET /api/ranking/
    path('ranking/', views.ranking_view, name='ranking'),
]
