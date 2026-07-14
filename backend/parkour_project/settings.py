"""
Django项目配置文件 - 微信跑酷小游戏后端
包含数据库配置、应用注册、跨域设置、REST框架配置等
"""
from pathlib import Path

# 项目基础目录
BASE_DIR = Path(__file__).resolve().parent.parent

# 安全密钥（生产环境中应使用环境变量来配置）
SECRET_KEY = 'django-insecure-parkour-game-secret-key-change-in-production'

# 调试模式（生产环境设为False）
DEBUG = True

# 允许访问的主机（开发环境允许所有，生产环境需指定具体域名）
ALLOWED_HOSTS = ['*']

# ============================================================
# 已安装的应用列表
# ============================================================
INSTALLED_APPS = [
    'django.contrib.admin',          # Django后台管理
    'django.contrib.auth',           # 认证系统
    'django.contrib.contenttypes',   # 内容类型框架
    'django.contrib.sessions',       # 会话管理
    'django.contrib.messages',       # 消息框架
    'django.contrib.staticfiles',    # 静态文件管理
    # 第三方应用
    'rest_framework',                # Django REST Framework
    'corsheaders',                   # 跨域请求支持
    # 本项目应用
    'game',                          # 跑酷游戏应用
]

# ============================================================
# 中间件配置
# ============================================================
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',          # 跨域中间件（需放在CommonMiddleware之前）
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

# 根URL配置
ROOT_URLCONF = 'parkour_project.urls'

# ============================================================
# 模板配置
# ============================================================
TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# WSGI应用路径
WSGI_APPLICATION = 'parkour_project.wsgi.application'

# ============================================================
# 数据库配置 - MySQL
# ============================================================
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.mysql',   # 数据库引擎
        'NAME': 'parkour_game',                  # 数据库名称
        'USER': 'root',                          # 数据库用户名
        'PASSWORD': 'Hzy312010',                # 数据库密码
        'HOST': 'localhost',                     # 数据库主机地址
        'PORT': '3306',                          # 数据库端口
        # MySQL连接选项，设置字符集为utf8mb4
        'OPTIONS': {
            'charset': 'utf8mb4',
        },
    }
}

# ============================================================
# 密码验证规则
# ============================================================
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# ============================================================
# 国际化配置
# ============================================================
LANGUAGE_CODE = 'zh-hans'      # 简体中文
TIME_ZONE = 'Asia/Shanghai'    # 中国时区
USE_I18N = True                # 启用国际化
USE_TZ = True                  # 启用时区支持

# 静态文件URL
STATIC_URL = 'static/'

# 默认主键字段类型
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ============================================================
# 跨域配置 (CORS)
# ============================================================
CORS_ALLOW_ALL_ORIGINS = True  # 允许所有来源的跨域请求（开发环境使用，生产环境需限制）

# ============================================================
# Django REST Framework 配置
# ============================================================
REST_FRAMEWORK = {
    # 默认权限类：允许所有访问（开发环境使用，生产环境需配置认证）
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
    # 默认渲染类
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    # 默认解析类
    'DEFAULT_PARSER_CLASSES': [
        'rest_framework.parsers.JSONParser',
    ],
}

# ============================================================
# 微信小程序配置
# ============================================================
# 微信小程序的AppID和AppSecret（请在微信公众平台获取，此处为示例值）
WECHAT_APPID = 'wx936ea6c115568489'
WECHAT_SECRET ='105ed2cc9e9871978dca9752abd0b0ed'
