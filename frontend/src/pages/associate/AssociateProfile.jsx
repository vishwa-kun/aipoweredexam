import { useEffect, useState } from 'react';
import { Save, Plus, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

export default function AssociateProfile() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    department: '',
    experience_level: 'Junior (1-2 yrs)',
    selected_account_id: '',
    bio: '',
  });
  const [newSkill, setNewSkill] = useState({ skill_name: '', proficiency: 'Beginner' });

  const fetchData = async () => {
    try {
      const [profRes, accRes] = await Promise.all([
        api.get('/associates/profile'),
        api.get('/accounts'),
      ]);
      const p = profRes.data;
      setProfile(p);
      setAccounts(accRes.data.filter((a) => a.status === 'Active' || a.id === p.selected_account_id));
      setForm({
        full_name: p.full_name || '',
        phone: p.phone || '',
        department: p.department || '',
        experience_level: p.experience_level || 'Junior (1-2 yrs)',
        selected_account_id: p.selected_account_id ? String(p.selected_account_id) : '',
        bio: p.bio || '',
      });
    } catch (err) {
      showToast('Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/associates/profile', form);
      showToast('Profile & target account updated');
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile', 'error');
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!newSkill.skill_name.trim()) return;
    try {
      const res = await api.post('/associates/skills', newSkill);
      showToast(res.data.message, 'info');
      setNewSkill({ skill_name: '', proficiency: 'Beginner' });
      fetchData();
    } catch (err) {
      showToast('Failed to add skill', 'error');
    }
  };

  const handleRemoveSkill = async (skillId) => {
    try {
      await api.delete(`/associates/skills/${skillId}`);
      showToast('Skill removed');
      fetchData();
    } catch (err) {
      showToast('Failed to remove skill', 'error');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="My Profile & Technical Skills">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile & Technical Skills">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">Personal & Account Details</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={profile?.email || ''}
                  className="w-full px-3 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Experience Level</label>
                <select
                  value={form.experience_level}
                  onChange={(e) => setForm({ ...form, experience_level: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Fresher">Fresher</option>
                  <option value="Junior (1-2 yrs)">Junior (1-2 yrs)</option>
                  <option value="Mid-Level (3-5 yrs)">Mid-Level (3-5 yrs)</option>
                  <option value="Senior (5+ yrs)">Senior (5+ yrs)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Selected Client Account</label>
                <select
                  value={form.selected_account_id}
                  onChange={(e) => setForm({ ...form, selected_account_id: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="">-- Select Client Account --</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bio / Summary</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
            >
              <Save className="w-4 h-4" />
              Save Profile
            </button>
          </form>
        </div>

        {/* Selected Account Requirements */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-1">Account Skill Requirements</h2>
          <p className="text-xs text-slate-500 mb-4">
            {profile?.account_name || 'No client account selected'}
          </p>
          {(profile?.accountSkills || []).length === 0 ? (
            <p className="text-sm text-slate-500">Select a client account to view required technologies.</p>
          ) : (
            <div className="space-y-2">
              {profile.accountSkills.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  <span className="font-semibold text-slate-800">{s.skill_name}</span>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      s.is_mandatory ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {s.is_mandatory ? 'Mandatory' : 'Optional'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Technical Skills Management */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-1">My Technical Skills</h2>
        <p className="text-xs text-slate-500 mb-4">
          Add your technical skills. Note: Skills must be verified by passing the corresponding category assessment before counting toward readiness.
        </p>

        <form onSubmit={handleAddSkill} className="flex flex-col sm:flex-row gap-3 mb-5 max-w-xl">
          <input
            type="text"
            required
            placeholder="Skill name (e.g., Java, Spring Boot, SQL)"
            value={newSkill.skill_name}
            onChange={(e) => setNewSkill({ ...newSkill, skill_name: e.target.value })}
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={newSkill.proficiency}
            onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Add Skill
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(profile?.skills || []).map((skill) => (
            <div
              key={skill.id}
              className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{skill.skill_name}</span>
                  {skill.is_verified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      <ShieldAlert className="w-3 h-3" />
                      Unverified
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Proficiency: <span className="font-semibold text-slate-700">{skill.proficiency}</span>
                </p>
              </div>
              <button
                onClick={() => handleRemoveSkill(skill.id)}
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
