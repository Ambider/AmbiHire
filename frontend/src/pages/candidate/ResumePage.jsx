import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Lightbulb,
  Trash2,
  Upload,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  downloadCandidateResume,
  getCandidateResume,
  removeCandidateResume,
  uploadCandidateResume,
  validateResumeFile,
} from '../../services/candidate.js';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function formatFileSize(bytes) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;
}

export default function CandidateResumePage() {
  const { user } = useAuth();
  const fileInput = useRef(null);
  const [resume, setResume] = useState(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    getCandidateResume(user.id)
      .then((result) => {
        if (active) setResume(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load your resume.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user.id]);

  function selectFile(selectedFile) {
    const validationError = validateResumeFile(selectedFile);
    setFile(validationError ? null : selectedFile);
    setError(validationError);
    setSuccess('');
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!file) return;

    setUploading(true);
    setError('');
    setSuccess('');
    try {
      const savedResume = await uploadCandidateResume(user.id, file);
      setResume(savedResume);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setSuccess('Resume uploaded successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload() {
    setDownloading(true);
    setError('');
    try {
      const blob = await downloadCandidateResume(user.id, resume);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = resume.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setDownloading(false);
    }
  }

  async function handleRemove() {
    setRemoving(true);
    setError('');
    setSuccess('');
    try {
      await removeCandidateResume(user.id);
      setResume(null);
      setSuccess('Resume removed.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setRemoving(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        description="Keep one current resume on file. Recruiters see the latest version with every application."
        eyebrow="Candidate workspace"
        title="Resume"
      />

      {error && (
        <p
          className="flex items-start gap-2 rounded-lg border border-status-danger-bg bg-status-danger-bg/70 px-3.5 py-2.5 text-[13px] font-medium text-status-danger-text"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
          {error}
        </p>
      )}
      {success && (
        <p
          className="flex items-start gap-2 rounded-lg border border-status-success-bg bg-status-success-bg px-3.5 py-2.5 text-[13px] font-medium text-status-success-text"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
          {success}
        </p>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <Card className="flex h-full flex-col">
          <CardHeader icon={Upload} title="Upload resume" />
          <form className="flex flex-1 flex-col p-5" onSubmit={handleUpload}>
            <input
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              id="resume-file"
              onChange={(event) => selectFile(event.target.files[0])}
              ref={fileInput}
              type="file"
            />
            <label
              className={`flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition-colors ${
                dragging
                  ? 'border-brand bg-brand-tint/60'
                  : 'border-border bg-surface-secondary/40 hover:border-brand/50 hover:bg-brand-tint/40'
              }`}
              htmlFor="resume-file"
              onDragLeave={() => setDragging(false)}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDrop={handleDrop}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-brand shadow-card">
                <Upload aria-hidden="true" size={22} />
              </span>
              <span className="mt-3.5 text-[13.5px] font-semibold text-ink">
                Drag a file here, or <span className="text-brand underline underline-offset-2">browse</span>
              </span>
              <span className="mt-1 text-small text-faint">PDF or DOCX, maximum 5 MB</span>
            </label>

            {file && (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-surface-secondary/50 p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand">
                  <FileText aria-hidden="true" size={17} />
                </span>
                <div className="min-w-0">
                  <p className="break-all text-[13px] font-medium text-ink">{file.name}</p>
                  <p className="mt-0.5 text-[11px] text-faint">{formatFileSize(file.size)}</p>
                </div>
              </div>
            )}

            <Button
              className="mt-auto w-full"
              disabled={!file || uploading || removing}
              size="lg"
              type="submit"
            >
              {uploading ? 'Uploading...' : 'Upload resume'}
            </Button>
          </form>
        </Card>

        <Card className="flex h-full flex-col">
          <CardHeader icon={FileText} title="Current resume" />
          <div className="flex flex-1 flex-col p-5">
            {loading ? (
              <p className="flex flex-1 items-center justify-center text-body text-muted">
                Loading resume...
              </p>
            ) : resume ? (
              <>
                <div className="flex items-start gap-3 rounded-xl border border-border p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
                    <FileText aria-hidden="true" size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="break-all text-[13.5px] font-semibold text-ink">{resume.fileName}</p>
                    <p className="mt-1 text-[11.5px] text-faint">
                      Uploaded {formatDate(resume.uploadedAt)}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-status-success-bg px-2 py-0.5 text-[10.5px] font-semibold text-status-success-text">
                      <CheckCircle2 aria-hidden="true" size={11} />
                      Active on your profile
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Button
                    className="flex-1 sm:flex-none"
                    disabled={downloading || removing}
                    onClick={handleDownload}
                    type="button"
                  >
                    <Download aria-hidden="true" size={16} />
                    {downloading ? 'Preparing...' : 'Download'}
                  </Button>
                  <Button
                    disabled={removing || downloading}
                    onClick={handleRemove}
                    type="button"
                    variant="secondary"
                  >
                    <Trash2 aria-hidden="true" size={16} />
                    {removing ? 'Removing...' : 'Remove'}
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-secondary text-faint">
                  <FileText aria-hidden="true" size={22} />
                </span>
                <p className="mt-3.5 font-display text-[14px] font-semibold text-ink">
                  No resume uploaded
                </p>
                <p className="mt-1 max-w-xs text-body text-muted">
                  Upload a resume to keep it ready for one-click applications.
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader icon={Lightbulb} title="Resume tips" />
        <ul className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            'Keep it concise (1–2 pages max)',
            'Use a clean, ATS-friendly single-column format',
            'Highlight measurable results and key skills',
            'Upload in PDF format for best formatting',
          ].map((tip) => (
            <li className="flex items-start gap-2.5 rounded-lg bg-surface-secondary/50 p-3 text-[12.5px] leading-5 text-muted" key={tip}>
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-accent"
                size={15}
              />
              {tip}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
