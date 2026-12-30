const pool = require('../config/db');
const { calculateAndSyncReadiness } = require('../services/readinessService');

async function getAssessments(req, res, next) {
  try {
    const whereClause = req.user.role === 'Admin' ? '' : 'WHERE a.is_active = TRUE';
    const { rows } = await pool.query(
      `SELECT a.*,
              (SELECT COUNT(*)::int FROM questions q WHERE q.assessment_id = a.id OR q.category = a.category) AS question_count
       FROM assessments a
       ${whereClause}
       ORDER BY a.category ASC, a.id ASC`
    );

    res.json(
      rows.map((r) => ({
        ...r,
        pass_percentage: Number(r.pass_percentage),
        is_active: Boolean(r.is_active),
        question_count: Number(r.question_count),
      }))
    );
  } catch (err) {
    next(err);
  }
}

async function getAssessmentForAttempt(req, res, next) {
  try {
    const { id } = req.params;
    const { rows: assessments } = await pool.query('SELECT * FROM assessments WHERE id = $1', [id]);
    if (assessments.length === 0) {
      return res.status(404).json({ message: 'Assessment not found.' });
    }
    const assessment = assessments[0];

    // Never expose correct_option before submission!
    const { rows: questions } = await pool.query(
      `SELECT id, category, question_text, option_a, option_b, option_c, option_d
       FROM questions
       WHERE assessment_id = $1 OR (assessment_id IS NULL AND category = $2)
       ORDER BY id ASC`,
      [id, assessment.category]
    );

    res.json({
      assessment: {
        ...assessment,
        pass_percentage: Number(assessment.pass_percentage),
      },
      questions,
    });
  } catch (err) {
    next(err);
  }
}

