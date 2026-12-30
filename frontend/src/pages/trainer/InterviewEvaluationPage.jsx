import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, CheckCircle2, ArrowLeft, Save } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function InterviewEvaluationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const [qForm, setQForm] = useState({
    skill_topic: 'Java',
    question_text: '',
    associate_answer: '',
    max_score: 10,
    awarded_score: 8,
    remarks: '',
  });

  const fetchDetails = async () => {
    try {
      const res = await api.get(`/interviews/${id}`);
      setData(res.data);
      if (res.data.evaluation?.feedback) {
        setFeedback(res.data.evaluation.feedback);
      }
    } catch (err) {
      showToast('Failed to load interview details', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/interviews/${id}/questions`, qForm);
      showToast('Interview question recorded');
      setQForm({
        skill_topic: 'Java',
        question_text: '',
        associate_answer: '',
        max_score: 10,
        awarded_score: 8,
        remarks: '',
      });
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add question', 'error');
    }
  };

  const handleUpdateScore = async (qId, awarded_score, remarks) => {
    try {
      await api.put(`/interviews/${id}/questions/${qId}`, { awarded_score: Number(awarded_score), remarks });
      showToast('Question score updated');
      fetchDetails();
    } catch (err) {
      showToast('Failed to update score', 'error');
    }
  };

  const handleDeleteQuestion = async (qId) => {
    try {
      await api.delete(`/interviews/${id}/questions/${qId}`);
      showToast('Question removed');
      fetchDetails();
    } catch (err) {
      showToast('Failed to remove question', 'error');
    }
  };

  const handleSubmitEvaluation = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/interviews/${id}/evaluate`, { feedback });
      showToast(
        `Evaluation submitted! Score: ${res.data.percentage}% (${res.data.passed ? 'Passed' : 'Needs Improvement'})`
      );
      fetchDetails();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit evaluation', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Mock Interview Evaluation">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const { interview, associateSkills, questions, evaluation } = data;
  const totalAwarded = questions.reduce((s, q) => s + q.awarded_score, 0);
  const totalMax = questions.reduce((s, q) => s + q.max_score, 0);
  const livePct = totalMax > 0 ? ((totalAwarded / totalMax) * 100).toFixed(1) : 0;

  return (
    <DashboardLayout title="Mock Interview Evaluation">
      <div className="space-y-6">
        <button
          onClick={() => navigate('/trainer/interviews')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Interviews
        </button>

        {/* Associate & Interview Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold text-slate-900">{interview.title}</h2>
                <StatusBadge status={interview.status} />
              </div>
              <p className="text-sm text-slate-600 mt-1">
                Associate: <span className="font-semibold text-slate-900">{interview.associate_name}</span> ({interview.department} • {interview.experience_level})
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Account: {interview.account_name || 'General'} • Pass Mark: {interview.min_mock_interview_pass_pct}%
              </p>
            </div>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-center min-w-[140px]">
              <p className="text-xs text-blue-700 font-medium">Current Score</p>
              <p className="text-2xl font-bold text-blue-900">{livePct}%</p>
              <p className="text-[11px] text-blue-700">
                {totalAwarded} / {totalMax} pts
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Associate Technical Profile</p>
            <div className="flex flex-wrap gap-1.5">
              {associateSkills.map((s) => (
                <span
                  key={s.id}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                    s.is_verified
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {s.skill_name} ({s.proficiency}) {s.is_verified ? '✓' : ''}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Add Question Form */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Add Interview Question & Score</h3>
          <form onSubmit={handleAddQuestion} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Skill Topic *</label>
                <input
                  type="text"
                  required
                  value={qForm.skill_topic}
                  onChange={(e) => setQForm({ ...qForm, skill_topic: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Awarded Score</label>
                <input
                  type="number"
                  min={0}
                  max={qForm.max_score}
                  step="0.5"
                  value={qForm.awarded_score}
                  onChange={(e) => setQForm({ ...qForm, awarded_score: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Max Score</label>
                <input
                  type="number"
                  min={1}
                  value={qForm.max_score}
                  onChange={(e) => setQForm({ ...qForm, max_score: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Question Asked *</label>
              <input
                type="text"
                required
                value={qForm.question_text}
                onChange={(e) => setQForm({ ...qForm, question_text: e.target.value })}
                placeholder="e.g., Explain Spring Boot auto-configuration internals."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Associate's Answer</label>
                <textarea
                  rows={2}
                  value={qForm.associate_answer}
                  onChange={(e) => setQForm({ ...qForm, associate_answer: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Trainer Remarks</label>
                <textarea
                  rows={2}
                  value={qForm.remarks}
                  onChange={(e) => setQForm({ ...qForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
            >
              <Plus className="w-4 h-4" />
              Record Question
            </button>
          </form>
        </div>

        {/* Recorded Questions List */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">Recorded Questions ({questions.length})</h3>
          {questions.map((q) => (
            <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                    {q.skill_topic}
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-2">{q.question_text}</p>
                  {q.associate_answer && (
                    <p className="text-xs text-slate-600 mt-1">
                      <strong>Answer:</strong> {q.associate_answer}
                    </p>
                  )}
                  {q.remarks && (
                    <p className="text-xs text-slate-600 mt-1">
                      <strong>Remarks:</strong> {q.remarks}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={q.max_score}
                    step="0.5"
                    defaultValue={q.awarded_score}
                    onBlur={(e) => {
                      if (Number(e.target.value) !== q.awarded_score) {
                        handleUpdateScore(q.id, e.target.value, q.remarks);
                      }
                    }}
                    className="w-16 px-2 py-1 text-xs font-bold border border-slate-300 rounded-lg text-center"
                  />
                  <span className="text-xs text-slate-500">/ {q.max_score}</span>
                  <button
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Final Evaluation Submission */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-2">Final Interview Evaluation</h3>
          {evaluation && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Last evaluated on {new Date(evaluation.evaluated_at).toLocaleString()} ({evaluation.percentage}%)
            </div>
          )}
          <form onSubmit={handleSubmitEvaluation} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Overall Trainer Feedback *
              </label>
              <textarea
                required
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Summarize technical strengths, communication clarity, and areas needing improvement..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg"
            >
              <Save className="w-4 h-4" />
              Submit Final Evaluation
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
