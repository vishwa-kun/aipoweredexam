const pool = require('../config/db');
const { calculateAndSyncReadiness } = require('../services/readinessService');

async function getInterviews(req, res, next) {
  try {
    let where = '';
    const params = [];

    if (req.user.role === 'Associate') {
      const { rows: profiles } = await pool.query(
        'SELECT id FROM associate_profiles WHERE user_id = $1',
        [req.user.id]
      );
      if (profiles.length === 0) return res.json([]);
      where = 'WHERE mi.associate_id = $1';
      params.push(profiles[0].id);
    } else if (req.user.role === 'Trainer') {
      where = 'WHERE mi.trainer_id = $1';
      params.push(req.user.id);
    }

    const { rows } = await pool.query(
      `SELECT mi.*,
              au.full_name AS associate_name, au.email AS associate_email,
              tu.full_name AS trainer_name,
              acc.name AS account_name,
              ie.total_score, ie.max_possible_score, ie.percentage, ie.passed, ie.feedback, ie.evaluated_at
       FROM mock_interviews mi
       JOIN associate_profiles ap ON mi.associate_id = ap.id
       JOIN users au ON ap.user_id = au.id
       JOIN users tu ON mi.trainer_id = tu.id
       LEFT JOIN accounts acc ON mi.account_id = acc.id
       LEFT JOIN interview_evaluations ie ON ie.interview_id = mi.id
       ${where}
       ORDER BY mi.scheduled_at DESC, mi.id DESC`,
      params
    );

    res.json(
      rows.map((r) => ({
        ...r,
        percentage: r.percentage !== null ? Number(r.percentage) : null,
        passed: r.passed !== null ? Boolean(r.passed) : null,
      }))
    );
  } catch (err) {
    next(err);
  }
}

async function getInterviewDetails(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT mi.*,
              au.full_name AS associate_name, au.email AS associate_email,
              ap.department, ap.experience_level,
              tu.full_name AS trainer_name,
              acc.name AS account_name, acc.min_mock_interview_pass_pct
       FROM mock_interviews mi
       JOIN associate_profiles ap ON mi.associate_id = ap.id
       JOIN users au ON ap.user_id = au.id
       JOIN users tu ON mi.trainer_id = tu.id
       LEFT JOIN accounts acc ON mi.account_id = acc.id
       WHERE mi.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Mock interview not found.' });
    }

    const interview = rows[0];

    const { rows: questions } = await pool.query(
      'SELECT * FROM interview_questions WHERE interview_id = $1 ORDER BY id ASC',
      [id]
    );

    const { rows: evaluations } = await pool.query(
      'SELECT * FROM interview_evaluations WHERE interview_id = $1',
      [id]
    );

    const { rows: associateSkills } = await pool.query(
      'SELECT * FROM associate_skills WHERE associate_id = $1 ORDER BY skill_name ASC',
      [interview.associate_id]
    );

    res.json({
      interview: {
        ...interview,
        min_mock_interview_pass_pct: interview.min_mock_interview_pass_pct
          ? Number(interview.min_mock_interview_pass_pct)
          : 70,
      },
      associateSkills: associateSkills.map((s) => ({ ...s, is_verified: Boolean(s.is_verified) })),
      questions: questions.map((q) => ({
        ...q,
        max_score: Number(q.max_score),
        awarded_score: Number(q.awarded_score),
      })),
      evaluation:
        evaluations.length > 0
          ? {
              ...evaluations[0],
              total_score: Number(evaluations[0].total_score),
              max_possible_score: Number(evaluations[0].max_possible_score),
              percentage: Number(evaluations[0].percentage),
              passed: Boolean(evaluations[0].passed),
            }
          : null,
    });
  } catch (err) {
    next(err);
  }
}

