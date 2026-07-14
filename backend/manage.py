#!/usr/bin/env python
"""Django的命令行管理工具，用于执行各种管理任务"""
import os
import sys


def main():
    """运行管理命令的入口函数"""
    # 设置Django的配置文件路径
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'parkour_project.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "无法导入Django，请确认Django已安装并且已激活虚拟环境。"
            "你是在虚拟环境中运行了这个脚本吗？"
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()
