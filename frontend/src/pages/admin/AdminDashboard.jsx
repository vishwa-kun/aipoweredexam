import { useEffect, useState } from 'react';
import {
  Building2,
  Users,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

const PIE_COLORS = ['#10b981', '#f59e0b', '#94a3b8'];

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setStats(res.data))
      .catch((err) => showToast(err.response?.data?.message || 'Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <LoadingSpinner label="Loading organization metrics..." />
      </DashboardLayout>
    );
  }

  const readinessData = [
    { name: 'Ready', value: stats?.readyCount || 0 },
    { name: 'Needs Improvement', value: stats?.needsImprovementCount || 0 },
    { name: 'Pending', value: stats?.pendingCount || 0 },
  ];

  return (
    <DashboardLayout title="Admin Dashboard">
      <div className="space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard
            title="Client Accounts"
            value={stats.totalAccounts}
            subtitle={`${stats.activeAccounts} active`}
            icon={Building2}
            color="blue"
          />
          <StatCard
            title="Associates"
            value={stats.totalAssociates}
            subtitle="Registered talent"
            icon={Users}
            color="indigo"
          />
          <StatCard
            title="Trainers"
            value={stats.totalTrainers}
            subtitle="Active evaluators"
            icon={UserCheck}
            color="slate"
          />
          <StatCard
            title="Ready to Deploy"
            value={stats.readyCount}
            subtitle="Met all criteria"
            icon={CheckCircle2}
            color="emerald"
          />
          <StatCard
            title="Needs Improvement"
            value={stats.needsImprovementCount}
            subtitle={`${stats.pendingCount} pending`}
            icon={AlertTriangle}
            color="amber"
          />
          <StatCard
            title="Avg Assessment"
            value={`${stats.overallAssessmentPerformance.avgScore}%`}
            subtitle={`${stats.overallAssessmentPerformance.passRate}% pass rate`}
            icon={Award}
            color="blue"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Associate Readiness Distribution
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Live deployment readiness across all registered associates
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={readinessData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {readinessData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Assessment Performance by Technology
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Average MCQ scores across core technical categories
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.categoryPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="avgScore" name="Avg Score (%)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Account-wise Readiness */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Client Account Readiness Pipeline
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Breakdown of associates assigned to each client account
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.accountBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="account_name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="ready_count" name="Ready" stackId="a" fill="#10b981" />
                <Bar dataKey="needs_improvement_count" name="Needs Improvement" stackId="a" fill="#f59e0b" />
                <Bar dataKey="pending_count" name="Pending" stackId="a" fill="#94a3b8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
