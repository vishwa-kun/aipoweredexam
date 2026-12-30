const pool = require('../config/db');

async function getTrainerDashboard(req, res, next) {
  try {
    const trainerId = req.user.id;

    const { rows: pendRows } = await pool.query(
      "SELECT COUNT(*)::int AS pending_interviews FROM mock_interviews WHERE trainer_id = $1 AND status != 'Completed'",
      [trainerId]
    );
    const { rows: compRows } = await pool.query(
      "SELECT COUNT(*)::int AS completed_interviews FROM mock_interviews WHERE trainer_id = $1 AND status = 'Completed'",
      [trainerId]
    );

    const { rows: associates } = await pool.query(
      `SELECT ap.id AS associate_id, u.full_name, u.email, ap.department, ap.experience_level,
              acc.name AS account_name,
              rr.skill_completion_pct, rr.latest_assessment_pct, rr.latest_interview_pct,
              rr.readiness_status, rr.areas_for_improvement
       FROM associate_profiles ap
       JOIN users u ON ap.user_id = u.id
       LEFT JOIN accounts acc ON ap.selected_account_id = acc.id
       LEFT JOIN readiness_reports rr ON rr.associate_id = ap.id
       ORDER BY u.full_name ASC`
    );

    const needsImprovement = associates.filter(
      (a) => a.readiness_status === 'NEEDS IMPROVEMENT' || a.readiness_status === 'PENDING'
    );

    res.json({
      totalAssociates: associates.length,
      pendingInterviews: Number(pendRows[0].pending_interviews),
      completedInterviews: Number(compRows[0].completed_interviews),
      associatesRequiringImprovement: needsImprovement.length,
      associates: associates.map((a) => ({
        ...a,
        skill_completion_pct: Number(a.skill_completion_pct || 0),
        latest_assessment_pct: a.latest_assessment_pct !== null ? Number(a.latest_assessment_pct) : null,
        latest_interview_pct: a.latest_interview_pct !== null ? Number(a.latest_interview_pct) : null,
        readiness_status: a.readiness_status || 'PENDING',
      })),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTrainerDashboard };
