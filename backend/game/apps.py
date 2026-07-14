"""
游戏应用的配置文件
"""
from django.apps import AppConfig


class GameConfig(AppConfig):
    """游戏应用配置类"""
    # 默认自动字段类型
    default_auto_field = 'django.db.models.BigAutoField'
    # 应用名称
    name = 'game'
    # 应用的中文显示名称
    verbose_name = '跑酷游戏'
