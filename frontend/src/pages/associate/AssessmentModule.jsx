import { useEffect, useState } from 'react';
import {
  Play,
  Clock,
  CheckCircle2,
  XCircle,
  Award,
  ArrowLeft,
} from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function AssessmentModule() {
  const { showToast } = useToast();
  const [assessments, setAssessments] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active exam state
  const [activeExam, setActiveExam] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Post-submission result
  const [result, setResult] = useState(null);

  const fetchOverview = async () => {
    try {
      const [aRes, histRes] = await Promise.all([
        api.get('/assessments'),
        api.get('/assessments/my-attempts'),
      ]);
      setAssessments(aRes.data);
      setAttempts(histRes.data);
    } catch (err) {
      showToast('Failed to load assessments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!activeExam || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, secondsLeft]);

  const startAssessment = async (assessmentId) => {
    try {
      const res = await api.get(`/assessments/${assessmentId}/start`);
      if (res.data.questions.length === 0) {
        showToast('No questions available in this assessment yet.', 'info');
        return;
      }
      setActiveExam(res.data);
      setCurrentIdx(0);
      setAnswers({});
      setResult(null);
      setSecondsLeft((res.data.assessment.duration_minutes || 15) * 60);
    } catch (err) {
      showToast('Failed to start assessment', 'error');
    }
  };

  const handleSubmitExam = async () => {
    if (!activeExam || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/assessments/${activeExam.assessment.id}/submit`, { answers });
      setResult(res.data);
      setActiveExam(null);
      showToast(
        res.data.passed
          ? `Passed with ${res.data.scorePercentage}%! Skill verified.`
          : `Completed with ${res.data.scorePercentage}%.`,
        res.data.passed ? 'success' : 'info'
      );
      fetchOverview();
    } catch (err) {
      showToast('Failed to submit assessment', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <DashboardLayout title="Technical Assessments">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  // Exam Runner View
  if (activeExam) {
    const q = activeExam.questions[currentIdx];
    const total = activeExam.questions.length;
    const answeredCount = Object.keys(answers).length;

    return (
      <DashboardLayout title={activeExam.assessment.title}>
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-xs">
            <div className="text-sm font-semibold text-slate-700">
              Question {currentIdx + 1} of {total} • {answeredCount} Answered
            </div>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${
                secondsLeft < 60 ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatTime(secondsLeft)}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <span className="text-xs font-semibold text-blue-600 uppercase">{q.category}</span>
              <h3 className="text-base font-bold text-slate-900 mt-2 mb-5">{q.question_text}</h3>

              <div className="space-y-3">
                {['A', 'B', 'C', 'D'].map((opt) => {
                  const text = q[`option_${opt.toLowerCase()}`];
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm flex items-center gap-3 transition ${
                        selected
                          ? 'bg-blue-50 border-blue-500 text-blue-900 font-semibold'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          selected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {opt}
                      </span>
                      <span>{text}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
                <button
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => i - 1)}
                  className="px-4 py-2 text-sm font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg"
                >
                  Previous
                </button>
                {currentIdx < total - 1 ? (
                  <button
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    onClick={handleSubmitExam}
                    disabled={submitting}
                    className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                  >
                    {submitting ? 'Submitting...' : 'Submit Assessment'}
                  </button>
                )}
              </div>
            </div>

            {/* Question Navigation Palette */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs h-fit">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">Question Navigator</p>
              <div className="grid grid-cols-5 gap-2">
                {activeExam.questions.map((item, idx) => {
                  const isAnswered = Boolean(answers[item.id]);
                  const isCurrent = idx === currentIdx;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-lg text-xs font-bold border transition ${
                        isCurrent
                          ? 'border-blue-600 ring-2 ring-blue-200 bg-blue-600 text-white'
                          : isAnswered
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={handleSubmitExam}
                disabled={submitting}
                className="w-full mt-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
              >
                Finish & Submit
              </button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Post-Submission Result View
  if (result) {
    return (
      <DashboardLayout title="Assessment Results">
        <div className="max-w-3xl mx-auto space-y-6">
          <button
            onClick={() => setResult(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Assessments
          </button>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{result.assessmentTitle}</h2>
                <p className="text-sm text-slate-500">Category: {result.category}</p>
              </div>
              <StatusBadge status={result.passed ? 'Passed' : 'Failed'} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
                <p className="text-xs text-slate-500">Total Questions</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{result.totalQuestions}</p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                <p className="text-xs text-emerald-700">Correct</p>
                <p className="text-2xl font-bold text-emerald-700 mt-1">{result.correctAnswers}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-xl border border-red-200 text-center">
                <p className="text-xs text-red-700">Incorrect</p>
                <p className="text-2xl font-bold text-red-700 mt-1">{result.incorrectAnswers}</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 text-center">
                <p className="text-xs text-blue-700">Score</p>
                <p className="text-2xl font-bold text-blue-700 mt-1">{result.scorePercentage}%</p>
              </div>
            </div>

            {result.skillVerified && (
              <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                <span>
                  <strong>{result.skillVerified}</strong> has been marked as <strong>Verified</strong> on your profile!
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">Answer Review</h3>
            {result.review.map((item, idx) => (
              <div key={item.question_id} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {idx + 1}. {item.question_text}
                  </p>
                  {item.is_correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Your Answer:{' '}
                  <span className={item.is_correct ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                    {item.selected_option || 'Not Answered'}
                  </span>{' '}
                  • Correct Answer:{' '}
                  <span className="text-emerald-700 font-bold">{item.correct_option}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Technical Assessments">
      <div className="space-y-8">
        <div>
          <h2 className="text-base font-bold text-slate-900 mb-1">Available Assessments</h2>
          <p className="text-sm text-slate-500 mb-4">
            Pass a category assessment to verify your technical proficiency and update your readiness score.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assessments.map((a) => (
              <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    {a.category}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-3">{a.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                    <span>{a.question_count} MCQs</span>
                    <span>{a.duration_minutes} mins</span>
                    <span>Pass: {a.pass_percentage}%</span>
                  </div>
                  <button
                    onClick={() => startAssessment(a.id)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start Assessment
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assessment History */}
        <div>
          <h2 className="text-base font-bold text-slate-900 mb-3">My Assessment History</h2>
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-3 px-4">Assessment</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Correct / Total</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Result</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {attempts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        No assessments attempted yet.
                      </td>
                    </tr>
                  ) : (
                    attempts.map((at) => (
                      <tr key={at.id}>
                        <td className="py-3 px-4 font-semibold text-slate-900">{at.assessment_title}</td>
                        <td className="py-3 px-4 text-slate-600">{at.category}</td>
                        <td className="py-3 px-4 text-slate-700">
                          {at.correct_answers} / {at.total_questions}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{at.score_percentage}%</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={at.passed ? 'Passed' : 'Failed'} />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {new Date(at.submitted_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
