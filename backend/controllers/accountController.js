const pool = require('../config/db');

async function getAllAccounts(req, res, next) {
  try {
    const { rows: accounts } = await pool.query(
      `SELECT a.*,
              (SELECT COUNT(*)::int FROM account_skills s WHERE s.account_id = a.id) AS skill_count,
              (SELECT COUNT(*)::int FROM account_skills s WHERE s.account_id = a.id AND s.is_mandatory = TRUE) AS mandatory_skill_count,
              (SELECT COUNT(*)::int FROM associate_profiles ap WHERE ap.selected_account_id = a.id) AS associate_count
       FROM accounts a
       ORDER BY a.created_at DESC`
    );

    const { rows: skills } = await pool.query(
      'SELECT * FROM account_skills ORDER BY is_mandatory DESC, skill_name ASC'
    );

    const skillsByAccount = new Map();
    for (const skill of skills) {
      if (!skillsByAccount.has(skill.account_id)) {
        skillsByAccount.set(skill.account_id, []);
      }
      skillsByAccount.get(skill.account_id).push({
        ...skill,
        is_mandatory: Boolean(skill.is_mandatory),
      });
    }

    const result = accounts.map((acc) => ({
      ...acc,
      min_assessment_pass_pct: Number(acc.min_assessment_pass_pct),
      min_mock_interview_pass_pct: Number(acc.min_mock_interview_pass_pct),
      skills: skillsByAccount.get(acc.id) || [],
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getAccountById(req, res, next) {
  try {
    const { id } = req.params;
    const { rows: accounts } = await pool.query('SELECT * FROM accounts WHERE id = $1', [id]);
    if (accounts.length === 0) {
      return res.status(404).json({ message: 'Client account not found.' });
    }

    const { rows: skills } = await pool.query(
      'SELECT * FROM account_skills WHERE account_id = $1 ORDER BY is_mandatory DESC, skill_name ASC',
      [id]
    );

    const { rows: associates } = await pool.query(
      `SELECT ap.id AS associate_id, u.full_name, u.email, ap.department, ap.experience_level,
              rr.readiness_status, rr.skill_completion_pct
       FROM associate_profiles ap
       JOIN users u ON ap.user_id = u.id
       LEFT JOIN readiness_reports rr ON rr.associate_id = ap.id
       WHERE ap.selected_account_id = $1
       ORDER BY u.full_name ASC`,
      [id]
    );

    res.json({
      ...accounts[0],
      min_assessment_pass_pct: Number(accounts[0].min_assessment_pass_pct),
      min_mock_interview_pass_pct: Number(accounts[0].min_mock_interview_pass_pct),
      skills: skills.map((s) => ({ ...s, is_mandatory: Boolean(s.is_mandatory) })),
      associates,
    });
  } catch (err) {
    next(err);
  }
}

async function createAccount(req, res, next) {
  const client = await pool.connect();
  try {
    const {
      name,
      description = '',
      min_assessment_pass_pct = 70,
      min_mock_interview_pass_pct = 70,
      status = 'Active',
      skills = [],
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Account name is required.' });
    }

    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO accounts (name, description, min_assessment_pass_pct, min_mock_interview_pass_pct, status)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [name.trim(), description, min_assessment_pass_pct, min_mock_interview_pass_pct, status]
    );
    const accountId = rows[0].id;

    if (Array.isArray(skills) && skills.length > 0) {
      for (const s of skills) {
        if (s.skill_name && s.skill_name.trim()) {
          await client.query(
            `INSERT INTO account_skills (account_id, skill_name, is_mandatory, category)
             VALUES ($1, $2, $3, $4)`,
            [accountId, s.skill_name.trim(), s.is_mandatory !== false, s.category || s.skill_name.trim()]
          );
        }
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ id: accountId, message: 'Client account created successfully.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function updateAccount(req, res, next) {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      min_assessment_pass_pct,
      min_mock_interview_pass_pct,
      status,
    } = req.body;

    const { rows: existing } = await pool.query('SELECT id FROM accounts WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Client account not found.' });
    }

    await pool.query(
      `UPDATE accounts
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           min_assessment_pass_pct = COALESCE($3, min_assessment_pass_pct),
           min_mock_interview_pass_pct = COALESCE($4, min_mock_interview_pass_pct),
           status = COALESCE($5, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        name ?? null,
        description ?? null,
        min_assessment_pass_pct ?? null,
        min_mock_interview_pass_pct ?? null,
        status ?? null,
        id,
      ]
    );

    res.json({ message: 'Client account updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function deleteAccount(req, res, next) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM accounts WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Client account not found.' });
    }
    res.json({ message: 'Client account deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

async function addAccountSkill(req, res, next) {
  try {
    const { id } = req.params;
    const { skill_name, is_mandatory = true, category } = req.body;
    if (!skill_name || !skill_name.trim()) {
      return res.status(400).json({ message: 'Skill name is required.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO account_skills (account_id, skill_name, is_mandatory, category)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [id, skill_name.trim(), Boolean(is_mandatory), category || skill_name.trim()]
    );

    res.status(201).json({
      id: rows[0].id,
      account_id: Number(id),
      skill_name: skill_name.trim(),
      is_mandatory: Boolean(is_mandatory),
      category: category || skill_name.trim(),
    });
  } catch (err) {
    next(err);
  }
}

async function updateAccountSkill(req, res, next) {
  try {
    const { id, skillId } = req.params;
    const { skill_name, is_mandatory, category } = req.body;

    const result = await pool.query(
      `UPDATE account_skills
       SET skill_name = COALESCE($1, skill_name),
           is_mandatory = COALESCE($2, is_mandatory),
           category = COALESCE($3, category)
       WHERE id = $4 AND account_id = $5`,
      [
        skill_name ?? null,
        is_mandatory !== undefined ? Boolean(is_mandatory) : null,
        category ?? null,
        skillId,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Account skill not found.' });
    }
    res.json({ message: 'Account skill updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function deleteAccountSkill(req, res, next) {
  try {
    const { id, skillId } = req.params;
    const result = await pool.query(
      'DELETE FROM account_skills WHERE id = $1 AND account_id = $2',
      [skillId, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Account skill not found.' });
    }
    res.json({ message: 'Account skill removed successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAllAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  deleteAccount,
  addAccountSkill,
  updateAccountSkill,
  deleteAccountSkill,
};
