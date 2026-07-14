"""
DRF序列化器
将模型数据序列化为JSON格式，并对输入数据进行验证
"""
from rest_framework import serializers
from .models import Player, ScoreRecord


class PlayerSerializer(serializers.ModelSerializer):
    """
    玩家信息序列化器
    用于序列化玩家信息，返回给前端
    """
    class Meta:
        model = Player
        fields = ['id', 'openid', 'nickname', 'avatar_url', 'created_at']
        read_only_fields = ['id', 'openid', 'created_at']  # 这些字段只读，由系统自动生成


class ScoreRecordSerializer(serializers.ModelSerializer):
    """
    分数记录序列化器
    用于序列化分数记录，包含玩家昵称等关联信息
    """
    # 从关联的Player模型中获取昵称（只读）
    nickname = serializers.CharField(source='player.nickname', read_only=True)
    # 从关联的Player模型中获取头像URL（只读）
    avatar_url = serializers.CharField(source='player.avatar_url', read_only=True)

    class Meta:
        model = ScoreRecord
        fields = ['id', 'player', 'nickname', 'avatar_url', 'score', 'distance', 'coins', 'created_at']
        read_only_fields = ['id', 'player', 'nickname', 'avatar_url', 'created_at']


class ScoreSubmitSerializer(serializers.Serializer):
    """
    分数提交序列化器
    用于验证前端提交的分数数据（不包含player，player从登录态中获取）
    """
    score = serializers.IntegerField(
        min_value=0,
        required=True,
        help_text='本次游戏得分'
    )
    distance = serializers.IntegerField(
        min_value=0,
        required=True,
        help_text='跑酷距离(米)'
    )
    coins = serializers.IntegerField(
        min_value=0,
        required=True,
        help_text='收集金币数'
    )
