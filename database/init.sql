-- ============================================================
-- 微信跑酷小游戏 - MySQL数据库初始化脚本
-- 数据库名: parkour_game
-- 字符集: utf8mb4 (支持emoji表情等完整Unicode字符)
-- ============================================================

-- 创建数据库，如果不存在则创建，使用utf8mb4字符集
CREATE DATABASE IF NOT EXISTS parkour_game
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

-- 使用该数据库
USE parkour_game;

-- ============================================================
-- 玩家表 players
-- 存储通过微信登录的玩家信息
-- ============================================================
CREATE TABLE IF NOT EXISTS players (
    id          INT AUTO_INCREMENT PRIMARY KEY              COMMENT '玩家自增ID',
    openid      VARCHAR(64)  NOT NULL UNIQUE                COMMENT '微信用户的唯一标识openid',
    nickname    VARCHAR(100) NOT NULL DEFAULT ''            COMMENT '玩家昵称',
    avatar_url  VARCHAR(500) NOT NULL DEFAULT ''            COMMENT '玩家头像URL',
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '记录创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='玩家信息表';

-- ============================================================
-- 分数记录表 score_records
-- 存储玩家每次游戏结束后的分数记录
-- ============================================================
CREATE TABLE IF NOT EXISTS score_records (
    id          INT AUTO_INCREMENT PRIMARY KEY              COMMENT '分数记录自增ID',
    player_id   INT          NOT NULL                       COMMENT '关联的玩家ID',
    score       INT          NOT NULL DEFAULT 0             COMMENT '本次游戏得分',
    distance    INT          NOT NULL DEFAULT 0             COMMENT '本次跑酷距离(米)',
    coins       INT          NOT NULL DEFAULT 0             COMMENT '本次收集金币数',
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '记录创建时间',
    -- 外键约束：关联players表，玩家删除时级联删除其分数记录
    CONSTRAINT fk_score_records_player
        FOREIGN KEY (player_id) REFERENCES players(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='分数记录表';

-- ============================================================
-- 索引：提高查询性能
-- ============================================================
-- 按玩家ID查询分数记录的索引
CREATE INDEX idx_score_records_player_id ON score_records(player_id);
-- 按分数降序排列的索引（排行榜查询优化）
CREATE INDEX idx_score_records_score ON score_records(score DESC);
