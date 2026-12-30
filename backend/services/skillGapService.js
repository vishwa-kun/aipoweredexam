const pool = require('../config/db');

async function analyzeAssociateSkillGap(associateId) {
  const { rows: profiles } = await pool.query(
    `SELECT ap.*, u.full_name, u.email, a.name AS account_name, a.description AS account_description,
            a.min_assessment_pass_pct, a.min_mock_interview_pass_pct, a.status AS account_status
     FROM associate_profiles ap
     JOIN users u ON ap.user_id = u.id
     LEFT JOIN accounts a ON ap.selected_account_id = a.id
     WHERE ap.id = $1`,
    [associateId]
  );

  if (profiles.length === 0) {
    return null;
  }

  const profile = profiles[0];

  const { rows: associateSkills } = await pool.query(
    'SELECT * FROM associate_skills WHERE associate_id = $1 ORDER BY skill_name ASC',
    [associateId]
  );

  if (!profile.selected_account_id) {
    return {
      associateId,
      account: null,
      skillCompletionPct: 0,
      mandatoryTotal: 0,
      mandatoryCompleted: 0,
      availableSkills: associateSkills,
      verifiedSkills: associateSkills.filter((s) => Boolean(s.is_verified)),
      unverifiedSkills: associateSkills.filter((s) => !s.is_verified),
      missingSkills: [],
      mandatorySkills: [],
      optionalSkills: [],
      weakTopics: [],
    };
  }

  const { rows: accountSkills } = await pool.query(
    'SELECT * FROM account_skills WHERE account_id = $1 ORDER BY is_mandatory DESC, skill_name ASC',
    [profile.selected_account_id]
  );

  const assocSkillMap = new Map();
  for (const skill of associateSkills) {
    assocSkillMap.set(skill.skill_name.trim().toLowerCase(), skill);
  }

  const mandatorySkills = [];
  const optionalSkills = [];
  const availableSkills = [];
  const verifiedSkills = [];
  const unverifiedSkills = [];
  const missingSkills = [];
  const weakTopics = [];

  for (const reqSkill of accountSkills) {
    const key = reqSkill.skill_name.trim().toLowerCase();
    const matched = assocSkillMap.get(key);

    const enriched = {
      id: reqSkill.id,
      skill_name: reqSkill.skill_name,
      category: reqSkill.category || reqSkill.skill_name,
      is_mandatory: Boolean(reqSkill.is_mandatory),
      hasSkill: Boolean(matched),
      proficiency: matched ? matched.proficiency : null,
      is_verified: matched ? Boolean(matched.is_verified) : false,
      verified_score: matched ? matched.verified_score : null,
      status: !matched
        ? 'Missing'
        : matched.is_verified
        ? 'Verified'
        : 'Unverified',
    };

    if (enriched.is_mandatory) {
      mandatorySkills.push(enriched);
    } else {
      optionalSkills.push(enriched);
    }

    if (!matched) {
      missingSkills.push(enriched);
      weakTopics.push({
        skill_name: reqSkill.skill_name,
        reason: 'Missing from profile',
        is_mandatory: enriched.is_mandatory,
      });
    } else {
      availableSkills.push(enriched);
      if (matched.is_verified) {
        verifiedSkills.push(enriched);
        if (matched.proficiency === 'Beginner') {
          weakTopics.push({
            skill_name: reqSkill.skill_name,
            reason: 'Beginner proficiency (upgrade recommended)',
            is_mandatory: enriched.is_mandatory,
          });
        }
      } else {
        unverifiedSkills.push(enriched);
        weakTopics.push({
          skill_name: reqSkill.skill_name,
          reason: 'Self-declared but not verified via assessment',
          is_mandatory: enriched.is_mandatory,
        });
      }
    }
  }

  const mandatoryTotal = mandatorySkills.length;
  const mandatoryCompleted = mandatorySkills.filter((s) => s.is_verified).length;
  const skillCompletionPct =
    mandatoryTotal === 0
      ? 100
      : Number(((mandatoryCompleted / mandatoryTotal) * 100).toFixed(2));

  return {
    associateId,
    account: {
      id: profile.selected_account_id,
      name: profile.account_name,
      description: profile.account_description,
      min_assessment_pass_pct: Number(profile.min_assessment_pass_pct),
      min_mock_interview_pass_pct: Number(profile.min_mock_interview_pass_pct),
      status: profile.account_status,
    },
    skillCompletionPct,
    mandatoryTotal,
    mandatoryCompleted,
    availableSkills,
    verifiedSkills,
    unverifiedSkills,
    missingSkills,
    mandatorySkills,
    optionalSkills,
    weakTopics,
    allAssociateSkills: associateSkills,
  };
}

module.exports = { analyzeAssociateSkillGap };
