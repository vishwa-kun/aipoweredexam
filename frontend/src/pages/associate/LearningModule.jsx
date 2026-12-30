import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, ExternalLink, Sparkles } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

const SKILLS = ['All', 'Java', 'Spring Boot', 'REST API', 'SQL', 'Microservices'];

export default function LearningModule() {
  const { showToast } = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [skillFilter, setSkillFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchResources = () => {
    api
      .get('/learning', { params: { skill: skillFilter } })
      .then((res) => setResources(res.data))
      .catch(() => showToast('Failed to load learning resources', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchResources();
  }, [skillFilter]);

  const handleToggle = async (r) => {
    const nextStatus = r.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await api.post(`/learning/${r.id}/progress`, { status: nextStatus });
      showToast(`Topic marked as ${nextStatus}`);
      fetchResources();
    } catch (err) {
      showToast('Failed to update progress', 'error');
    }
  };

  const completedCount = resources.filter((r) => r.status === 'Completed').length;
  const progressPct = resources.length > 0 ? Math.round((completedCount / resources.length) * 100) : 0;

  const displayed = resources.filter((r) => {
    if (statusFilter === 'Completed') return r.status === 'Completed';
    if (statusFilter === 'Pending') return r.status !== 'Completed';
    if (statusFilter === 'Recommended') return r.isRecommended;
    return true;
  });

  return (
    <DashboardLayout title="Quick Learning Hub">
      <div className="space-y-6">
        {/* Progress Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Learning Progress</h2>
              <p className="text-sm text-slate-500">
                {completedCount} of {resources.length} topics completed ({progressPct}%)
              </p>
            </div>
            <div className="flex gap-2">
              {['All', 'Recommended', 'Pending', 'Completed'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    statusFilter === st
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mt-4">
            <div
              className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Technology Filter */}
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <button
              key={s}
              onClick={() => setSkillFilter(s)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                skillFilter === s
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayed.map((r) => (
              <div
                key={r.id}
                className={`bg-white border rounded-xl p-5 shadow-xs flex flex-col justify-between ${
                  r.status === 'Completed' ? 'border-emerald-200 bg-emerald-50/10' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {r.skill_name}
                      </span>
                      {r.isRecommended && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          <Sparkles className="w-3 h-3" />
                          Skill Gap Focus
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {r.estimated_minutes} min
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-3">{r.topic_name}</h3>
                  <p className="text-sm text-slate-600 mt-1.5">{r.description}</p>

                  {r.revision_notes && (
                    <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
                      <strong className="text-slate-900">Quick Revision Notes: </strong>
                      {r.revision_notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                  {r.resource_url ? (
                    <a
                      href={r.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open {r.resource_type}
                    </a>
                  ) : (
                    <span />
                  )}

                  <button
                    onClick={() => handleToggle(r)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      r.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    {r.status === 'Completed' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Completed
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4" />
                        Mark Completed
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
