"""
Django 项目包初始化文件
使用 PyMySQL 替代 mysqlclient 作为 MySQL 驱动
避免在 Windows 上编译 mysqlclient 时需要 C++ Build Tools 的问题
"""
import pymysql

# 将 PyMySQL 注册为 MySQLdb，Django 会自动使用它
pymysql.install_as_MySQLdb()