async function submitAssessment(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { answers = {} } = req.body;

    const { rows: profiles } = await client.query(
      'SELECT id FROM associate_profiles WHERE user_id = $1',
      [req.user.id]
    );
    if (profiles.length === 0) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }
    const associateId = profiles[0].id;

    const { rows: assessments } = await client.query('SELECT * FROM assessments WHERE id = $1', [id]);
    if (assessments.length === 0) {
      return res.status(404).json({ message: 'Assessment not found.' });
    }
    const assessment = assessments[0];

    const { rows: questions } = await client.query(
      `SELECT * FROM questions
       WHERE assessment_id = $1 OR (assessment_id IS NULL AND category = $2)
       ORDER BY id ASC`,
      [id, assessment.category]
    );

    if (questions.length === 0) {
      return res.status(400).json({ message: 'This assessment has no questions yet.' });
    }

    let correctCount = 0;
    const answerRecords = [];
    const detailedReview = [];

    for (const q of questions) {
      const selected = answers[q.id] || answers[String(q.id)] || null;
      const isCorrect = selected === q.correct_option;
      if (isCorrect) correctCount++;

      answerRecords.push([q.id, selected, isCorrect]);
      detailedReview.push({
        question_id: q.id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        selected_option: selected,
        correct_option: q.correct_option,
        is_correct: isCorrect,
      });
    }

    const totalQuestions = questions.length;
    const incorrectCount = totalQuestions - correctCount;
    const scorePercentage = Number(((correctCount / totalQuestions) * 100).toFixed(2));
    const passed = scorePercentage >= Number(assessment.pass_percentage);

    await client.query('BEGIN');

    const { rows: attemptRows } = await client.query(
      `INSERT INTO assessment_attempts
         (associate_id, assessment_id, total_questions, correct_answers, incorrect_answers, score_percentage, passed, submitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING id`,
      [associateId, id, totalQuestions, correctCount, incorrectCount, scorePercentage, passed]
    );
    const attemptId = attemptRows[0].id;

    for (const [qId, selected, isCorrect] of answerRecords) {
      await client.query(
        `INSERT INTO assessment_answers (attempt_id, question_id, selected_option, is_correct)
         VALUES ($1, $2, $3, $4)`,
        [attemptId, qId, selected, isCorrect]
      );
    }

    if (passed) {
      const proficiency =
        scorePercentage >= 85 ? 'Advanced' : scorePercentage >= 70 ? 'Intermediate' : 'Beginner';

      await client.query(
        `INSERT INTO associate_skills (associate_id, skill_name, proficiency, is_verified, verified_score, verified_at)
         VALUES ($1, $2, $3, TRUE, $4, NOW())
         ON CONFLICT (associate_id, skill_name) DO UPDATE SET
           is_verified = TRUE,
           verified_score = GREATEST(COALESCE(associate_skills.verified_score, 0), EXCLUDED.verified_score),
           verified_at = NOW(),
           proficiency = CASE
             WHEN associate_skills.proficiency = 'Beginner' AND EXCLUDED.proficiency != 'Beginner'
             THEN EXCLUDED.proficiency
             ELSE associate_skills.proficiency
           END,
           updated_at = CURRENT_TIMESTAMP`,
        [associateId, assessment.category, proficiency, scorePercentage]
      );
    }

    await client.query('COMMIT');

    await calculateAndSyncReadiness(associateId);

    res.status(201).json({
      attemptId,
      assessmentTitle: assessment.title,
      category: assessment.category,
      totalQuestions,
      correctAnswers: correctCount,
      incorrectAnswers: incorrectCount,
      scorePercentage,
      passPercentage: Number(assessment.pass_percentage),
      passed,
      skillVerified: passed ? assessment.category : null,
      review: detailedReview,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getMyAttempts(req, res, next) {
  try {
    const { rows: profiles } = await pool.query(
      'SELECT id FROM associate_profiles WHERE user_id = $1',
      [req.user.id]
    );
    if (profiles.length === 0) {
      return res.status(404).json({ message: 'Associate profile not found.' });
    }

    const { rows: attempts } = await pool.query(
      `SELECT aa.*, a.title AS assessment_title, a.category, a.pass_percentage
       FROM assessment_attempts aa
       JOIN assessments a ON aa.assessment_id = a.id
       WHERE aa.associate_id = $1
       ORDER BY aa.submitted_at DESC, aa.id DESC`,
      [profiles[0].id]
    );

    res.json(
      attempts.map((a) => ({
        ...a,
        score_percentage: Number(a.score_percentage),
        pass_percentage: Number(a.pass_percentage),
        passed: Boolean(a.passed),
      }))
    );
  } catch (err) {
    next(err);
  }
}

async function createAssessment(req, res, next) {
  try {
    const { title, description = '', category, duration_minutes = 15, pass_percentage = 70, is_active = true } = req.body;
    if (!title || !category) {
      return res.status(400).json({ message: 'Title and category are required.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO assessments (title, description, category, duration_minutes, pass_percentage, is_active, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [title.trim(), description, category.trim(), Number(duration_minutes), Number(pass_percentage), Boolean(is_active), req.user.id]
    );
    res.status(201).json({ id: rows[0].id, message: 'Assessment created.' });
  } catch (err) {
    next(err);
  }
}

async function updateAssessment(req, res, next) {
  try {
    const { id } = req.params;
    const { title, description, category, duration_minutes, pass_percentage, is_active } = req.body;
    const result = await pool.query(
      `UPDATE assessments
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           category = COALESCE($3, category),
           duration_minutes = COALESCE($4, duration_minutes),
           pass_percentage = COALESCE($5, pass_percentage),
           is_active = COALESCE($6, is_active)
       WHERE id = $7`,
      [
        title ?? null,
        description ?? null,
        category ?? null,
        duration_minutes ?? null,
        pass_percentage ?? null,
        is_active !== undefined ? Boolean(is_active) : null,
        id,
      ]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Assessment not found.' });
    }
    res.json({ message: 'Assessment updated.' });
  } catch (err) {
    next(err);
  }
}

async function getQuestions(req, res, next) {
  try {
    const { category } = req.query;
    let query = `SELECT q.*, a.title AS assessment_title
                 FROM questions q
                 LEFT JOIN assessments a ON q.assessment_id = a.id`;
    const params = [];
    if (category && category !== 'All') {
      query += ' WHERE q.category = $1';
      params.push(category);
    }
    query += ' ORDER BY q.category ASC, q.id DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function createQuestion(req, res, next) {
  try {
    const {
      assessment_id = null,
      category,
      question_text,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
    } = req.body;

    if (!category || !question_text || !option_a || !option_b || !option_c || !option_d || !correct_option) {
      return res.status(400).json({ message: 'All question fields and correct option are required.' });
    }

    let resolvedAssessmentId = assessment_id;
    if (!resolvedAssessmentId) {
      const { rows: matching } = await pool.query(
        'SELECT id FROM assessments WHERE category = $1 LIMIT 1',
        [category]
      );
      if (matching.length > 0) resolvedAssessmentId = matching[0].id;
    }

    const { rows } = await pool.query(
      `INSERT INTO questions (assessment_id, category, question_text, option_a, option_b, option_c, option_d, correct_option)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [resolvedAssessmentId, category.trim(), question_text.trim(), option_a.trim(), option_b.trim(), option_c.trim(), option_d.trim(), correct_option]
    );

    res.status(201).json({ id: rows[0].id, message: 'Question added successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const { category, question_text, option_a, option_b, option_c, option_d, correct_option } = req.body;

    const result = await pool.query(
      `UPDATE questions
       SET category = COALESCE($1, category),
           question_text = COALESCE($2, question_text),
           option_a = COALESCE($3, option_a),
           option_b = COALESCE($4, option_b),
           option_c = COALESCE($5, option_c),
           option_d = COALESCE($6, option_d),
           correct_option = COALESCE($7, correct_option)
       WHERE id = $8`,
      [
        category ?? null,
        question_text ?? null,
        option_a ?? null,
        option_b ?? null,
        option_c ?? null,
        option_d ?? null,
        correct_option ?? null,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }
    res.json({ message: 'Question updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function deleteQuestion(req, res, next) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM questions WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Question not found.' });
    }
    res.json({ message: 'Question deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAssessments,
  getAssessmentForAttempt,
  submitAssessment,
  getMyAttempts,
  createAssessment,
  updateAssessment,
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
