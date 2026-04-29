const express = require('express');
const db = require('../database');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const isExperimentExpired = (experiment) => {
  if (!experiment.end_time) return false;
  const endTime = new Date(experiment.end_time);
  const now = new Date();
  return now > endTime;
};

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { title, description, options, is_anonymous, show_real_time, duration_hours } = req.body;

    if (!title || !options || options.length < 2 || options.length > 5) {
      return res.status(400).json({
        code: 400,
        message: '实验标题必填，选项数量应为2-5个',
        data: null
      });
    }

    const endTime = new Date();
    endTime.setHours(endTime.getHours() + (duration_hours || 24));

    const result = await db.run(`
      INSERT INTO experiments (title, description, creator_id, is_anonymous, show_real_time, duration_hours, end_time)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [title, description || '', req.user.userId, is_anonymous ? 1 : 0, show_real_time ? 1 : 0, duration_hours || 24, endTime.toISOString()]);

    const experimentId = result.lastID;

    for (let i = 0; i < options.length; i++) {
      await db.run(`
        INSERT INTO options (experiment_id, option_text, option_index)
        VALUES (?, ?, ?)
      `, [experimentId, options[i], i]);
    }

    res.status(201).json({
      code: 201,
      message: '实验创建成功',
      data: {
        id: experimentId
      }
    });
  } catch (error) {
    console.error('创建实验错误:', error);
    res.status(500).json({
      code: 500,
      message: '创建实验失败',
      data: null
    });
  }
});

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const totalResult = await db.get('SELECT COUNT(*) as total FROM experiments');
    const total = totalResult.total;

    const experiments = await db.all(`
      SELECT 
        e.*,
        u.username as creator_name,
        (SELECT COUNT(*) FROM votes WHERE experiment_id = e.id) as participant_count
      FROM experiments e
      LEFT JOIN users u ON e.creator_id = u.id
      ORDER BY e.created_at DESC
      LIMIT ? OFFSET ?
    `, [parseInt(limit), offset]);

    for (const exp of experiments) {
      exp.is_expired = isExperimentExpired(exp);

      exp.options = await db.all(`
        SELECT id, option_text, option_index
        FROM options
        WHERE experiment_id = ?
        ORDER BY option_index
      `, [exp.id]);

      if (req.user) {
        const userVote = await db.get(`
          SELECT option_id FROM votes WHERE experiment_id = ? AND user_id = ?
        `, [exp.id, req.user.userId]);
        exp.user_voted = !!userVote;
        exp.user_option_id = userVote ? userVote.option_id : null;
      } else {
        exp.user_voted = false;
        exp.user_option_id = null;
      }
    }

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        experiments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('获取实验列表错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取实验列表失败',
      data: null
    });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const experiment = await db.get(`
      SELECT 
        e.*,
        u.username as creator_name,
        (SELECT COUNT(*) FROM votes WHERE experiment_id = e.id) as participant_count
      FROM experiments e
      LEFT JOIN users u ON e.creator_id = u.id
      WHERE e.id = ?
    `, [req.params.id]);

    if (!experiment) {
      return res.status(404).json({
        code: 404,
        message: '实验不存在',
        data: null
      });
    }

    experiment.is_expired = isExperimentExpired(experiment);

    experiment.options = await db.all(`
      SELECT id, option_text, option_index
      FROM options
      WHERE experiment_id = ?
      ORDER BY option_index
    `, [experiment.id]);

    if (req.user) {
      const userVote = await db.get(`
        SELECT option_id FROM votes WHERE experiment_id = ? AND user_id = ?
      `, [experiment.id, req.user.userId]);
      experiment.user_voted = !!userVote;
      experiment.user_option_id = userVote ? userVote.option_id : null;
    } else {
      experiment.user_voted = false;
      experiment.user_option_id = null;
    }

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        experiment
      }
    });
  } catch (error) {
    console.error('获取实验详情错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取实验详情失败',
      data: null
    });
  }
});

router.post('/:id/vote', authenticateToken, async (req, res) => {
  try {
    const { option_id } = req.body;
    const experimentId = req.params.id;

    const experiment = await db.get('SELECT * FROM experiments WHERE id = ?', [experimentId]);
    if (!experiment) {
      return res.status(404).json({
        code: 404,
        message: '实验不存在',
        data: null
      });
    }

    if (isExperimentExpired(experiment)) {
      return res.status(400).json({
        code: 400,
        message: '实验已结束，无法参与',
        data: null
      });
    }

    const existingVote = await db.get(
      'SELECT id FROM votes WHERE experiment_id = ? AND user_id = ?',
      [experimentId, req.user.userId]
    );

    if (existingVote) {
      return res.status(409).json({
        code: 409,
        message: '您已参与过该实验',
        data: null
      });
    }

    const option = await db.get(
      'SELECT id FROM options WHERE id = ? AND experiment_id = ?',
      [option_id, experimentId]
    );

    if (!option) {
      return res.status(400).json({
        code: 400,
        message: '无效的选项',
        data: null
      });
    }

    await db.run(
      'INSERT INTO votes (experiment_id, user_id, option_id) VALUES (?, ?, ?)',
      [experimentId, req.user.userId, option_id]
    );

    const results = await db.all(`
      SELECT 
        o.id,
        o.option_text,
        COUNT(v.id) as count,
        ROUND(COUNT(v.id) * 100.0 / (SELECT COUNT(*) FROM votes WHERE experiment_id = ?), 1) as percentage
      FROM options o
      LEFT JOIN votes v ON o.id = v.option_id
      WHERE o.experiment_id = ?
      GROUP BY o.id
      ORDER BY o.option_index
    `, [experimentId, experimentId]);

    res.json({
      code: 200,
      message: '投票成功',
      data: {
        results
      }
    });
  } catch (error) {
    console.error('投票错误:', error);
    res.status(500).json({
      code: 500,
      message: '投票失败',
      data: null
    });
  }
});

router.get('/:id/results', optionalAuth, async (req, res) => {
  try {
    const experimentId = req.params.id;
    const experiment = await db.get('SELECT * FROM experiments WHERE id = ?', [experimentId]);

    if (!experiment) {
      return res.status(404).json({
        code: 404,
        message: '实验不存在',
        data: null
      });
    }

    const results = await db.all(`
      SELECT 
        o.id,
        o.option_text,
        COUNT(v.id) as count,
        ROUND(COUNT(v.id) * 100.0 / (SELECT COUNT(*) FROM votes WHERE experiment_id = ?), 1) as percentage
      FROM options o
      LEFT JOIN votes v ON o.id = v.option_id
      WHERE o.experiment_id = ?
      GROUP BY o.id
      ORDER BY o.option_index
    `, [experimentId, experimentId]);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        results,
        totalParticipants: results.reduce((sum, r) => sum + r.count, 0)
      }
    });
  } catch (error) {
    console.error('获取结果错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取结果失败',
      data: null
    });
  }
});

module.exports = router;
