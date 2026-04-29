const express = require('express');
const db = require('../database');

const router = express.Router();

router.get('/:experimentId/pie', async (req, res) => {
  try {
    const experimentId = req.params.experimentId;

    const data = await db.all(`
      SELECT 
        o.option_text as name,
        COUNT(v.id) as value
      FROM options o
      LEFT JOIN votes v ON o.id = v.option_id
      WHERE o.experiment_id = ?
      GROUP BY o.id
      ORDER BY o.option_index
    `, [experimentId]);

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        chartData: data
      }
    });
  } catch (error) {
    console.error('获取饼图数据错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取数据失败',
      data: null
    });
  }
});

router.get('/:experimentId/trend', async (req, res) => {
  try {
    const experimentId = req.params.experimentId;

    const options = await db.all(`
      SELECT id, option_text FROM options WHERE experiment_id = ? ORDER BY option_index
    `, [experimentId]);

    const hourlyVotes = await db.all(`
      SELECT 
        strftime('%Y-%m-%d %H:00', v.created_at) as hour,
        o.option_text,
        COUNT(*) as count
      FROM votes v
      JOIN options o ON v.option_id = o.id
      WHERE v.experiment_id = ?
      GROUP BY strftime('%Y-%m-%d %H:00', v.created_at), o.id
      ORDER BY hour, o.option_index
    `, [experimentId]);

    const hours = [...new Set(hourlyVotes.map(v => v.hour))].sort();
    const series = options.map(option => ({
      name: option.option_text,
      data: hours.map(hour => {
        const vote = hourlyVotes.find(v => v.hour === hour && v.option_text === option.option_text);
        return vote ? vote.count : 0;
      })
    }));

    const cumulativeSeries = options.map(option => {
      const data = [];
      let cumulative = 0;
      for (const hour of hours) {
        const vote = hourlyVotes.find(v => v.hour === hour && v.option_text === option.option_text);
        cumulative += vote ? vote.count : 0;
        data.push(cumulative);
      }
      return { name: option.option_text, data };
    });

    res.json({
      code: 200,
      message: '获取成功',
      data: {
        xAxis: hours,
        hourlySeries: series,
        cumulativeSeries: cumulativeSeries
      }
    });
  } catch (error) {
    console.error('获取趋势数据错误:', error);
    res.status(500).json({
      code: 500,
      message: '获取数据失败',
      data: null
    });
  }
});

module.exports = router;
