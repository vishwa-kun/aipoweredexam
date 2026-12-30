const pool = require('../config/db');
const { analyzeAssociateSkillGap } = require('../services/skillGapService');

async function getLearningResources(req, res, next) {
  try {
    const { skill } = req.query;
    let query = 'SELECT * FROM learning_resources';
    const params = [];

    if (skill && skill !== 'All') {
      query += ' WHERE skill_name = $1';
      params.push(skill);
    }
    query += ' ORDER BY skill_name ASC, id ASC';

    const { rows: resources } = await pool.query(query, params);

    if (req.user.role === 'Associate') {
      const { rows: profiles } = await pool.query(
        'SELECT id FROM associate_profiles WHERE user_id = $1',
        [req.user.id]
      );
      if (profiles.length > 0) {
        const associateId = profiles[0].id;
        const { rows: progressRows } = await pool.query(
          'SELECT resource_id, status, completed_at FROM learning_progress WHERE associate_id = $1',
          [associateId]
        );
        const progressMap = new Map(progressRows.map((p) => [p.resource_id, p]));

        const skillGap = await analyzeAssociateSkillGap(associateId);
        const weakSet = new Set(
          (skillGap?.weakTopics || []).map((w) => w.skill_name.toLowerCase())
        );

        const enriched = resources.map((r) => {
          const prog = progressMap.get(r.id);
          return {
            ...r,
            status: prog ? prog.status : 'Pending',
            completed_at: prog ? prog.completed_at : null,
            isRecommended: weakSet.has(r.skill_name.toLowerCase()),
          };
        });
        return res.json(enriched);
      }
    }

    res.json(resources.map((r) => ({ ...r, status: 'Pending', isRecommended: false })));
  } catch (err) {
    next(err);
  }
}

async function toggleProgress(req, res, next) {
  try {
    const { resourceId } = req.params;
    const { status } = req.body;

    const { rows: profiles } = await pool.query(
      'SELECT id FROM associate_profiles WHERE user_id = $1',
      [req.user.id]
    );
    if (profiles.length === 0) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }
    const associateId = profiles[0].id;

    const nextStatus = status === 'Completed' ? 'Completed' : 'Pending';
    const completedAt = nextStatus === 'Completed' ? new Date() : null;

    await pool.query(
      `INSERT INTO learning_progress (associate_id, resource_id, status, completed_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (associate_id, resource_id) DO UPDATE SET
         status = EXCLUDED.status,
         completed_at = EXCLUDED.completed_at`,
      [associateId, resourceId, nextStatus, completedAt]
    );

    res.json({ message: `Topic marked as ${nextStatus}.`, status: nextStatus });
  } catch (err) {
    next(err);
  }
}

async function createResource(req, res, next) {
  try {
    const {
      skill_name,
      topic_name,
      description = '',
      revision_notes = '',
      resource_url = '',
      resource_type = 'Documentation',
      estimated_minutes = 30,
    } = req.body;

    if (!skill_name || !topic_name) {
      return res.status(400).json({ message: 'Skill name and topic name are required.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO learning_resources
         (skill_name, topic_name, description, revision_notes, resource_url, resource_type, estimated_minutes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        skill_name.trim(),
        topic_name.trim(),
        description,
        revision_notes,
        resource_url,
        resource_type,
        Number(estimated_minutes) || 30,
        req.user.id,
      ]
    );

    res.status(201).json({ id: rows[0].id, message: 'Learning resource created.' });
  } catch (err) {
    next(err);
  }
}

async function updateResource(req, res, next) {
  try {
    const { id } = req.params;
    const {
      skill_name,
      topic_name,
      description,
      revision_notes,
      resource_url,
      resource_type,
      estimated_minutes,
    } = req.body;

    const result = await pool.query(
      `UPDATE learning_resources
       SET skill_name = COALESCE($1, skill_name),
           topic_name = COALESCE($2, topic_name),
           description = COALESCE($3, description),
           revision_notes = COALESCE($4, revision_notes),
           resource_url = COALESCE($5, resource_url),
           resource_type = COALESCE($6, resource_type),
           estimated_minutes = COALESCE($7, estimated_minutes)
       WHERE id = $8`,
      [
        skill_name ?? null,
        topic_name ?? null,
        description ?? null,
        revision_notes ?? null,
        resource_url ?? null,
        resource_type ?? null,
        estimated_minutes ?? null,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Learning resource not found.' });
    }
    res.json({ message: 'Learning resource updated.' });
  } catch (err) {
    next(err);
  }
}

async function deleteResource(req, res, next) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM learning_resources WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Learning resource not found.' });
    }
    res.json({ message: 'Learning resource deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLearningResources,
  toggleProgress,
  createResource,
  updateResource,
  deleteResource,
};
