import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';

const emptyAccountForm = {
  name: '',
  description: '',
  min_assessment_pass_pct: 70,
  min_mock_interview_pass_pct: 70,
  status: 'Active',
};

export default function AccountsManagement() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState(emptyAccountForm);

  const [skillsModalAccount, setSkillsModalAccount] = useState(null);
  const [newSkill, setNewSkill] = useState({ skill_name: '', is_mandatory: true, category: '' });

  const [associatesModal, setAssociatesModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchAccounts = async () => {
    try {
      const res = await api.get('/accounts');
      setAccounts(res.data);
      if (skillsModalAccount) {
        const refreshed = res.data.find((a) => a.id === skillsModalAccount.id);
        if (refreshed) setSkillsModalAccount(refreshed);
      }
    } catch (err) {
      showToast('Failed to load client accounts', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const openCreate = () => {
    setEditingAccount(null);
    setForm(emptyAccountForm);
    setAccountModalOpen(true);
  };

  const openEdit = (acc) => {
    setEditingAccount(acc);
    setForm({
      name: acc.name,
      description: acc.description || '',
      min_assessment_pass_pct: acc.min_assessment_pass_pct,
      min_mock_interview_pass_pct: acc.min_mock_interview_pass_pct,
      status: acc.status,
    });
    setAccountModalOpen(true);
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    try {
      if (editingAccount) {
        await api.put(`/accounts/${editingAccount.id}`, form);
        showToast('Client account updated');
      } else {
        await api.post('/accounts', form);
        showToast('Client account created');
      }
      setAccountModalOpen(false);
      fetchAccounts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save account', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/accounts/${deleteTarget.id}`);
      showToast('Client account deleted');
      setDeleteTarget(null);
      fetchAccounts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete account', 'error');
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!skillsModalAccount || !newSkill.skill_name.trim()) return;
    try {
      await api.post(`/accounts/${skillsModalAccount.id}/skills`, {
        skill_name: newSkill.skill_name.trim(),
        is_mandatory: newSkill.is_mandatory,
        category: newSkill.category.trim() || newSkill.skill_name.trim(),
      });
      setNewSkill({ skill_name: '', is_mandatory: true, category: '' });
      showToast('Skill added to account');
      fetchAccounts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add skill', 'error');
    }
  };

  const handleToggleMandatory = async (skill) => {
    try {
      await api.put(`/accounts/${skillsModalAccount.id}/skills/${skill.id}`, {
        is_mandatory: !skill.is_mandatory,
      });
      showToast('Skill requirement updated');
      fetchAccounts();
    } catch (err) {
      showToast('Failed to update skill', 'error');
    }
  };

  const handleRemoveSkill = async (skillId) => {
    try {
      await api.delete(`/accounts/${skillsModalAccount.id}/skills/${skillId}`);
      showToast('Skill removed from account');
      fetchAccounts();
    } catch (err) {
      showToast('Failed to remove skill', 'error');
    }
  };

  const openAssignedAssociates = async (acc) => {
    try {
      const res = await api.get(`/accounts/${acc.id}`);
      setAssociatesModal(res.data);
    } catch (err) {
      showToast('Failed to load assigned associates', 'error');
    }
  };

  return (
    <DashboardLayout title="Client Accounts Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Client Accounts & Skill Requirements</h2>
          <p className="text-sm text-slate-500">
            Configure client accounts, readiness thresholds, and mandatory/optional technologies.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition shadow-xs"
        >
          <Plus className="w-4 h-4" />
          New Client Account
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : accounts.length === 0 ? (
        <EmptyState
          title="No client accounts yet"
          description="Create your first client account to define required technical skills and pass marks."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-bold text-slate-900">{acc.name}</h3>
                      <StatusBadge status={acc.status} />
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5">{acc.description || 'No description'}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(acc)}
                      title="Edit Account"
                      className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(acc)}
                      title="Delete Account"
                      className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">Min Assessment Pass</span>
                    <span className="font-semibold text-slate-900">{acc.min_assessment_pass_pct}%</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Min Mock Interview Pass</span>
                    <span className="font-semibold text-slate-900">{acc.min_mock_interview_pass_pct}%</span>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Required Technologies ({acc.skills?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(acc.skills || []).map((s) => (
                      <span
                        key={s.id}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border ${
                          s.is_mandatory
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {s.skill_name}
                        <span className="text-[10px] opacity-75">
                          ({s.is_mandatory ? 'Mandatory' : 'Optional'})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-100">
                <button
                  onClick={() => openAssignedAssociates(acc)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600"
                >
                  <Users className="w-4 h-4" />
                  {acc.associate_count} Assigned Associates
                </button>
                <button
                  onClick={() => setSkillsModalAccount(acc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Manage Skills
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Account Modal */}
      <Modal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        title={editingAccount ? 'Edit Client Account' : 'Create Client Account'}
      >
        <form onSubmit={handleSaveAccount} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Account Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Min Assessment %</label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={form.min_assessment_pass_pct}
                onChange={(e) => setForm({ ...form, min_assessment_pass_pct: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Min Interview %</label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={form.min_mock_interview_pass_pct}
                onChange={(e) => setForm({ ...form, min_mock_interview_pass_pct: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setAccountModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              {editingAccount ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Account Skills Modal */}
      <Modal
        open={Boolean(skillsModalAccount)}
        onClose={() => setSkillsModalAccount(null)}
        title={`Required Skills — ${skillsModalAccount?.name || ''}`}
      >
        <form onSubmit={handleAddSkill} className="flex flex-col sm:flex-row gap-2 mb-5">
          <input
            type="text"
            required
            placeholder="Skill (e.g., Spring Boot)"
            value={newSkill.skill_name}
            onChange={(e) => setNewSkill({ ...newSkill, skill_name: e.target.value })}
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={newSkill.is_mandatory ? 'mandatory' : 'optional'}
            onChange={(e) => setNewSkill({ ...newSkill, is_mandatory: e.target.value === 'mandatory' })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          >
            <option value="mandatory">Mandatory</option>
            <option value="optional">Optional</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
          >
            Add
          </button>
        </form>

        <div className="space-y-2">
          {(skillsModalAccount?.skills || []).length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">No skills configured yet.</p>
          ) : (
            skillsModalAccount.skills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-semibold text-slate-800">{skill.skill_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleMandatory(skill)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
                      skill.is_mandatory
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {skill.is_mandatory ? 'Mandatory' : 'Optional'}
                  </button>
                  <button
                    onClick={() => handleRemoveSkill(skill.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Assigned Associates Modal */}
      <Modal
        open={Boolean(associatesModal)}
        onClose={() => setAssociatesModal(null)}
        title={`Assigned Associates — ${associatesModal?.name || ''}`}
      >
        {associatesModal?.associates?.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">No associates assigned to this account yet.</p>
        ) : (
          <div className="space-y-2.5">
            {associatesModal?.associates?.map((a) => (
              <div
                key={a.associate_id}
                className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{a.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {a.department} • {a.experience_level}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-700">
                    {Number(a.skill_completion_pct || 0)}% Skills
                  </span>
                  <StatusBadge status={a.readiness_status || 'PENDING'} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client Account"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Associated skill requirements will be removed.`}
        confirmLabel="Delete Account"
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
