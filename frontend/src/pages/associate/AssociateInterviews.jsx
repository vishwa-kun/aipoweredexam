import { useEffect, useState } from 'react';
import { Calendar, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useToast } from '../../context/ToastContext';

export default function AssociateInterviews() {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [details, setDetails] = useState({});

  useEffect(() => {
    api
      .get('/interviews')
      .then((res) => setInterviews(res.data))
      .catch(() => showToast('Failed to load interviews', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const toggleDetails = async (id) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (!details[id]) {
      try {
        const res = await api.get(`/interviews/${id}`);
        setDetails((prev) => ({ ...prev, [id]: res.data }));
      } catch (err) {
        showToast('Failed to load interview details', 'error');
      }
    }
  };

  return (
    <DashboardLayout title="Mock Interviews & Trainer Feedback">
      {loading ? (
        <LoadingSpinner />
      ) : interviews.length === 0 ? (
        <EmptyState
          title="No Mock Interviews Yet"
          description="When a trainer schedules a mock interview for your target account, it will appear here."
        />
      ) : (
        <div className="space-y-4">
          {interviews.map((mi) => {
            const isExpanded = expandedId === mi.id;
            const detail = details[mi.id];
            return (
              <div key={mi.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">{mi.title}</h3>
                      <StatusBadge status={mi.status} />
                      {mi.percentage !== null && (
                        <StatusBadge status={mi.passed ? 'Passed' : 'Failed'} />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                      <span>Trainer: {mi.trainer_name}</span>
                      {mi.account_name && <span>Account: {mi.account_name}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(mi.scheduled_at).toLocaleString()}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {mi.percentage !== null && (
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Score</p>
                        <p className="text-lg font-bold text-slate-900">{mi.percentage}%</p>
                      </div>
                    )}
                    <button
                      onClick={() => toggleDetails(mi.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      {isExpanded ? 'Hide Details' : 'View Details'}
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mi.feedback && (
                  <div className="mt-4 p-3.5 bg-blue-50/70 border border-blue-100 rounded-lg text-sm text-slate-700 flex items-start gap-2">
                    <MessageSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">Trainer Feedback: </span>
                      {mi.feedback}
                    </div>
                  </div>
                )}

                {isExpanded && detail && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-500 uppercase">Question Breakdown</p>
                    {detail.questions.length === 0 ? (
                      <p className="text-xs text-slate-500">No questions recorded yet.</p>
                    ) : (
                      detail.questions.map((q) => (
                        <div key={q.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-blue-700">{q.skill_topic}</span>
                            <span className="font-bold text-slate-900">
                              {q.awarded_score} / {q.max_score}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-800 mt-1">{q.question_text}</p>
                          {q.associate_answer && (
                            <p className="text-slate-600 mt-1">
                              <strong>Answer:</strong> {q.associate_answer}
                            </p>
                          )}
                          {q.remarks && (
                            <p className="text-slate-600 mt-1">
                              <strong>Remarks:</strong> {q.remarks}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
