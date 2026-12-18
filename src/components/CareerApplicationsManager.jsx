import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Briefcase, Calendar, CheckCircle2, Clock, Download, Eye, FileText,
  Mail, MapPin, MessageCircle, Phone, Search, Send, User, X,
} from 'lucide-react';
import { Button, Modal } from './ui';
import AdminPagination from './AdminPagination';
import {
  getCareerApplications, saveCareerApplications, updateCareerApplication,
} from '../services/careerApplicationService';
import { getPdfRecord, getPdfUrl } from '../services/pdfStorage';
import {
  buildApplicationMessage, buildNotificationLinks,
} from '../services/notificationService';

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

const formatSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const Detail = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-2 min-w-0">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
      <p className="truncate text-sm text-gray-800" title={value || ''}>{value || '—'}</p>
    </div>
  </div>
);

export default function CareerApplicationsManager() {
  const [applications, setApplications] = useState(getCareerApplications);
  const [files, setFiles] = useState({});
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [confirmationApp, setConfirmationApp] = useState(null);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const refresh = () => setApplications(getCareerApplications());
    window.addEventListener('storage', refresh);
    window.addEventListener('contentUpdated', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('contentUpdated', refresh);
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (filter !== 'all' && (app.status || 'new') !== filter) return false;
      if (!term) return true;
      return [app.fullName, app.email, app.phone, app.jobTitle, app.jobCategory]
        .some(value => String(value || '').toLowerCase().includes(term));
    });
  }, [applications, filter, search]);

  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  useEffect(() => {
    let active = true;

    Promise.all(paginated.map(async (app) => {
      if (!app.attachmentId) return null;
      try {
        const [record, url] = await Promise.all([
          getPdfRecord(app.attachmentId),
          getPdfUrl(app.attachmentId),
        ]);
        if (!url) return null;
        return [app.id, { url, type: record?.type || '', name: record?.name || app.attachmentName }];
      } catch {
        return null;
      }
    })).then(entries => {
      if (active) setFiles(Object.fromEntries(entries.filter(Boolean)));
    });

    return () => {
      active = false;
    };
  }, [paginated]);

  const setStatus = (app, status) => {
    const updated = applications.map(item => item.id === app.id ? { ...item, status } : item);
    saveCareerApplications(updated);
    setApplications(updated);
    if (selected?.id === app.id) setSelected(updated.find(item => item.id === app.id) || null);
  };

  const openConfirmation = (app) => {
    setConfirmationApp(app);
    setConfirmationMessage(buildApplicationMessage(app));
  };

  const recordConfirmation = (channel) => {
    if (!confirmationApp) return;
    const previous = confirmationApp.confirmation || {};
    const updated = updateCareerApplication(confirmationApp.id, {
      confirmation: {
        ...previous,
        message: confirmationMessage,
        [channel]: new Date().toISOString(),
      },
    });
    if (updated) {
      const next = applications.map(item => item.id === updated.id ? updated : item);
      setApplications(next);
      setConfirmationApp(updated);
    }
  };

  const confirmationLinks = confirmationApp
    ? buildNotificationLinks(confirmationApp, confirmationMessage)
    : { email: '', whatsapp: '' };

  const exportToExcel = () => {
    const headers = [
      'Application ID', 'Full Name', 'Email', 'Phone', 'Experience (Years)',
      'Location', 'Job Title', 'Job Category', 'Submitted At', 'Status',
      'Confirmation via Email', 'Confirmation via WhatsApp',
    ];
    const rows = applications.map(app => ({
      'Application ID': app.id || '',
      'Full Name': app.fullName || '',
      'Email': app.email || '',
      'Phone': app.phone || '',
      'Experience (Years)': app.experience || '',
      'Location': app.location || '',
      'Job Title': app.jobTitle || '',
      'Job Category': app.jobCategory || '',
      'Submitted At': app.submittedAt ? formatDate(app.submittedAt) : '',
      'Status': app.status === 'reviewed' ? 'Reviewed' : 'New',
      'Confirmation via Email': app.confirmation?.email ? formatDate(app.confirmation.email) : 'No',
      'Confirmation via WhatsApp': app.confirmation?.whatsapp ? formatDate(app.confirmation.whatsapp) : 'No',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
    worksheet['!cols'] = headers.map(() => ({ wch: 24 }));
    worksheet['!cols'][1] = { wch: 28 };
    worksheet['!cols'][2] = { wch: 30 };
    worksheet['!cols'][6] = { wch: 34 };
    worksheet['!cols'][8] = { wch: 28 };

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Career Applications');

    const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([output], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `career-applications-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const selectedFile = selected ? files[selected.id] : null;
  const isPdf = selectedFile && (
    /\.pdf$/i.test(selectedFile.name || '')
    || /pdf/i.test(selectedFile.type || '')
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, phone or job…"
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-transparent focus:ring-2 focus:ring-[#e63847]"
          />
        </div>
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#e63847]"
        >
          <option value="all">All applications</option>
          <option value="new">New</option>
          <option value="reviewed">Reviewed</option>
        </select>
        <button
          onClick={exportToExcel}
          disabled={!applications.length}
          className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
        >
          <Download className="h-4 w-4" /> Export to Excel
        </button>
        <span className="text-xs text-gray-500">{filtered.length} application{filtered.length === 1 ? '' : 's'}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white px-5 py-10 text-center">
          <FileText className="mx-auto h-7 w-7 text-gray-300" />
          <p className="mt-2 text-sm text-gray-500">
            {applications.length ? 'No applications match your search.' : 'No career applications received yet.'}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {paginated.map(app => {
              const file = files[app.id];
              const reviewed = app.status === 'reviewed';
              const isExpanded = expandedId === app.id;
              return (
                <div key={app.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-gray-900">{app.fullName || 'Candidate'}</h3>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${reviewed ? 'bg-green-50 text-green-700' : 'bg-[#fff5f6] text-[#e63847]'}`}>
                          {reviewed ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                          {reviewed ? 'Reviewed' : 'New'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Applied for <strong className="text-gray-700">{app.jobTitle || '—'}</strong>
                        {app.email ? ` · ${app.email}` : ''}
                        {' · '}
                        {formatDate(app.submittedAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : app.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#fff5f6] px-2.5 py-1.5 text-xs font-medium text-[#e63847] hover:bg-red-100 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isExpanded ? 'Hide' : 'View All'}
                      </button>
                      <button
                        onClick={() => setSelected(app)}
                        disabled={!file?.url}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#e63847] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c4303c] disabled:opacity-50"
                      >
                        <FileText className="h-3.5 w-3.5" /> Resume
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 border-t border-gray-100 pt-4 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <Detail icon={Mail} label="Email" value={app.email} />
                        <Detail icon={Phone} label="Phone" value={app.phone} />
                        <Detail icon={Briefcase} label="Experience" value={app.experience ? `${app.experience} years` : ''} />
                        <Detail icon={MapPin} label="Location" value={app.location} />
                        <Detail icon={User} label="Application ID" value={app.id} />
                        <Detail icon={FileText} label="Resume" value={`${app.attachmentName || 'File'}${app.attachmentSize ? ` (${formatSize(app.attachmentSize)})` : ''}`} />
                      </div>

                      {app.confirmation && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md bg-green-50 px-3 py-2 text-xs text-green-700">
                          <span className="font-semibold">Confirmation sent</span>
                          {app.confirmation.email && <span>Email: {formatDate(app.confirmation.email)}</span>}
                          {app.confirmation.whatsapp && <span>WhatsApp: {formatDate(app.confirmation.whatsapp)}</span>}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {file?.url && (
                          <a
                            href={file.url}
                            download={app.attachmentName || 'resume.pdf'}
                            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            <Download className="h-3.5 w-3.5" /> Download
                          </a>
                        )}
                        <button
                          onClick={() => openConfirmation(app)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-green-500 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50"
                        >
                          <Send className="h-3.5 w-3.5" /> Send Confirmation
                        </button>
                        <button
                          onClick={() => setStatus(app, reviewed ? 'new' : 'reviewed')}
                          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          {reviewed ? <Clock className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          Mark as {reviewed ? 'New' : 'Reviewed'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <AdminPagination
            page={page}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Resume - ${selected?.fullName || 'Candidate'}`}
        wide
      >
        {selected && (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
              <span className="font-medium text-gray-800">{selected.attachmentName || 'Resume'}</span>
              <span>{formatSize(selected.attachmentSize)}</span>
            </div>

            {selectedFile?.url ? (
              isPdf ? (
                <iframe
                  src={selectedFile.url}
                  title={`Resume of ${selected.fullName || 'candidate'}`}
                  className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white"
                />
              ) : (
                <div className="rounded-lg border border-dashed border-gray-300 px-5 py-12 text-center">
                  <FileText className="mx-auto h-8 w-8 text-gray-300" />
                  <p className="mt-2 text-sm text-gray-600">Word documents cannot be previewed here.</p>
                  <p className="mt-1 text-xs text-gray-400">Download the file to open it in Microsoft Word.</p>
                </div>
              )
            ) : (
              <p className="py-10 text-center text-sm text-gray-500">This resume is no longer available.</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {selectedFile?.url && (
                <a
                  href={selectedFile.url}
                  download={selected.attachmentName || 'resume.pdf'}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#e63847] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c4303c]"
                >
                  <Download className="h-4 w-4" /> Download Resume
                </a>
              )}
              <Button variant="secondary" onClick={() => setSelected(null)}>
                <X className="h-4 w-4" /> Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(confirmationApp)}
        onClose={() => setConfirmationApp(null)}
        title={`Send Confirmation - ${confirmationApp?.fullName || 'Candidate'}`}
      >
        {confirmationApp && (
          <div className="space-y-4">
            <div className="grid gap-2 rounded-lg bg-gray-50 px-4 py-3 text-sm">
              <p><span className="text-gray-500">To:</span> <strong>{confirmationApp.email || 'No email'}</strong></p>
              <p><span className="text-gray-500">Phone:</span> <strong>{confirmationApp.phone || 'No phone'}</strong></p>
              <p><span className="text-gray-500">Role:</span> <strong>{confirmationApp.jobTitle || '—'}</strong></p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirmation message</label>
              <textarea
                value={confirmationMessage}
                onChange={e => setConfirmationMessage(e.target.value)}
                rows={8}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-[#e63847]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {confirmationLinks.email && (
                <a
                  href={confirmationLinks.email}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordConfirmation('email')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#e63847] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c4303c]"
                >
                  <Mail className="h-4 w-4" /> Send via Gmail
                </a>
              )}
              {confirmationLinks.whatsapp && (
                <a
                  href={confirmationLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordConfirmation('whatsapp')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#25d366] px-4 py-2 text-sm font-semibold text-white hover:bg-[#128c3b]"
                >
                  <MessageCircle className="h-4 w-4" /> Send via WhatsApp
                </a>
              )}
              <Button variant="secondary" onClick={() => setConfirmationApp(null)}>
                <X className="h-4 w-4" /> Close
              </Button>
            </div>

            <p className="text-xs text-gray-500">
              This opens Gmail or WhatsApp with the details filled in. Press send there to deliver it.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
