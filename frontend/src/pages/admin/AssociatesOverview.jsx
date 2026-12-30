import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FileBarChart2 } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function AssociatesOverview() {
  const { showToast } = useToast();
  const [associates, setAssociates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    api
      .get('/admin/associates')
      .then((res) => setAssociates(res.data))
      .catch(() => showToast('Failed to load associates', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = associates.filter((a) => {
    const matchesSearch =
      a.full_name.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase()) ||
      (a.account_name || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || a.readiness_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <DashboardLayout title="Registered Associates">
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or client account..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
        >
          <option value="All">All Readiness Statuses</option>
          <option value="READY">READY</option>
          <option value="NEEDS IMPROVEMENT">NEEDS IMPROVEMENT</option>
          <option value="PENDING">PENDING</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Associate</th>
                  <th className="py-3.5 px-4">Client Account</th>
                  <th className="py-3.5 px-4">Skills Completion</th>
                  <th className="py-3.5 px-4">Assessment</th>
                  <th className="py-3.5 px-4">Mock Interview</th>
                  <th className="py-3.5 px-4">Readiness</th>
                  <th className="py-3.5 px-4 text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((a) => (
                  <tr key={a.associate_id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{a.full_name}</p>
                      <p className="text-xs text-slate-500">
                        {a.department} • {a.experience_level}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {a.account_name || <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${a.skill_completion_pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">
                          {a.skill_completion_pct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {a.latest_assessment_pct !== null ? `${a.latest_assessment_pct}%` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {a.latest_interview_pct !== null ? `${a.latest_interview_pct}%` : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={a.readiness_status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/readiness-reports?associateId=${a.associate_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <FileBarChart2 className="w-3.5 h-3.5" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
