import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ReadinessReportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [reports, setReports] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [associates, setAssociates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [accountFilter, setAccountFilter] = useState('All');
  const [associateFilter, setAssociateFilter] = useState(searchParams.get('associateId') || 'All');
  const [statusFilter, setStatusFilter] = useState('All');

  const isStaff = user?.role === 'Admin' || user?.role === 'Trainer';

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get('/readiness', {
        params: {
          accountId: accountFilter,
          associateId: associateFilter,
          status: statusFilter,
        },
      });
      setReports(res.data);
    } catch (err) {
      showToast('Failed to load readiness reports', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isStaff) {
      Promise.all([api.get('/accounts'), api.get('/admin/associates')])
        .then(([accRes, assocRes]) => {
          setAccounts(accRes.data);
          setAssociates(assocRes.data);
        })
        .catch(() => {});
    }
  }, [isStaff]);

  useEffect(() => {
    fetchReports();
  }, [accountFilter, associateFilter, statusFilter]);

  const downloadPdf = (report) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.setTextColor(37, 99, 235);
    doc.text('PrepDeploy - Associate Readiness Report', 14, 20);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Associate: ${report.associate.full_name} (${report.associate.email})`, 14, 32);
    doc.text(`Department: ${report.associate.department} | Experience: ${report.associate.experience_level}`, 14, 39);
    doc.text(`Target Client Account: ${report.account?.name || 'Unassigned'}`, 14, 46);
    doc.text(`Final Readiness Status: ${report.readinessStatus}`, 14, 53);

    autoTable(doc, {
      startY: 62,
      head: [['Metric', 'Current Value', 'Account Requirement']],
      body: [
        [
          'Mandatory Skill Completion',
          `${report.skillCompletionPct}% (${report.mandatoryCompleted}/${report.mandatoryTotal})`,
          '100% Verified',
        ],
        [
          'Latest Assessment Score',
          report.latestAssessmentPct !== null ? `${report.latestAssessmentPct}%` : 'Pending',
          report.account ? `${report.account.min_assessment_pass_pct}%` : 'N/A',
        ],
        [
          'Latest Mock Interview Score',
          report.latestInterviewPct !== null ? `${report.latestInterviewPct}%` : 'Pending',
          report.account ? `${report.account.min_mock_interview_pass_pct}%` : 'N/A',
        ],
        [
          'Learning Progress',
          `${report.learningProgress.percentage}% (${report.learningProgress.completedResources}/${report.learningProgress.totalResources} topics)`,
          'Recommended',
        ],
      ],
    });

    const afterMetricsY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text('Skills Breakdown', 14, afterMetricsY);

    doc.setFontSize(10);
    const verifiedList = report.verifiedSkills.map((s) => s.skill_name).join(', ') || 'None';
    const missingList = report.missingSkills.map((s) => s.skill_name).join(', ') || 'None';
    doc.text(`Verified Skills: ${verifiedList}`, 14, afterMetricsY + 7, { maxWidth: 180 });
    doc.text(`Missing Skills: ${missingList}`, 14, afterMetricsY + 16, { maxWidth: 180 });

    if (report.trainerFeedback) {
      doc.text(`Trainer Feedback: ${report.trainerFeedback}`, 14, afterMetricsY + 26, { maxWidth: 180 });
    }

    if (report.areasForImprovement.length > 0) {
      doc.text(
        `Areas Requiring Improvement: ${report.areasForImprovement.join('; ')}`,
        14,
        afterMetricsY + 38,
        { maxWidth: 180 }
      );
    }

    doc.save(`Readiness_Report_${report.associate.full_name.replace(/\s+/g, '_')}.pdf`);
    showToast('PDF report downloaded');
  };

  return (
    <DashboardLayout title="Associate Readiness Reports">
      {isStaff && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Filter by Client Account</label>
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="All">All Accounts</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Filter by Associate</label>
            <select
              value={associateFilter}
              onChange={(e) => setAssociateFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="All">All Associates</option>
              {associates.map((a) => (
                <option key={a.associate_id} value={a.associate_id}>{a.full_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Filter by Readiness Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="All">All Statuses</option>
              <option value="READY">READY</option>
              <option value="NEEDS IMPROVEMENT">NEEDS IMPROVEMENT</option>
              <option value="PENDING">PENDING</option>
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Generating readiness reports..." />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No Matching Readiness Reports"
          description="Try adjusting your filters to view associate readiness reports."
        />
      ) : (
        <div className="space-y-6">
          {reports.map((report) => (
            <div key={report.associate.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-xl font-bold text-slate-900">{report.associate.full_name}</h2>
                    <StatusBadge status={report.readinessStatus} />
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    {report.associate.email} • {report.associate.department} • {report.associate.experience_level}
                  </p>
                  <p className="text-xs font-semibold text-blue-700 mt-1">
                    Target Client Account: {report.account ? report.account.name : 'Not Selected'}
                  </p>
                </div>

                <button
                  onClick={() => downloadPdf(report)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg self-start transition"
                >
                  <Download className="w-4 h-4" />
                  Download PDF Report
                </button>
              </div>

              {/* 4 Key Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-5">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Skill Completion</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">{report.skillCompletionPct}%</p>
                  <p className="text-[11px] text-slate-500">
                    {report.mandatoryCompleted}/{report.mandatoryTotal} mandatory verified
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Latest Assessment</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">
                    {report.latestAssessmentPct !== null ? `${report.latestAssessmentPct}%` : 'Pending'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Required: {report.account?.min_assessment_pass_pct ?? '—'}%
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Mock Interview Score</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">
                    {report.latestInterviewPct !== null ? `${report.latestInterviewPct}%` : 'Pending'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Required: {report.account?.min_mock_interview_pass_pct ?? '—'}%
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-xs text-slate-500">Learning Progress</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">{report.learningProgress.percentage}%</p>
                  <p className="text-[11px] text-slate-500">
                    {report.learningProgress.completedResources}/{report.learningProgress.totalResources} topics
                  </p>
                </div>
              </div>

              {/* Skills & Feedback */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">Verified Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {report.verifiedSkills.length === 0 ? (
                        <span className="text-xs text-slate-400">None</span>
                      ) : (
                        report.verifiedSkills.map((s) => (
                          <span key={s.id} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-xs font-medium">
                            {s.skill_name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">Missing Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {report.missingSkills.length === 0 ? (
                        <span className="text-xs text-slate-400">None</span>
                      ) : (
                        report.missingSkills.map((s) => (
                          <span key={s.id} className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-md text-xs font-medium">
                            {s.skill_name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {report.trainerFeedback && (
                    <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-lg text-xs text-slate-700">
                      <strong className="text-slate-900 block mb-0.5">Latest Trainer Feedback</strong>
                      {report.trainerFeedback}
                    </div>
                  )}

                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                    <strong className="text-slate-900 block mb-1">Areas Requiring Improvement</strong>
                    {report.areasForImprovement.length === 0 ? (
                      <span className="text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> All readiness criteria met!
                      </span>
                    ) : (
                      <ul className="space-y-1 text-amber-800">
                        {report.areasForImprovement.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
