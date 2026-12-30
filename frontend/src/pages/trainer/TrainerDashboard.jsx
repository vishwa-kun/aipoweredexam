import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Clock, CheckCircle2, AlertTriangle, Video } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

export default function TrainerDashboard() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/trainer/dashboard')
      .then((res) => setData(res.data))
      .catch(() => showToast('Failed to load trainer dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Trainer Dashboard">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Trainer Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Associates"
            value={data.totalAssociates}
            subtitle="Active talent pool"
            icon={Users}
            color="blue"
          />
          <StatCard
            title="Pending Interviews"
            value={data.pendingInterviews}
            subtitle="Scheduled or in progress"
            icon={Clock}
            color="amber"
          />
          <StatCard
            title="Completed Interviews"
            value={data.completedInterviews}
            subtitle="Evaluations submitted"
            icon={CheckCircle2}
            color="emerald"
          />
          <StatCard
            title="Needs Improvement"
            value={data.associatesRequiringImprovement}
            subtitle="Requiring coaching"
            icon={AlertTriangle}
            color="red"
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Associate Performance & Readiness</h2>
              <p className="text-xs text-slate-500">Monitor associate progress and conduct mock interviews</p>
            </div>
            <Link
              to="/trainer/interviews"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
            >
              <Video className="w-4 h-4" />
              Manage Interviews
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Associate</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Skills</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Interview</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.associates.map((a) => (
                  <tr key={a.associate_id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{a.full_name}</p>
                      <p className="text-xs text-slate-500">{a.department}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{a.account_name || '—'}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{a.skill_completion_pct}%</td>
                    <td className="py-3 px-4 text-slate-700">
                      {a.latest_assessment_pct !== null ? `${a.latest_assessment_pct}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {a.latest_interview_pct !== null ? `${a.latest_interview_pct}%` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={a.readiness_status} />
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
