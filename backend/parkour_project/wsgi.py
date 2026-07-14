"""
WSGI配置文件，用于部署到生产服务器（如uWSGI、Gunicorn等）
"""
import os

from django.core.wsgi import get_wsgi_application

# 设置Django配置模块
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'parkour_project.settings')

# 获取WSGI应用对象
application = get_wsgi_application()
