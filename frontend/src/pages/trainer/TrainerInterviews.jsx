import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';

export default function TrainerInterviews() {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [associates, setAssociates] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    associate_id: '',
    account_id: '',
    title: '',
    scheduled_at: '',
  });

  const fetchData = async () => {
    try {
      const [intRes, assocRes, accRes] = await Promise.all([
        api.get('/interviews'),
        api.get('/admin/associates'),
        api.get('/accounts'),
      ]);
      setInterviews(intRes.data);
      setAssociates(assocRes.data);
      setAccounts(accRes.data.filter((a) => a.status === 'Active'));
    } catch (err) {
      showToast('Failed to load interviews', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/interviews', form);
      showToast('Mock interview session scheduled');
      setModalOpen(false);
      setForm({ associate_id: '', account_id: '', title: '', scheduled_at: '' });
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to schedule interview', 'error');
    }
  };

  return (
    <DashboardLayout title="Mock Interviews Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Interview Sessions</h2>
          <p className="text-sm text-slate-500">
            Schedule mock interviews, record answers, score questions, and submit evaluations.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Schedule Mock Interview
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : interviews.length === 0 ? (
        <EmptyState
          title="No Mock Interviews Scheduled"
          description="Create a new interview session to evaluate an associate."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interviews.map((mi) => (
            <div key={mi.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={mi.status} />
                  {mi.percentage !== null && (
                    <span className="text-sm font-bold text-slate-900">{mi.percentage}%</span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-3">{mi.title}</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Associate: <span className="font-semibold">{mi.associate_name}</span>
                </p>
                {mi.account_name && (
                  <p className="text-xs text-slate-500 mt-0.5">Account: {mi.account_name}</p>
                )}
                <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(mi.scheduled_at).toLocaleString()}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
                <Link
                  to={`/trainer/interviews/${mi.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg transition"
                >
                  {mi.status === 'Completed' ? 'View / Update Evaluation' : 'Conduct & Evaluate'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Mock Interview">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Associate *</label>
            <select
              required
              value={form.associate_id}
              onChange={(e) => {
                const assoc = associates.find((a) => String(a.associate_id) === e.target.value);
                setForm({
                  ...form,
                  associate_id: e.target.value,
                  account_id: assoc?.selected_account_id ? String(assoc.selected_account_id) : form.account_id,
                });
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="">-- Choose Associate --</option>
              {associates.map((a) => (
                <option key={a.associate_id} value={a.associate_id}>
                  {a.full_name} ({a.account_name || 'No Account'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Client Account</label>
            <select
              value={form.account_id}
              onChange={(e) => setForm({ ...form, account_id: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="">-- Select Account --</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Interview Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., FinTech Java & Microservices Mock Round"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled Date & Time *</label>
            <input
              type="datetime-local"
              required
              value={form.scheduled_at}
              onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg">
              Create Session
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
