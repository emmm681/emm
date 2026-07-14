"""
项目根URL配置
将game应用的URL路由包含进来
"""
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    # Django后台管理路由
    path('admin/', admin.site.urls),
    # 游戏应用API路由，所有游戏相关接口以 api/ 为前缀
    path('api/', include('game.urls')),
]
