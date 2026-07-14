"""
API视图
包含微信登录、分数提交、排行榜、我的分数记录等接口
"""
import requests
from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Player, ScoreRecord
from .serializers import (
    PlayerSerializer,
    ScoreRecordSerializer,
    ScoreSubmitSerializer,
)


def get_player_from_request(request):
    """
    从请求中获取当前玩家对象
    支持两种认证方式：
    1. 请求头 Authorization: Bearer <openid>
    2. 请求头 X-Openid: <openid>（小程序端 request.js 默认使用此方式）

    返回: Player对象 或 None（未找到）
    """
    # 方式1：Authorization: Bearer <openid>
    auth_header = request.META.get('HTTP_AUTHORIZATION', '')
    if auth_header.startswith('Bearer '):
        openid = auth_header[7:].strip()
        if openid:
            try:
                return Player.objects.get(openid=openid)
            except Player.DoesNotExist:
                return None

    # 方式2：X-Openid: <openid>
    openid = request.META.get('HTTP_X_OPENID', '').strip()
    if openid:
        try:
            return Player.objects.get(openid=openid)
        except Player.DoesNotExist:
            return None

    return None


# ============================================================
# 微信登录接口
# ============================================================
@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """
    微信登录接口
    前端传入微信登录凭证code，后端调用微信API获取openid，
    创建或查询玩家记录，返回token（即openid）和玩家信息。
    
    请求参数:
        code (str): 微信小程序登录凭证wx.login()获取的code
        nickname (str, 可选): 玩家昵称
        avatar_url (str, 可选): 玩家头像URL
    
    返回:
        token (str): 身份令牌（使用openid作为token）
        player (dict): 玩家信息
    """
    # 获取前端传入的code
    code = request.data.get('code')
    if not code:
        return Response(
            {'error': '缺少code参数'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # 调用微信API，使用code换取openid和session_key
    # 接口文档: https://developers.weixin.qq.com/miniprogram/dev/api-backend/open-api/login/auth.code2Session.html
    wechat_url = 'https://api.weixin.qq.com/sns/jscode2session'
    params = {
        'appid': settings.WECHAT_APPID,        # 小程序AppID
        'secret': settings.WECHAT_SECRET,       # 小程序AppSecret
        'js_code': code,                         # 登录凭证code
        'grant_type': 'authorization_code',      # 授权类型，固定值
    }

    try:
        # 发送HTTP请求到微信服务器
        wechat_response = requests.get(wechat_url, params=params, timeout=10)
        wechat_response.raise_for_status()
        wechat_data = wechat_response.json()
    except requests.RequestException as e:
        return Response(
            {'error': f'调用微信API失败: {str(e)}'},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    # 检查微信API返回是否包含openid
    openid = wechat_data.get('openid')
    if not openid:
        # 微信API返回错误，返回错误信息
        errcode = wechat_data.get('errcode', -1)
        errmsg = wechat_data.get('errmsg', '未知错误')
        return Response(
            {'error': f'微信登录失败[{errcode}]: {errmsg}'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # 获取前端传入的昵称和头像（如果有的话）
    nickname = request.data.get('nickname', '')
    avatar_url = request.data.get('avatar_url', '')

    # 查询或创建玩家记录
    # 如果玩家已存在则更新昵称和头像，不存在则创建新记录
    player, created = Player.objects.get_or_create(
        openid=openid,
        defaults={
            'nickname': nickname,
            'avatar_url': avatar_url,
        }
    )

    # 如果玩家已存在且前端传入了新的昵称或头像，则更新
    if not created:
        if nickname:
            player.nickname = nickname
        if avatar_url:
            player.avatar_url = avatar_url
        player.save()

    # 序列化玩家信息
    player_data = PlayerSerializer(player).data

    # 返回token（使用openid作为token）和玩家信息
    return Response({
        'token': openid,       # 使用openid作为身份令牌
        'player': player_data,
        'is_new_user': created,  # 是否为新注册用户
    }, status=status.HTTP_200_OK)


# ============================================================
# 分数接口（POST提交分数 / GET获取我的分数记录）
# ============================================================
@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def scores_view(request):
    """
    分数合并接口
    同一URL路径根据HTTP方法分发到不同的处理逻辑：
    - POST: 提交分数记录（SubmitScoreView）
    - GET:  获取当前玩家的分数记录（MyScoresView）
    """
    if request.method == 'POST':
        return _submit_score(request)
    elif request.method == 'GET':
        return _get_my_scores(request)


def _submit_score(request):
    """
    分数提交逻辑
    玩家游戏结束后提交本次成绩，需要登录态（Authorization头携带token）。
    
    请求头:
        Authorization: Bearer <openid>
    
    请求参数:
        score (int): 得分
        distance (int): 跑酷距离(米)
        coins (int): 收集金币数
    
    返回:
        创建的分数记录信息
    """
    # 从请求中获取当前玩家
    player = get_player_from_request(request)
    if not player:
        return Response(
            {'error': '未登录或登录已过期'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    # 使用序列化器验证输入数据
    serializer = ScoreSubmitSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {'error': '参数错误', 'detail': serializer.errors},
            status=status.HTTP_400_BAD_REQUEST
        )

    # 创建分数记录
    score_record = ScoreRecord.objects.create(
        player=player,
        score=serializer.validated_data['score'],
        distance=serializer.validated_data['distance'],
        coins=serializer.validated_data['coins'],
    )

    # 序列化并返回创建的记录
    return Response(
        ScoreRecordSerializer(score_record).data,
        status=status.HTTP_201_CREATED
    )


def _get_my_scores(request):
    """
    我的分数记录逻辑
    返回当前登录玩家的所有分数记录，按分数降序排列。
    需要登录态（Authorization头携带token）。
    
    请求头:
        Authorization: Bearer <openid>
    
    返回:
        当前玩家的分数记录列表及统计信息
    """
    # 从请求中获取当前玩家
    player = get_player_from_request(request)
    if not player:
        return Response(
            {'error': '未登录或登录已过期'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    # 查询该玩家的所有分数记录（按分数降序，模型Meta中已设置ordering）
    my_records = ScoreRecord.objects.filter(player=player).all()
    # 序列化数据
    serializer = ScoreRecordSerializer(my_records, many=True)

    # 计算统计数据：最高分、总金币数、游戏次数
    total_coins = sum(record.coins for record in my_records)
    best_score = max((record.score for record in my_records), default=0)

    return Response({
        'count': len(serializer.data),
        'best_score': best_score,            # 最高分
        'total_coins': total_coins,          # 累计金币
        'play_count': len(serializer.data),  # 游戏次数
        'records': serializer.data,
    }, status=status.HTTP_200_OK)


# ============================================================
# 排行榜接口
# ============================================================
@api_view(['GET'])
@permission_classes([AllowAny])
def ranking_view(request):
    """
    排行榜接口
    返回前100名最高分的分数记录，按分数降序排列。
    每条记录包含玩家昵称和头像等信息。
    
    返回:
        排行榜列表（最多100条），按分数从高到低排列
    """
    # 查询前100名分数记录，按score降序排列（模型Meta中已设置ordering）
    top_records = ScoreRecord.objects.select_related('player').all()[:100]
    # 序列化数据
    serializer = ScoreRecordSerializer(top_records, many=True)
    return Response({
        'count': len(serializer.data),
        'ranking': serializer.data,
    }, status=status.HTTP_200_OK)
