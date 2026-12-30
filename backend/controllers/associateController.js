const pool = require('../config/db');
const { analyzeAssociateSkillGap } = require('../services/skillGapService');
const { calculateAndSyncReadiness } = require('../services/readinessService');

async function resolveAssociateId(userId) {
  const { rows } = await pool.query('SELECT id FROM associate_profiles WHERE user_id = $1', [userId]);
  return rows.length > 0 ? rows[0].id : null;
}

async function getMyProfile(req, res, next) {
  try {
    const associateId = await resolveAssociateId(req.user.id);
    if (!associateId) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }

    const { rows: profiles } = await pool.query(
      `SELECT ap.*, u.full_name, u.email, u.role, a.name AS account_name, a.description AS account_description
       FROM associate_profiles ap
       JOIN users u ON ap.user_id = u.id
       LEFT JOIN accounts a ON ap.selected_account_id = a.id
       WHERE ap.id = $1`,
      [associateId]
    );

    const { rows: skills } = await pool.query(
      'SELECT * FROM associate_skills WHERE associate_id = $1 ORDER BY skill_name ASC',
      [associateId]
    );

    let accountSkills = [];
    if (profiles[0].selected_account_id) {
      const { rows: reqSkills } = await pool.query(
        'SELECT * FROM account_skills WHERE account_id = $1 ORDER BY is_mandatory DESC, skill_name ASC',
        [profiles[0].selected_account_id]
      );
      accountSkills = reqSkills.map((s) => ({ ...s, is_mandatory: Boolean(s.is_mandatory) }));
    }

    res.json({
      ...profiles[0],
      skills: skills.map((s) => ({ ...s, is_verified: Boolean(s.is_verified) })),
      accountSkills,
    });
  } catch (err) {
    next(err);
  }
}

async function updateMyProfile(req, res, next) {
  const client = await pool.connect();
  try {
    const associateId = await resolveAssociateId(req.user.id);
    if (!associateId) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }

    const { full_name, phone, department, experience_level, selected_account_id, bio } = req.body;

    await client.query('BEGIN');

    if (full_name && full_name.trim()) {
      await client.query('UPDATE users SET full_name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
        full_name.trim(),
        req.user.id,
      ]);
    }

    await client.query(
      `UPDATE associate_profiles
       SET phone = COALESCE($1, phone),
           department = COALESCE($2, department),
           experience_level = COALESCE($3, experience_level),
           selected_account_id = $4,
           bio = COALESCE($5, bio),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        phone ?? null,
        department ?? null,
        experience_level ?? null,
        selected_account_id === '' || selected_account_id === undefined || selected_account_id === null
          ? null
          : Number(selected_account_id),
        bio ?? null,
        associateId,
      ]
    );

    await client.query('COMMIT');

    await calculateAndSyncReadiness(associateId);

    res.json({ message: 'Profile updated successfully.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function addOrUpdateSkill(req, res, next) {
  try {
    const associateId = await resolveAssociateId(req.user.id);
    if (!associateId) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }

    const { skill_name, proficiency = 'Beginner' } = req.body;
    if (!skill_name || !skill_name.trim()) {
      return res.status(400).json({ message: 'Skill name is required.' });
    }

    const validProf = ['Beginner', 'Intermediate', 'Advanced'].includes(proficiency)
      ? proficiency
      : 'Beginner';

    await pool.query(
      `INSERT INTO associate_skills (associate_id, skill_name, proficiency, is_verified)
       VALUES ($1, $2, $3, FALSE)
       ON CONFLICT (associate_id, skill_name) DO UPDATE SET
         proficiency = EXCLUDED.proficiency,
         updated_at = CURRENT_TIMESTAMP`,
      [associateId, skill_name.trim(), validProf]
    );

    await calculateAndSyncReadiness(associateId);

    res.json({
      message: 'Skill saved. Complete the category assessment to verify this skill.',
    });
  } catch (err) {
    next(err);
  }
}

async function removeSkill(req, res, next) {
  try {
    const associateId = await resolveAssociateId(req.user.id);
    const { skillId } = req.params;

    const result = await pool.query(
      'DELETE FROM associate_skills WHERE id = $1 AND associate_id = $2',
      [skillId, associateId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Skill not found.' });
    }

    await calculateAndSyncReadiness(associateId);
    res.json({ message: 'Skill removed successfully.' });
  } catch (err) {
    next(err);
  }
}

async function getSkillGap(req, res, next) {
  try {
    const associateId = req.params.associateId
      ? Number(req.params.associateId)
      : await resolveAssociateId(req.user.id);

    if (!associateId) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }

    const gap = await analyzeAssociateSkillGap(associateId);
    res.json(gap);
  } catch (err) {
    next(err);
  }
}

async function getMyDashboard(req, res, next) {
  try {
    const associateId = await resolveAssociateId(req.user.id);
    if (!associateId) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }

    const readiness = await calculateAndSyncReadiness(associateId);
    const skillGap = await analyzeAssociateSkillGap(associateId);

    const { rows: pendingTopics } = await pool.query(
      `SELECT lr.*
       FROM learning_resources lr
       LEFT JOIN learning_progress lp ON lp.resource_id = lr.id AND lp.associate_id = $1
       WHERE lp.status IS NULL OR lp.status = 'Pending'
       ORDER BY lr.skill_name ASC
       LIMIT 6`,
      [associateId]
    );

    const { rows: upcomingInterviews } = await pool.query(
      `SELECT mi.*, u.full_name AS trainer_name, a.name AS account_name
       FROM mock_interviews mi
       JOIN users u ON mi.trainer_id = u.id
       LEFT JOIN accounts a ON mi.account_id = a.id
       WHERE mi.associate_id = $1 AND mi.status != 'Completed'
       ORDER BY mi.scheduled_at ASC`,
      [associateId]
    );

    res.json({
      readiness,
      skillGap,
      pendingTopics,
      upcomingInterviews,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyProfile,
  updateMyProfile,
  addOrUpdateSkill,
  removeSkill,
  getSkillGap,
  getMyDashboard,
};
