const pool = require('../config/db');
const { analyzeAssociateSkillGap } = require('./skillGapService');

async function calculateAndSyncReadiness(associateId) {
  const skillGap = await analyzeAssociateSkillGap(associateId);
  if (!skillGap) return null;

  const { rows: profiles } = await pool.query(
    `SELECT ap.*, u.full_name, u.email
     FROM associate_profiles ap
     JOIN users u ON ap.user_id = u.id
     WHERE ap.id = $1`,
    [associateId]
  );
  const associate = profiles[0];

  // Latest submitted assessment attempt
  const { rows: attempts } = await pool.query(
    `SELECT aa.*, a.title AS assessment_title, a.category
     FROM assessment_attempts aa
     JOIN assessments a ON aa.assessment_id = a.id
     WHERE aa.associate_id = $1 AND aa.submitted_at IS NOT NULL
     ORDER BY aa.submitted_at DESC, aa.id DESC`,
    [associateId]
  );

  // Latest completed mock interview evaluation
  const { rows: interviews } = await pool.query(
    `SELECT mi.*, ie.total_score, ie.max_possible_score, ie.percentage, ie.passed, ie.feedback, ie.evaluated_at,
            u.full_name AS trainer_name
     FROM mock_interviews mi
     JOIN interview_evaluations ie ON mi.id = ie.interview_id
     JOIN users u ON mi.trainer_id = u.id
     WHERE mi.associate_id = $1 AND mi.status = 'Completed'
     ORDER BY ie.evaluated_at DESC, mi.id DESC`,
    [associateId]
  );

  // Learning progress summary
  const { rows: learningCounts } = await pool.query(
    `SELECT
       (SELECT COUNT(*)::int FROM learning_resources) AS total_resources,
       (SELECT COUNT(*)::int FROM learning_progress WHERE associate_id = $1 AND status = 'Completed') AS completed_resources`,
    [associateId]
  );

  const latestAttempt = attempts.length > 0 ? attempts[0] : null;
  const latestInterview = interviews.length > 0 ? interviews[0] : null;

  const latestAssessmentPct = latestAttempt ? Number(latestAttempt.score_percentage) : null;
  const latestInterviewPct = latestInterview ? Number(latestInterview.percentage) : null;

  const areas = [];
  let readinessStatus = 'PENDING';

  if (!skillGap.account) {
    readinessStatus = 'PENDING';
    areas.push('Select a target client account');
  } else {
    const minAssess = skillGap.account.min_assessment_pass_pct;
    const minInterview = skillGap.account.min_mock_interview_pass_pct;
    const allMandatoryVerified =
      skillGap.mandatoryTotal === 0 ||
      skillGap.mandatoryCompleted === skillGap.mandatoryTotal;

    if (!allMandatoryVerified) {
      const unverifiedOrMissing = skillGap.mandatorySkills
        .filter((s) => !s.is_verified)
        .map((s) => `${s.skill_name} (${s.status})`);
      areas.push(`Complete & verify mandatory skills: ${unverifiedOrMissing.join(', ')}`);
    }

    if (latestAssessmentPct === null) {
      areas.push('Complete at least one technical assessment');
    } else if (latestAssessmentPct < minAssess) {
      areas.push(
        `Improve assessment score from ${latestAssessmentPct}% to at least ${minAssess}%`
      );
    }

    if (latestInterviewPct === null) {
      areas.push('Complete a mock interview with a trainer');
    } else if (latestInterviewPct < minInterview) {
      areas.push(
        `Improve mock interview score from ${latestInterviewPct}% to at least ${minInterview}%`
      );
    }

    if (latestAssessmentPct === null || latestInterviewPct === null) {
      readinessStatus = 'PENDING';
    } else if (
      allMandatoryVerified &&
      latestAssessmentPct >= minAssess &&
      latestInterviewPct >= minInterview
    ) {
      readinessStatus = 'READY';
    } else {
      readinessStatus = 'NEEDS IMPROVEMENT';
    }
  }

  const areasText = areas.length > 0 ? areas.join('; ') : 'None - All account requirements met';

  // Sync to readiness_reports table using PostgreSQL ON CONFLICT
  await pool.query(
    `INSERT INTO readiness_reports
       (associate_id, account_id, skill_completion_pct, latest_assessment_pct, latest_interview_pct, readiness_status, areas_for_improvement)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (associate_id) DO UPDATE SET
       account_id = EXCLUDED.account_id,
       skill_completion_pct = EXCLUDED.skill_completion_pct,
       latest_assessment_pct = EXCLUDED.latest_assessment_pct,
       latest_interview_pct = EXCLUDED.latest_interview_pct,
       readiness_status = EXCLUDED.readiness_status,
       areas_for_improvement = EXCLUDED.areas_for_improvement,
       generated_at = CURRENT_TIMESTAMP`,
    [
      associateId,
      skillGap.account ? skillGap.account.id : null,
      skillGap.skillCompletionPct,
      latestAssessmentPct,
      latestInterviewPct,
      readinessStatus,
      areasText,
    ]
  );

  return {
    associate: {
      id: associate.id,
      user_id: associate.user_id,
      full_name: associate.full_name,
      email: associate.email,
      phone: associate.phone,
      department: associate.department,
      experience_level: associate.experience_level,
    },
    account: skillGap.account,
    skillCompletionPct: skillGap.skillCompletionPct,
    mandatoryTotal: skillGap.mandatoryTotal,
    mandatoryCompleted: skillGap.mandatoryCompleted,
    verifiedSkills: skillGap.verifiedSkills,
    missingSkills: skillGap.missingSkills,
    unverifiedSkills: skillGap.unverifiedSkills,
    mandatorySkills: skillGap.mandatorySkills,
    optionalSkills: skillGap.optionalSkills,
    latestAssessmentPct,
    latestInterviewPct,
    assessmentHistory: attempts,
    interviewHistory: interviews,
    trainerFeedback: latestInterview ? latestInterview.feedback : null,
    learningProgress: {
      totalResources: Number(learningCounts[0].total_resources),
      completedResources: Number(learningCounts[0].completed_resources),
      percentage:
        learningCounts[0].total_resources > 0
          ? Number(
              (
                (learningCounts[0].completed_resources /
                  learningCounts[0].total_resources) *
                100
              ).toFixed(2)
            )
          : 0,
    },
    readinessStatus,
    areasForImprovement: areas,
  };
}

module.exports = { calculateAndSyncReadiness };
