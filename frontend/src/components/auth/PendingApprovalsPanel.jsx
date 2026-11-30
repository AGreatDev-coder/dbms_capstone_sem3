import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { StatusDot } from '../common/StatusDot';
import { CheckCircle, XCircle, ShieldCheck, Mail, Clock, Key, AlertCircle, RefreshCw, Copy, Check } from 'lucide-react';

export const PendingApprovalsPanel = ({ onApprovalAction }) => {
  const { user } = useAuth();
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionInProgressId, setActionInProgressId] = useState(null);

  // Approval receipt modal state
  const [approvalReceipt, setApprovalReceipt] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadPendingUsers();
  }, []);

  const loadPendingUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/auth/pending-approvals');
      if (res.data?.success) {
        setPendingUsers(res.data.pendingUsers || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load pending registrations.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (applicant) => {
    try {
      setActionInProgressId(applicant.user_id);
      setError('');
      const res = await api.post(`/auth/approve-user/${applicant.user_id}`);
      if (res.data?.success) {
        setApprovalReceipt({
          ...res.data.credentials,
          fullName: `${applicant.first_name} ${applicant.last_name}`,
          facility: applicant.hospital_name || 'Universal System',
        });
        loadPendingUsers();
        if (onApprovalAction) onApprovalAction();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to approve user.');
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleReject = async (applicant) => {
    if (!window.confirm(`Are you sure you want to reject registration for ${applicant.username} (${applicant.role})?`)) {
      return;
    }
    try {
      setActionInProgressId(applicant.user_id);
      setError('');
      const res = await api.post(`/auth/reject-user/${applicant.user_id}`);
      if (res.data?.success) {
        loadPendingUsers();
        if (onApprovalAction) onApprovalAction();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to reject user.');
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleCopyPassword = () => {
    if (approvalReceipt?.tempPassword) {
      navigator.clipboard.writeText(approvalReceipt.tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-rule pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="font-serif text-lg text-ink font-semibold">User Access Verification & Pending Approvals</h3>
            <span className="font-mono text-xs px-2 py-0.5 bg-blood text-white rounded-full">
              {pendingUsers.length} Pending
            </span>
          </div>
          <p className="text-xs text-muted mt-0.5">
            Institutional authorization ledger. Approving an applicant generates a secure temporary password and dispatches credentials to their registered email.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadPendingUsers}
          loading={loading}
          icon={RefreshCw}
        >
          Refresh Ledger
        </Button>
      </div>

      {error && (
        <div className="p-3 border border-blood/40 bg-blood-soft/20 text-blood font-mono text-xs rounded-[2px] flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table of pending applicants */}
      {loading ? (
        <div className="py-12 text-center text-xs font-mono text-muted">
          Querying pending registration entries from database...
        </div>
      ) : pendingUsers.length === 0 ? (
        <div className="p-8 border border-dashed border-rule text-center bg-paper rounded-[2px] space-y-2">
          <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto" />
          <h4 className="font-serif text-sm font-semibold text-ink">All Applications Processed</h4>
          <p className="text-xs text-muted max-w-md mx-auto">
            There are currently no registration entries awaiting institutional authorization. Newly registered users will queue here automatically.
          </p>
        </div>
      ) : (
        <div className="border border-rule rounded-[2px] overflow-x-auto bg-surface shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-paper border-b border-rule text-muted uppercase text-[10px] font-mono tracking-wider">
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Applicant Name</th>
                <th className="py-2.5 px-3">Username & Email</th>
                <th className="py-2.5 px-3">Facility / Scope</th>
                <th className="py-2.5 px-3">Blood Group</th>
                <th className="py-2.5 px-3">Submission Date</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule font-mono">
              {pendingUsers.map((applicant) => (
                <tr key={applicant.user_id} className="hover:bg-paper/60 transition-colors">
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-[2px] ${
                        applicant.role === 'ADMIN'
                          ? 'bg-purple-100 text-purple-800 border border-purple-300'
                          : applicant.role === 'STAFF'
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : applicant.role === 'DONOR'
                          ? 'bg-red-100 text-red-800 border border-red-300'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      }`}
                    >
                      {applicant.role}
                    </span>
                  </td>

                  <td className="py-3 px-3 font-sans text-ink">
                    <div className="font-medium text-xs">
                      {applicant.first_name} {applicant.last_name}
                    </div>
                    <div className="text-[10px] font-mono text-muted">
                      {applicant.phone || 'No phone'} • {applicant.city || 'N/A'}
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <div className="text-ink font-semibold">{applicant.username}</div>
                    <div className="text-[11px] text-muted flex items-center space-x-1">
                      <Mail className="w-3 h-3 text-muted/60" />
                      <span>{applicant.email}</span>
                    </div>
                  </td>

                  <td className="py-3 px-3 font-sans text-muted">
                    <div>{applicant.hospital_name || 'Universal Registry'}</div>
                    {applicant.job_title && (
                      <div className="text-[10px] font-mono text-ink/70">
                        {applicant.job_title} ({applicant.department || 'N/A'})
                      </div>
                    )}
                    {applicant.donor_type && (
                      <div className="text-[10px] font-mono text-ink/70">
                        Type: {applicant.donor_type}
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-3 font-bold text-blood">
                    {applicant.blood_group}
                  </td>

                  <td className="py-3 px-3 text-muted text-[11px]">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-muted/60" />
                      <span>{applicant.application_date ? new Date(applicant.application_date).toLocaleDateString() : 'Today'}</span>
                    </div>
                  </td>

                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <Button
                        size="sm"
                        variant="primary"
                        loading={actionInProgressId === applicant.user_id}
                        onClick={() => handleApprove(applicant)}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white font-sans text-xs px-2.5 py-1"
                      >
                        Approve & Dispatch
                      </Button>

                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={actionInProgressId === applicant.user_id}
                        onClick={() => handleReject(applicant)}
                        className="text-blood hover:bg-blood-soft/20 text-xs px-2.5 py-1"
                      >
                        Reject
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Approval Receipt Modal */}
      {approvalReceipt && (
        <Modal
          isOpen={true}
          onClose={() => setApprovalReceipt(null)}
          title="Administrative Authorization & Dispatch Receipt"
        >
          <div className="space-y-4 font-sans">
            <div className={`p-3 border rounded-[2px] flex items-start space-x-3 ${
              approvalReceipt.dispatched
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-amber-300 bg-amber-50'
            }`}>
              <CheckCircle className={`w-5 h-5 shrink-0 mt-0.5 ${
                approvalReceipt.dispatched ? 'text-emerald-700' : 'text-amber-700'
              }`} />
              <div>
                <h4 className={`font-semibold text-xs uppercase tracking-wider font-mono ${
                  approvalReceipt.dispatched ? 'text-emerald-900' : 'text-amber-900'
                }`}>
                  {approvalReceipt.dispatched
                    ? 'Authorization Confirmed & Credentials Emailed'
                    : 'Account Approved (Manual Password Share Needed)'}
                </h4>
                <p className={`text-xs mt-0.5 ${
                  approvalReceipt.dispatched ? 'text-emerald-800' : 'text-amber-800'
                }`}>
                  The account for <strong>{approvalReceipt.fullName}</strong> ({approvalReceipt.role}) is now <strong>ACTIVE</strong> in the database.
                  {!approvalReceipt.dispatched && (
                    <span className="block mt-1 font-mono text-[11px]">
                      Email not sent: {approvalReceipt.emailError || 'SMTP_USER / SMTP_PASS not configured on server.'}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="bg-paper border border-rule p-4 space-y-3 font-mono text-xs">
              <div className="flex justify-between border-b border-rule/60 pb-1.5">
                <span className="text-muted">Username:</span>
                <span className="font-semibold text-ink">{approvalReceipt.username}</span>
              </div>

              <div className="flex justify-between border-b border-rule/60 pb-1.5">
                <span className="text-muted">
                  {approvalReceipt.dispatched ? 'Email Delivered To:' : 'Target Email (Pending SMTP):'}
                </span>
                <span className="text-ink">{approvalReceipt.email}</span>
              </div>

              <div className="flex justify-between border-b border-rule/60 pb-1.5">
                <span className="text-muted">Role Assigned:</span>
                <span className="font-bold text-blood">{approvalReceipt.role}</span>
              </div>

              <div className="flex justify-between border-b border-rule/60 pb-1.5 items-center">
                <span className="text-muted flex items-center space-x-1">
                  <Key className="w-3.5 h-3.5 text-blood" />
                  <span>Generated Password:</span>
                </span>
                <div className="flex items-center space-x-2">
                  <code className="px-2 py-0.5 bg-surface border border-rule font-bold text-blood tracking-wider">
                    {approvalReceipt.tempPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="p-1 hover:bg-surface border border-rule rounded-[2px] text-muted hover:text-ink"
                    title="Copy Password"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-between pt-1 text-[11px]">
                <span className="text-muted">Approved By:</span>
                <span className="text-ink">{approvalReceipt.approvedBy}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                variant="primary"
                onClick={() => setApprovalReceipt(null)}
                className="w-full sm:w-auto"
              >
                Close Receipt
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
