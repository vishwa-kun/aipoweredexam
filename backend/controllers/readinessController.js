const pool = require('../config/db');
const { calculateAndSyncReadiness } = require('../services/readinessService');

async function getReadinessReports(req, res, next) {
  try {
    const { accountId, associateId, status } = req.query;

    if (req.user.role === 'Associate') {
      const { rows: profiles } = await pool.query(
        'SELECT id FROM associate_profiles WHERE user_id = $1',
        [req.user.id]
      );
      if (profiles.length === 0) return res.json([]);
      const detail = await calculateAndSyncReadiness(profiles[0].id);
      return res.json([detail]);
    }

    const { rows: allProfiles } = await pool.query('SELECT id FROM associate_profiles');
    const results = [];
    for (const p of allProfiles) {
      const report = await calculateAndSyncReadiness(p.id);
      if (report) results.push(report);
    }

    const filtered = results.filter((r) => {
      if (accountId && accountId !== 'All' && String(r.account?.id) !== String(accountId)) {
        return false;
      }
      if (associateId && associateId !== 'All' && String(r.associate.id) !== String(associateId)) {
        return false;
      }
      if (status && status !== 'All' && r.readinessStatus !== status) {
        return false;
      }
      return true;
    });

    res.json(filtered);
  } catch (err) {
    next(err);
  }
}

async function getAssociateReadinessReport(req, res, next) {
  try {
    const { associateId } = req.params;
    const report = await calculateAndSyncReadiness(Number(associateId));
    if (!report) {
      return res.status(404).json({ message: 'Associate not found.' });
    }
    res.json(report);
  } catch (err) {
    next(err);
  }
}

module.exports = { getReadinessReports, getAssociateReadinessReport };
