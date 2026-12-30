export default function StatusBadge({ status }) {
  const styles = {
    READY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'NEEDS IMPROVEMENT': 'bg-amber-50 text-amber-700 border-amber-200',
    PENDING: 'bg-slate-100 text-slate-700 border-slate-200',
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
    'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
    Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Unverified: 'bg-amber-50 text-amber-700 border-amber-200',
    Missing: 'bg-red-50 text-red-700 border-red-200',
    Passed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Failed: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}
