"""
数据模型定义
定义玩家(Player)和分数记录(ScoreRecord)两个模型
"""
from django.db import models


class Player(models.Model):
    """
    玩家模型
    存储通过微信登录的玩家信息，每个微信用户对应一条记录
    """
    # 微信用户的唯一标识openid，设置为唯一键
    openid = models.CharField(
        max_length=64,
        unique=True,
        verbose_name='微信OpenID',
        help_text='微信用户的唯一标识'
    )
    # 玩家昵称
    nickname = models.CharField(
        max_length=100,
        default='',
        blank=True,
        verbose_name='昵称'
    )
    # 玩家头像URL
    avatar_url = models.CharField(
        max_length=500,
        default='',
        blank=True,
        verbose_name='头像URL'
    )
    # 记录创建时间
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间'
    )

    class Meta:
        db_table = 'players'          # 指定数据库表名
        verbose_name = '玩家'
        verbose_name_plural = '玩家'

    def __str__(self):
        return f'{self.nickname}({self.id})'


class ScoreRecord(models.Model):
    """
    分数记录模型
    存储玩家每次游戏结束后的成绩记录
    """
    # 关联的玩家，外键，玩家删除时级联删除其分数记录
    player = models.ForeignKey(
        Player,
        on_delete=models.CASCADE,
        related_name='score_records',
        verbose_name='玩家'
    )
    # 本次游戏得分
    score = models.IntegerField(
        default=0,
        verbose_name='得分'
    )
    # 本次跑酷距离（单位：米）
    distance = models.IntegerField(
        default=0,
        verbose_name='跑酷距离'
    )
    # 本次收集的金币数量
    coins = models.IntegerField(
        default=0,
        verbose_name='金币数'
    )
    # 记录创建时间
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name='创建时间'
    )

    class Meta:
        db_table = 'score_records'    # 指定数据库表名
        verbose_name = '分数记录'
        verbose_name_plural = '分数记录'
        # 按分数降序排列（排行榜默认排序）
        ordering = ['-score']

    def __str__(self):
        return f'{self.player.nickname} - {self.score}分'