async function createInterview(req, res, next) {
  try {
    const { associate_id, account_id, title, scheduled_at } = req.body;
    if (!associate_id || !title || !scheduled_at) {
      return res.status(400).json({ message: 'Associate, title, and scheduled date/time are required.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO mock_interviews (associate_id, trainer_id, account_id, title, scheduled_at, status)
       VALUES ($1, $2, $3, $4, $5, 'Scheduled') RETURNING id`,
      [
        Number(associate_id),
        req.user.id,
        account_id ? Number(account_id) : null,
        title.trim(),
        new Date(scheduled_at),
      ]
    );

    res.status(201).json({ id: rows[0].id, message: 'Mock interview session created.' });
  } catch (err) {
    next(err);
  }
}

async function addInterviewQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const {
      skill_topic,
      question_text,
      associate_answer = '',
      max_score = 10,
      awarded_score = 0,
      remarks = '',
    } = req.body;

    if (!skill_topic || !question_text) {
      return res.status(400).json({ message: 'Skill topic and question text are required.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO interview_questions
         (interview_id, skill_topic, question_text, associate_answer, max_score, awarded_score, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [id, skill_topic.trim(), question_text.trim(), associate_answer, Number(max_score), Number(awarded_score), remarks]
    );

    await pool.query(
      "UPDATE mock_interviews SET status = 'In Progress' WHERE id = $1 AND status = 'Scheduled'",
      [id]
    );

    res.status(201).json({ id: rows[0].id, message: 'Interview question added.' });
  } catch (err) {
    next(err);
  }
}

async function updateInterviewQuestion(req, res, next) {
  try {
    const { id, questionId } = req.params;
    const { skill_topic, question_text, associate_answer, max_score, awarded_score, remarks } = req.body;

    const result = await pool.query(
      `UPDATE interview_questions
       SET skill_topic = COALESCE($1, skill_topic),
           question_text = COALESCE($2, question_text),
           associate_answer = COALESCE($3, associate_answer),
           max_score = COALESCE($4, max_score),
           awarded_score = COALESCE($5, awarded_score),
           remarks = COALESCE($6, remarks)
       WHERE id = $7 AND interview_id = $8`,
      [
        skill_topic ?? null,
        question_text ?? null,
        associate_answer ?? null,
        max_score ?? null,
        awarded_score ?? null,
        remarks ?? null,
        questionId,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Interview question not found.' });
    }
    res.json({ message: 'Interview question updated.' });
  } catch (err) {
    next(err);
  }
}

async function deleteInterviewQuestion(req, res, next) {
  try {
    const { id, questionId } = req.params;
    const result = await pool.query(
      'DELETE FROM interview_questions WHERE id = $1 AND interview_id = $2',
      [questionId, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Interview question not found.' });
    }
    res.json({ message: 'Interview question removed.' });
  } catch (err) {
    next(err);
  }
}

async function submitInterviewEvaluation(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { feedback = '' } = req.body;

    const { rows: interviews } = await client.query(
      `SELECT mi.*, acc.min_mock_interview_pass_pct
       FROM mock_interviews mi
       LEFT JOIN accounts acc ON mi.account_id = acc.id
       WHERE mi.id = $1`,
      [id]
    );
    if (interviews.length === 0) {
      return res.status(404).json({ message: 'Mock interview not found.' });
    }
    const interview = interviews[0];

    const { rows: questions } = await client.query(
      'SELECT * FROM interview_questions WHERE interview_id = $1',
      [id]
    );
    if (questions.length === 0) {
      return res.status(400).json({ message: 'Add at least one interview question before submitting evaluation.' });
    }

    const totalScore = questions.reduce((sum, q) => sum + Number(q.awarded_score || 0), 0);
    const maxPossible = questions.reduce((sum, q) => sum + Number(q.max_score || 10), 0);
    const percentage = maxPossible > 0 ? Number(((totalScore / maxPossible) * 100).toFixed(2)) : 0;
    const passMark = interview.min_mock_interview_pass_pct
      ? Number(interview.min_mock_interview_pass_pct)
      : 70;
    const passed = percentage >= passMark;

    await client.query('BEGIN');

    await client.query(
      `INSERT INTO interview_evaluations
         (interview_id, total_score, max_possible_score, percentage, passed, feedback)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (interview_id) DO UPDATE SET
         total_score = EXCLUDED.total_score,
         max_possible_score = EXCLUDED.max_possible_score,
         percentage = EXCLUDED.percentage,
         passed = EXCLUDED.passed,
         feedback = EXCLUDED.feedback,
         evaluated_at = CURRENT_TIMESTAMP`,
      [id, totalScore, maxPossible, percentage, passed, feedback]
    );

    await client.query("UPDATE mock_interviews SET status = 'Completed' WHERE id = $1", [id]);

    await client.query('COMMIT');

    await calculateAndSyncReadiness(interview.associate_id);

    res.json({
      message: 'Mock interview evaluation submitted successfully.',
      totalScore,
      maxPossible,
      percentage,
      passed,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  getInterviews,
  getInterviewDetails,
  createInterview,
  addInterviewQuestion,
  updateInterviewQuestion,
  deleteInterviewQuestion,
  submitInterviewEvaluation,
};
