const pool = require('../config/db');
const { calculateAndSyncReadiness } = require('../services/readinessService');

async function getDashboardStats(req, res, next) {
  try {
    const { rows: accRows } = await pool.query('SELECT COUNT(*)::int AS total_accounts FROM accounts');
    const { rows: activeAccRows } = await pool.query(
      "SELECT COUNT(*)::int AS active_accounts FROM accounts WHERE status = 'Active'"
    );
    const { rows: assocRows } = await pool.query(
      "SELECT COUNT(*)::int AS total_associates FROM users WHERE role = 'Associate'"
    );
    const { rows: trainerRows } = await pool.query(
      "SELECT COUNT(*)::int AS total_trainers FROM users WHERE role = 'Trainer'"
    );

    const totalAccounts = accRows[0].total_accounts;
    const activeAccounts = activeAccRows[0].active_accounts;
    const totalAssociates = assocRows[0].total_associates;
    const totalTrainers = trainerRows[0].total_trainers;

    // Ensure readiness reports are synced for all associates
    const { rows: profiles } = await pool.query('SELECT id FROM associate_profiles');
    for (const p of profiles) {
      await calculateAndSyncReadiness(p.id);
    }

    const { rows: readinessCounts } = await pool.query(
      `SELECT readiness_status, COUNT(*)::int AS count
       FROM readiness_reports
       GROUP BY readiness_status`
    );

    let readyCount = 0;
    let needsImprovementCount = 0;
    let pendingCount = 0;
    for (const row of readinessCounts) {
      if (row.readiness_status === 'READY') readyCount = Number(row.count);
      else if (row.readiness_status === 'NEEDS IMPROVEMENT') needsImprovementCount = Number(row.count);
      else if (row.readiness_status === 'PENDING') pendingCount = Number(row.count);
    }

    const { rows: perfRows } = await pool.query(
      `SELECT
         COUNT(*)::int AS total_attempts,
         COALESCE(ROUND(AVG(score_percentage)::numeric, 2), 0) AS avg_score,
         COALESCE(SUM(CASE WHEN passed = TRUE THEN 1 ELSE 0 END)::int, 0) AS passed_attempts
       FROM assessment_attempts
       WHERE submitted_at IS NOT NULL`
    );
    const assessmentPerf = perfRows[0];

    const { rows: categoryPerf } = await pool.query(
      `SELECT a.category,
              COUNT(aa.id)::int AS attempts,
              COALESCE(ROUND(AVG(aa.score_percentage)::numeric, 2), 0) AS avg_score
       FROM assessments a
       LEFT JOIN assessment_attempts aa ON aa.assessment_id = a.id AND aa.submitted_at IS NOT NULL
       GROUP BY a.category
       ORDER BY a.category`
    );

    const { rows: accountBreakdown } = await pool.query(
      `SELECT acc.name AS account_name,
              COUNT(ap.id)::int AS total_associates,
              COALESCE(SUM(CASE WHEN rr.readiness_status = 'READY' THEN 1 ELSE 0 END)::int, 0) AS ready_count,
              COALESCE(SUM(CASE WHEN rr.readiness_status = 'NEEDS IMPROVEMENT' THEN 1 ELSE 0 END)::int, 0) AS needs_improvement_count,
              COALESCE(SUM(CASE WHEN ap.id IS NOT NULL AND (rr.readiness_status = 'PENDING' OR rr.readiness_status IS NULL) THEN 1 ELSE 0 END)::int, 0) AS pending_count
       FROM accounts acc
       LEFT JOIN associate_profiles ap ON ap.selected_account_id = acc.id
       LEFT JOIN readiness_reports rr ON rr.associate_id = ap.id
       GROUP BY acc.id, acc.name
       ORDER BY total_associates DESC`
    );

    res.json({
      totalAccounts: Number(totalAccounts),
      activeAccounts: Number(activeAccounts),
      totalAssociates: Number(totalAssociates),
      totalTrainers: Number(totalTrainers),
      readyCount,
      needsImprovementCount,
      pendingCount,
      overallAssessmentPerformance: {
        totalAttempts: Number(assessmentPerf.total_attempts || 0),
        avgScore: Number(assessmentPerf.avg_score || 0),
        passRate:
          assessmentPerf.total_attempts > 0
            ? Number(((assessmentPerf.passed_attempts / assessmentPerf.total_attempts) * 100).toFixed(2))
            : 0,
      },
      categoryPerformance: categoryPerf.map((c) => ({
        category: c.category,
        attempts: Number(c.attempts),
        avgScore: Number(c.avg_score || 0),
      })),
      accountBreakdown: accountBreakdown.map((a) => ({
        account_name: a.account_name,
        total_associates: Number(a.total_associates),
        ready_count: Number(a.ready_count || 0),
        needs_improvement_count: Number(a.needs_improvement_count || 0),
        pending_count: Number(a.pending_count || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function getAllAssociates(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT ap.id AS associate_id, u.id AS user_id, u.full_name, u.email,
              ap.phone, ap.department, ap.experience_level, ap.selected_account_id,
              acc.name AS account_name,
              rr.skill_completion_pct, rr.latest_assessment_pct, rr.latest_interview_pct,
              rr.readiness_status, rr.areas_for_improvement,
              (SELECT COUNT(*)::int FROM associate_skills ask WHERE ask.associate_id = ap.id) AS total_skills,
              (SELECT COUNT(*)::int FROM associate_skills ask WHERE ask.associate_id = ap.id AND ask.is_verified = TRUE) AS verified_skills
       FROM associate_profiles ap
       JOIN users u ON ap.user_id = u.id
       LEFT JOIN accounts acc ON ap.selected_account_id = acc.id
       LEFT JOIN readiness_reports rr ON rr.associate_id = ap.id
       ORDER BY u.full_name ASC`
    );

    res.json(
      rows.map((r) => ({
        ...r,
        skill_completion_pct: Number(r.skill_completion_pct || 0),
        latest_assessment_pct: r.latest_assessment_pct !== null ? Number(r.latest_assessment_pct) : null,
        latest_interview_pct: r.latest_interview_pct !== null ? Number(r.latest_interview_pct) : null,
        readiness_status: r.readiness_status || 'PENDING',
      }))
    );
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardStats, getAllAssociates };
