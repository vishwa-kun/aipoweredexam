import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Target,
  Award,
  Video,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AssociateDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/associates/dashboard')
      .then((res) => setData(res.data))
      .catch(() => showToast('Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Associate Dashboard">
        <LoadingSpinner label="Loading your readiness profile..." />
      </DashboardLayout>
    );
  }

  const { readiness, skillGap, pendingTopics, upcomingInterviews } = data;
  const account = readiness?.account;

  const progressChartData = [
    { name: 'Skill Completion', value: readiness?.skillCompletionPct || 0 },
    { name: 'Latest Assessment', value: readiness?.latestAssessmentPct || 0 },
    { name: 'Mock Interview', value: readiness?.latestInterviewPct || 0 },
    { name: 'Learning Progress', value: readiness?.learningProgress?.percentage || 0 },
  ];

  return (
    <DashboardLayout title="Associate Dashboard">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">
                Welcome back, {user?.full_name}
              </h2>
              <StatusBadge status={readiness?.readinessStatus || 'PENDING'} />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Target Client Account:{' '}
              <span className="font-semibold text-slate-900">
                {account ? account.name : 'Not Selected'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/associate/skill-gap"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition"
            >
              Skill Gap Analysis
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/associate/assessments"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition"
            >
              Take Assessment
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Skill Completion"
            value={`${readiness?.skillCompletionPct || 0}%`}
            subtitle={`${readiness?.mandatoryCompleted || 0}/${readiness?.mandatoryTotal || 0} mandatory verified`}
            icon={Target}
            color="blue"
          />
          <StatCard
            title="Latest Assessment"
            value={readiness?.latestAssessmentPct !== null ? `${readiness.latestAssessmentPct}%` : 'Pending'}
            subtitle={account ? `Pass mark: ${account.min_assessment_pass_pct}%` : 'Select account'}
            icon={Award}
            color="indigo"
          />
          <StatCard
            title="Mock Interview"
            value={readiness?.latestInterviewPct !== null ? `${readiness.latestInterviewPct}%` : 'Pending'}
            subtitle={account ? `Pass mark: ${account.min_mock_interview_pass_pct}%` : 'Select account'}
            icon={Video}
            color="emerald"
          />
          <StatCard
            title="Learning Progress"
            value={`${readiness?.learningProgress?.percentage || 0}%`}
            subtitle={`${readiness?.learningProgress?.completedResources || 0}/${readiness?.learningProgress?.totalResources || 0} topics completed`}
            icon={BookOpen}
            color="amber"
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Readiness Metrics Chart */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900 mb-1">Readiness Progress Overview</h3>
            <p className="text-xs text-slate-500 mb-4">Your current scores across all deployment criteria</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Score (%)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Required Technologies & Areas for Improvement */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Required Technologies
              </h3>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {(skillGap?.mandatorySkills || []).map((s) => (
                  <span
                    key={s.id}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border ${
                      s.is_verified
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {s.is_verified && <CheckCircle2 className="w-3 h-3" />}
                    {s.skill_name}
                  </span>
                ))}
                {(skillGap?.mandatorySkills || []).length === 0 && (
                  <p className="text-xs text-slate-500">Select a client account in your profile.</p>
                )}
              </div>

              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-6 mb-2">
                Action Items
              </h4>
              <ul className="space-y-2">
                {(readiness?.areasForImprovement || []).length === 0 ? (
                  <li className="text-xs text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    All account readiness requirements met!
                  </li>
                ) : (
                  readiness.areasForImprovement.map((area, i) => (
                    <li key={i} className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      <span>{area}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Pending Learning Topics & Upcoming Interviews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">Pending Learning Topics</h3>
              <Link to="/associate/learning" className="text-xs font-semibold text-blue-600 hover:underline">
                View All
              </Link>
            </div>
            {pendingTopics.length === 0 ? (
              <p className="text-sm text-slate-500">All learning topics completed!</p>
            ) : (
              <div className="space-y-2.5">
                {pendingTopics.map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-[11px] font-semibold text-blue-600">{t.skill_name}</span>
                      <p className="text-sm font-semibold text-slate-800">{t.topic_name}</p>
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">{t.estimated_minutes} min</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">Upcoming Mock Interviews</h3>
              <Link to="/associate/interviews" className="text-xs font-semibold text-blue-600 hover:underline">
                View All
              </Link>
            </div>
            {upcomingInterviews.length === 0 ? (
              <p className="text-sm text-slate-500">No upcoming mock interviews scheduled.</p>
            ) : (
              <div className="space-y-2.5">
                {upcomingInterviews.map((mi) => (
                  <div key={mi.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{mi.title}</p>
                      <p className="text-xs text-slate-500">
                        Trainer: {mi.trainer_name} • {new Date(mi.scheduled_at).toLocaleString()}
                      </p>
                    </div>
                    <StatusBadge status={mi.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
