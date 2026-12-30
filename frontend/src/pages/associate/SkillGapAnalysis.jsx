import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';

export default function SkillGapAnalysis() {
  const { showToast } = useToast();
  const [gap, setGap] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchGap = () => {
    setLoading(true);
    api
      .get('/associates/skill-gap')
      .then((res) => setGap(res.data))
      .catch(() => showToast('Failed to load skill gap analysis', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchGap();
  }, []);

  const handleProficiencyChange = async (skillName, proficiency) => {
    try {
      await api.post('/associates/skills', { skill_name: skillName, proficiency });
      showToast(`Updated ${skillName} proficiency to ${proficiency}`);
      fetchGap();
    } catch (err) {
      showToast('Failed to update proficiency', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Skill Gap Analysis">
        <LoadingSpinner label="Analyzing skill gap..." />
      </DashboardLayout>
    );
  }

  if (!gap?.account) {
    return (
      <DashboardLayout title="Skill Gap Analysis">
        <EmptyState
          title="No Client Account Selected"
          description="Select a target client account in your profile to run a skill gap analysis against its required technologies."
          action={
            <Link
              to="/associate/profile"
              className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg"
            >
              Go to Profile
            </Link>
          }
        />
      </DashboardLayout>
    );
  }

  const allReqSkills = [...gap.mandatorySkills, ...gap.optionalSkills];
  const chartData = allReqSkills.map((s) => ({
    name: s.skill_name,
    score: s.is_verified ? Number(s.verified_score || 80) : s.hasSkill ? 35 : 0,
    status: s.status,
  }));

  return (
    <DashboardLayout title="Skill Gap Analysis">
      <div className="space-y-6">
        {/* Completion Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
                Target Account: {gap.account.name}
              </p>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                {gap.skillCompletionPct}% Mandatory Skill Completion
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {gap.mandatoryCompleted} of {gap.mandatoryTotal} mandatory skills verified via assessment
              </p>
            </div>
            <Link
              to="/associate/assessments"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg self-start"
            >
              <ShieldCheck className="w-4 h-4" />
              Verify Skills via Assessment
            </Link>
          </div>
          <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden mt-4">
            <div
              className="h-full bg-blue-600 transition-all duration-500 rounded-full"
              style={{ width: `${gap.skillCompletionPct}%` }}
            />
          </div>
        </div>

        {/* Summary Buckets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm mb-3">
              <CheckCircle2 className="w-4 h-4" />
              Verified Skills ({gap.verifiedSkills.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gap.verifiedSkills.length === 0 ? (
                <span className="text-xs text-slate-400">None verified yet</span>
              ) : (
                gap.verifiedSkills.map((s) => (
                  <span key={s.id} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-xs font-medium">
                    {s.skill_name}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm mb-3">
              <AlertTriangle className="w-4 h-4" />
              Unverified / Weak ({gap.weakTopics.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gap.weakTopics.length === 0 ? (
                <span className="text-xs text-slate-400">No weak topics</span>
              ) : (
                gap.weakTopics.map((w, idx) => (
                  <span key={idx} className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-md text-xs font-medium">
                    {w.skill_name}
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center gap-2 text-red-700 font-semibold text-sm mb-3">
              <XCircle className="w-4 h-4" />
              Missing Skills ({gap.missingSkills.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gap.missingSkills.length === 0 ? (
                <span className="text-xs text-slate-400">No missing skills</span>
              ) : (
                gap.missingSkills.map((s) => (
                  <span key={s.id} className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-medium">
                    {s.skill_name}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Visual Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Skill Readiness Breakdown</h3>
          <p className="text-xs text-slate-500 mb-4">
            Green = Verified via assessment, Amber = Self-declared (unverified), Red = Missing
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="score" name="Verification / Readiness" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.status === 'Verified'
                          ? '#10b981'
                          : entry.status === 'Unverified'
                          ? '#f59e0b'
                          : '#ef4444'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Skill Table with Proficiency Updater */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Account Requirements Comparison</h3>
            <Link to="/associate/learning" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
              Study Missing Skills <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Technology</th>
                  <th className="py-3 px-4">Requirement</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Your Proficiency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {allReqSkills.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{s.skill_name}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          s.is_mandatory ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.is_mandatory ? 'Mandatory' : 'Optional'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={s.proficiency || ''}
                        onChange={(e) => {
                          if (e.target.value) handleProficiencyChange(s.skill_name, e.target.value);
                        }}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="" disabled>
                          Add proficiency...
                        </option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
