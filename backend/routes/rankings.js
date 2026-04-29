const express = require('express');
const db = require('../database');

const router = express.Router();

router.get('/participants', async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const experiments = await db.all(`
      SELECT 
        e.id,
        e.title,
        e.description,
        e.created_at,
        u.username as creator_name,
        COUNT(v.id) as participant_count
      FROM experiments e
      LEFT JOIN users u ON e.creator_id = u.id
      LEFT JOIN votes v ON e.id = v.experiment_id
      GROUP BY e.id
      ORDER BY participant_count DESC
      LIMIT ?
    `, [parseInt(limit)]);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        experiments
      }
    });
  } catch (error) {
    console.error('获取参与人数排行榜错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取数据失败',
      data: null
    });
  }
});

router.get('/divergence', async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const experiments = await db.all(`
      SELECT 
        e.id,
        e.title,
        e.description,
        e.created_at,
        u.username as creator_name,
        COUNT(v.id) as participant_count
      FROM experiments e
      LEFT JOIN users u ON e.creator_id = u.id
      LEFT JOIN votes v ON e.id = v.experiment_id
      GROUP BY e.id
      HAVING participant_count > 0
    `, [parseInt(limit)]);

    const experimentsWithDivergence = [];

    for (const exp of experiments) {
      const options = await db.all(`
        SELECT 
          o.id,
          COUNT(v.id) as count
        FROM options o
        LEFT JOIN votes v ON o.id = v.option_id
        WHERE o.experiment_id = ?
        GROUP BY o.id
      `, [exp.id]);

      const counts = options.map(o => o.count);
      const total = counts.reduce((a, b) => a + b, 0);
      
      let divergence = 0;
      if (total > 0 && options.length > 1) {
        const n = options.length;
        const average = total / n;
        
        const variance = counts.reduce((sum, count) => sum + Math.pow(count - average, 2), 0) / n;
        
        const maxVariance = Math.pow(total / 2, 2) * n;
        divergence = 1 - (variance / maxVariance);
      }

      experimentsWithDivergence.push({
        ...exp,
        divergence: divergence,
        option_counts: counts
      });
    }

    experimentsWithDivergence.sort((a, b) => b.divergence - a.divergence);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        experiments: experimentsWithDivergence.slice(0, parseInt(limit))
      }
    });
  } catch (error) {
    console.error('获取分歧程度排行榜错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取数据失败',
      data: null
    });
  }
});

module.exports = router;
