import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = ['Java', 'Spring Boot', 'REST API', 'SQL', 'Microservices'];

const emptyQ = {
  category: 'Java',
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'A',
};

const emptyAssess = {
  title: '',
  description: '',
  category: 'Java',
  duration_minutes: 15,
  pass_percentage: 70,
  is_active: true,
};

export default function QuestionsManagement() {
  const { showToast } = useToast();
  const [assessments, setAssessments] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState('All');

  const [qModalOpen, setQModalOpen] = useState(false);
  const [editingQ, setEditingQ] = useState(null);
  const [qForm, setQForm] = useState(emptyQ);

  const [aModalOpen, setAModalOpen] = useState(false);
  const [editingA, setEditingA] = useState(null);
  const [aForm, setAForm] = useState(emptyAssess);

  const [deleteQ, setDeleteQ] = useState(null);

  const fetchData = async () => {
    try {
      const [aRes, qRes] = await Promise.all([
        api.get('/assessments'),
        api.get('/assessments/questions/all', { params: { category: catFilter } }),
      ]);
      setAssessments(aRes.data);
      setQuestions(qRes.data);
    } catch (err) {
      showToast('Failed to load assessments & questions', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [catFilter]);

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    try {
      if (editingQ) {
        await api.put(`/assessments/questions/${editingQ.id}`, qForm);
        showToast('Question updated');
      } else {
        await api.post('/assessments/questions', qForm);
        showToast('Question added');
      }
      setQModalOpen(false);
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save question', 'error');
    }
  };

  const handleDeleteQuestion = async () => {
    if (!deleteQ) return;
    try {
      await api.delete(`/assessments/questions/${deleteQ.id}`);
      showToast('Question deleted');
      setDeleteQ(null);
      fetchData();
    } catch (err) {
      showToast('Failed to delete question', 'error');
    }
  };

  const handleSaveAssessment = async (e) => {
    e.preventDefault();
    try {
      if (editingA) {
        await api.put(`/assessments/${editingA.id}`, aForm);
        showToast('Assessment updated');
      } else {
        await api.post('/assessments', aForm);
        showToast('Assessment created');
      }
      setAModalOpen(false);
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save assessment', 'error');
    }
  };

  return (
    <DashboardLayout title="Assessments & Question Bank">
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-8">
          {/* Assessments Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Technical Assessments</h2>
                <p className="text-xs text-slate-500">Configure assessment categories, timers, and pass percentages</p>
              </div>
              <button
                onClick={() => {
                  setEditingA(null);
                  setAForm(emptyAssess);
                  setAModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                <Plus className="w-4 h-4" />
                New Assessment
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assessments.map((a) => (
                <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                  <div className="flex items-start justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {a.category}
                    </span>
                    <button
                      onClick={() => {
                        setEditingA(a);
                        setAForm({
                          title: a.title,
                          description: a.description || '',
                          category: a.category,
                          duration_minutes: a.duration_minutes,
                          pass_percentage: a.pass_percentage,
                          is_active: a.is_active,
                        });
                        setAModalOpen(true);
                      }}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">{a.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{a.description}</p>
                  <div className="flex items-center justify-between text-xs text-slate-600 mt-4 pt-3 border-t border-slate-100">
                    <span>{a.question_count} Questions</span>
                    <span>{a.duration_minutes} mins</span>
                    <span className="font-semibold text-emerald-700">Pass: {a.pass_percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Question Bank Section */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap gap-2">
                {['All', ...CATEGORIES].map((c) => (
                  <button
                    key={c}
                    onClick={() => setCatFilter(c)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      catFilter === c
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  setEditingQ(null);
                  setQForm(emptyQ);
                  setQModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                <Plus className="w-4 h-4" />
                Add MCQ Question
              </button>
            </div>

            <div className="space-y-3">
              {questions.map((q) => (
                <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                        {q.category}
                      </span>
                      <p className="text-sm font-semibold text-slate-900 mt-2">{q.question_text}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setEditingQ(q);
                          setQForm({
                            category: q.category,
                            question_text: q.question_text,
                            option_a: q.option_a,
                            option_b: q.option_b,
                            option_c: q.option_c,
                            option_d: q.option_d,
                            correct_option: q.correct_option,
                          });
                          setQModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteQ(q)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs">
                    {['A', 'B', 'C', 'D'].map((opt) => {
                      const val = q[`option_${opt.toLowerCase()}`];
                      const isCorrect = q.correct_option === opt;
                      return (
                        <div
                          key={opt}
                          className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span className="font-bold">{opt}.</span>
                          <span className="flex-1">{val}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Assessment Modal */}
      <Modal
        open={aModalOpen}
        onClose={() => setAModalOpen(false)}
        title={editingA ? 'Edit Assessment' : 'New Assessment'}
      >
        <form onSubmit={handleSaveAssessment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <input
              type="text"
              required
              value={aForm.title}
              onChange={(e) => setAForm({ ...aForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={aForm.description}
              onChange={(e) => setAForm({ ...aForm, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={aForm.category}
                onChange={(e) => setAForm({ ...aForm, category: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (min)</label>
              <input
                type="number"
                min={5}
                value={aForm.duration_minutes}
                onChange={(e) => setAForm({ ...aForm, duration_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pass %</label>
              <input
                type="number"
                min={1}
                max={100}
                value={aForm.pass_percentage}
                onChange={(e) => setAForm({ ...aForm, pass_percentage: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setAModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg">
              Save Assessment
            </button>
          </div>
        </form>
      </Modal>

      {/* Question Modal */}
      <Modal
        open={qModalOpen}
        onClose={() => setQModalOpen(false)}
        title={editingQ ? 'Edit MCQ Question' : 'Add MCQ Question'}
      >
        <form onSubmit={handleSaveQuestion} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select
              value={qForm.category}
              onChange={(e) => setQForm({ ...qForm, category: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Question Text *</label>
            <textarea
              required
              rows={2}
              value={qForm.question_text}
              onChange={(e) => setQForm({ ...qForm, question_text: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {['A', 'B', 'C', 'D'].map((opt) => {
              const field = `option_${opt.toLowerCase()}`;
              return (
                <div key={opt}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Option {opt} *</label>
                  <input
                    type="text"
                    required
                    value={qForm[field]}
                    onChange={(e) => setQForm({ ...qForm, [field]: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              );
            })}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Correct Option *</label>
            <select
              value={qForm.correct_option}
              onChange={(e) => setQForm({ ...qForm, correct_option: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="A">Option A</option>
              <option value="B">Option B</option>
              <option value="C">Option C</option>
              <option value="D">Option D</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setQModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg">
              Save Question
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteQ)}
        title="Delete Question"
        message="Are you sure you want to delete this MCQ question?"
        confirmLabel="Delete"
        onConfirm={handleDeleteQuestion}
        onCancel={() => setDeleteQ(null)}
      />
    </DashboardLayout>
  );
}
