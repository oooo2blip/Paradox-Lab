const express = require('express');
const db = require('../database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/experiment/:experimentId', optionalAuth, async (req, res) => {
  try {
    const { experimentId } = req.params;
    const { sort = 'hot' } = req.query;

    let orderBy = 'c.likes DESC, c.created_at DESC';
    if (sort === 'new') {
      orderBy = 'c.created_at DESC';
    }

    const comments = await db.all(`
      SELECT 
        c.*,
        u.username as author_name,
        (
          SELECT 1 FROM comment_likes cl 
          WHERE cl.comment_id = c.id AND cl.user_id = ?
        ) as is_liked
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.experiment_id = ?
      ORDER BY ${orderBy}
    `, [req.user?.userId || null, experimentId]);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        comments
      }
    });
  } catch (error) {
    console.error('获取评论错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取评论失败',
      data: null
    });
  }
});

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { experimentId, content } = req.body;

    if (!experimentId || !content || content.trim().length === 0) {
      return res.status(400).json({
        code: 400,
        message: '实验ID和评论内容必填',
        data: null
      });
    }

    const experiment = await db.get('SELECT id FROM experiments WHERE id = ?', [experimentId]);
    if (!experiment) {
      return res.status(404).json({
        code: 404,
        message: '实验不存在',
        data: null
      });
    }

    const result = await db.run(`
      INSERT INTO comments (experiment_id, user_id, content)
      VALUES (?, ?, ?)
    `, [experimentId, req.user.userId, content.trim()]);

    const comment = await db.get(`
      SELECT 
        c.*,
        u.username as author_name,
        0 as is_liked
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `, [result.lastID]);

    res.status(201).json({
      code: 201,
      message: '评论发表成功',
      data: {
        comment
      }
    });
  } catch (error) {
    console.error('发表评论错误:', error);
    res.status(500).json({
      code: 500,
      message: '发表评论失败',
      data: null
    });
  }
});

router.post('/:commentId/like', authenticateToken, async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.userId;

    const comment = await db.get('SELECT * FROM comments WHERE id = ?', [commentId]);
    if (!comment) {
      return res.status(404).json({
        code: 404,
        message: '评论不存在',
        data: null
      });
    }

    const existingLike = await db.get(
      'SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?',
      [commentId, userId]
    );

    if (existingLike) {
      await db.run('DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?', [commentId, userId]);
      await db.run('UPDATE comments SET likes = likes - 1 WHERE id = ?', [commentId]);

      res.json({
        code: 200,
        message: '取消点赞成功',
        data: {
          liked: false,
          likes: comment.likes - 1
        }
      });
    } else {
      await db.run('INSERT INTO comment_likes (comment_id, user_id) VALUES (?, ?)', [commentId, userId]);
      await db.run('UPDATE comments SET likes = likes + 1 WHERE id = ?', [commentId]);

      res.json({
        code: 200,
        message: '点赞成功',
        data: {
          liked: true,
          likes: comment.likes + 1
        }
      });
    }
  } catch (error) {
    console.error('点赞错误:', error);
    res.status(500).json({
      code: 500,
      message: '操作失败',
      data: null
    });
  }
});

module.exports = router;
