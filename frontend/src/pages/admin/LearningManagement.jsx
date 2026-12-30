import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ExternalLink, Clock } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

const SKILLS = ['All', 'Java', 'Spring Boot', 'REST API', 'SQL', 'Microservices'];

const emptyForm = {
  skill_name: 'Java',
  topic_name: '',
  description: '',
  revision_notes: '',
  resource_url: '',
  resource_type: 'Documentation',
  estimated_minutes: 30,
};

export default function LearningManagement() {
  const { showToast } = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchResources = () => {
    setLoading(true);
    api
      .get('/learning', { params: { skill: filter } })
      .then((res) => setResources(res.data))
      .catch(() => showToast('Failed to load learning resources', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchResources();
  }, [filter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      skill_name: r.skill_name,
      topic_name: r.topic_name,
      description: r.description || '',
      revision_notes: r.revision_notes || '',
      resource_url: r.resource_url || '',
      resource_type: r.resource_type || 'Documentation',
      estimated_minutes: r.estimated_minutes || 30,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/learning/${editing.id}`, form);
        showToast('Learning resource updated');
      } else {
        await api.post('/learning', form);
        showToast('Learning resource created');
      }
      setModalOpen(false);
      fetchResources();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save resource', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/learning/${deleteTarget.id}`);
      showToast('Resource deleted');
      setDeleteTarget(null);
      fetchResources();
    } catch (err) {
      showToast('Failed to delete resource', 'error');
    }
  };

  return (
    <DashboardLayout title="Learning Resources Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === s
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Resource
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resources.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {r.skill_name}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {r.estimated_minutes} min
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-2">{r.topic_name}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(r)}
                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(r)}
                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-2">{r.description}</p>
              {r.revision_notes && (
                <div className="mt-3 p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs text-slate-700">
                  <strong className="text-slate-900">Revision Notes: </strong>
                  {r.revision_notes}
                </div>
              )}
              {r.resource_url && (
                <a
                  href={r.resource_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline mt-3"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {r.resource_type} Link
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Learning Resource' : 'Add Learning Resource'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Technology / Skill *</label>
              <input
                type="text"
                required
                value={form.skill_name}
                onChange={(e) => setForm({ ...form, skill_name: e.target.value })}
                placeholder="Java, Spring Boot..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Resource Type</label>
              <select
                value={form.resource_type}
                onChange={(e) => setForm({ ...form, resource_type: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Documentation">Documentation</option>
                <option value="YouTube">YouTube</option>
                <option value="Article">Article</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Topic Name *</label>
            <input
              type="text"
              required
              value={form.topic_name}
              onChange={(e) => setForm({ ...form, topic_name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Short Revision Notes</label>
            <textarea
              rows={2}
              value={form.revision_notes}
              onChange={(e) => setForm({ ...form, revision_notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Resource URL</label>
              <input
                type="url"
                value={form.resource_url}
                onChange={(e) => setForm({ ...form, resource_url: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Time (min)</label>
              <input
                type="number"
                min={5}
                value={form.estimated_minutes}
                onChange={(e) => setForm({ ...form, estimated_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Save Resource
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Learning Resource"
        message={`Delete "${deleteTarget?.topic_name}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
