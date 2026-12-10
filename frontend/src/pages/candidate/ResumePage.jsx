import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle,
  Download,
  FileCheck2,
  FileText,
  Lightbulb,
  ShieldCheck,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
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
  if (!Number.isFinite(Number(bytes)) || Number(bytes) < 0) return '';
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;
}

function getFileType(fileName = '') {
  const extension = fileName.split('.').pop()?.toUpperCase();
  return extension && extension !== fileName.toUpperCase()
    ? extension
    : '';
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
    <div className="candidate-resume-page mx-auto max-w-6xl space-y-6">
      <header className="relative overflow-hidden rounded-[26px] border border-[#E2EBEF] bg-[linear-gradient(125deg,#F8FBFC_0%,#F0F7F7_58%,#F2F7FB_100%)] p-5 shadow-[0_12px_34px_rgba(20,43,74,0.05)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9E8ED] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0F7F77]">
            <FileText aria-hidden="true" size={14} />
            Candidate workspace
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#142B4A] sm:text-4xl">
            Resume
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B] sm:text-base">
            Keep your latest resume ready to support your next opportunity.
            PDF or DOCX files up to 5 MB are supported.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#4B8FE8]/[0.07] blur-2xl"
        />
      </header>

      {error && (
        <Card className="rounded-2xl border-[#FECACA] bg-[#FEF7F7] p-4 text-sm text-[#991B1B]" role="alert">
          <p className="font-semibold">There was a problem with your resume.</p>
          <p className="mt-1">{error}</p>
        </Card>
      )}
      {success && (
        <Card className="flex items-center gap-3 rounded-2xl border-[#BBE8C8] bg-[#F0FAF5] p-4 text-sm text-[#176B47]" role="status">
          <CheckCircle aria-hidden="true" size={19} />
          {success}
        </Card>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="flex h-full flex-col rounded-2xl border-[#E5EBF0] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)] sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E5F7F4] text-[#0F7F77]">
              <Upload aria-hidden="true" size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-[#142B4A]">Upload a resume</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Choose a new file or drop it below.
              </p>
            </div>
          </div>
          <form className="mt-4 flex flex-1 flex-col" onSubmit={handleUpload}>
            <input
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              id="resume-file"
              onChange={(event) => selectFile(event.target.files[0])}
              ref={fileInput}
              type="file"
            />
            <label
              className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors ${
                dragging
                  ? 'border-[#0F9D91] bg-[#EAF5F4]'
                  : 'border-[#BFCED9] bg-[#FAFCFD] hover:border-[#0F9D91] hover:bg-[#F3FAF9]'
              }`}
              htmlFor="resume-file"
              onDragLeave={() => setDragging(false)}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDrop={handleDrop}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0F7F77] shadow-sm">
                <Upload aria-hidden="true" size={22} />
              </span>
              <span className="text-sm font-semibold text-[#253449]">
                Drag a file here, or <span className="text-[#0F7F77]">browse</span>
              </span>
              <span className="mt-1 text-xs text-[#64748B]">
                PDF or DOCX · 5 MB maximum
              </span>
            </label>
            {file && (
              <div className="mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-[#DCE9E8] bg-[#F7FBFA] p-3">
                <FileText className="shrink-0 text-[#0F7F77]" size={19} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-[#253449]">{file.name}</p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {getFileType(file.name)} · {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
            )}
            {uploading && (
              <div className="mt-4" role="status">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#52657A]">
                  <span>Uploading your resume</span>
                  <span>Please wait</span>
                </div>
                <div
                  aria-label="Resume upload in progress"
                  className="h-1.5 overflow-hidden rounded-full bg-[#E8EEF2]"
                  role="progressbar"
                >
                  <span className="resume-upload-indicator block h-full w-2/5 rounded-full bg-[#0F9D91]" />
                </div>
              </div>
            )}
            <Button
              className="mt-4 w-full !rounded-xl !bg-[#0F9D91] !py-3 !font-semibold !text-white hover:!bg-[#0D8B81] disabled:!bg-[#E5E7EB] disabled:!text-muted disabled:!opacity-100"
              disabled={!file || uploading || removing}
              type="submit"
            >
              {uploading ? 'Uploading...' : 'Upload Resume'}
            </Button>
          </form>
        </Card>

        <Card className="flex h-full flex-col rounded-2xl border-[#E5EBF0] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FC] text-[#356FC4]">
              <FileCheck2 aria-hidden="true" size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-[#142B4A]">Current resume</h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Your latest uploaded file
              </p>
            </div>
          </div>
          {loading ? (
            <div className="mt-5 flex flex-1 animate-pulse flex-col justify-center gap-3" role="status">
              <span className="sr-only">Loading resume...</span>
              <span className="h-16 rounded-xl bg-[#F0F3F6]" />
              <span className="h-10 w-2/3 rounded-xl bg-[#F0F3F6]" />
            </div>
          ) : resume ? (
            <div className="mt-5 flex flex-1 flex-col justify-center">
              <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#E5EBF0] bg-[#FAFCFD] p-4">
                <span className="shrink-0 rounded-xl bg-[#EAF1FC] p-2.5 text-[#356FC4]">
                  <FileText aria-hidden="true" size={20} />
                </span>
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-[#253449]">{resume.fileName}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {getFileType(resume.fileName) && (
                      <span className="rounded-full bg-[#EAF1FC] px-2.5 py-1 text-xs font-semibold text-[#355D91]">
                        {getFileType(resume.fileName)}
                      </span>
                    )}
                    {formatFileSize(resume.fileSize || resume.size) && (
                      <span className="rounded-full bg-[#F0F3F6] px-2.5 py-1 text-xs font-medium text-[#52657A]">
                        {formatFileSize(resume.fileSize || resume.size)}
                      </span>
                    )}
                  </div>
                  {resume.uploadedAt && (
                    <p className="mt-2 text-xs text-[#64748B]">
                      Uploaded {formatDate(resume.uploadedAt)}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  className="inline-flex items-center gap-2 !rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
                  disabled={downloading || removing}
                  onClick={handleDownload}
                  type="button"
                >
                  <Download size={16} aria-hidden="true" />
                  {downloading ? 'Preparing...' : 'Download'}
                </Button>
                <Button
                  className="inline-flex items-center gap-2 !rounded-xl !border-[#E2E8F0] !font-semibold !text-[#52657A] hover:!bg-[#F5F7FA]"
                  disabled={removing || downloading}
                  onClick={handleRemove}
                  type="button"
                  variant="secondary"
                >
                  <Trash2 aria-hidden="true" size={16} />
                  {removing ? 'Removing...' : 'Remove'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF5F4] text-[#0F7F77]">
                <FileText aria-hidden="true" size={24} />
              </span>
              <p className="mt-4 font-semibold text-[#142B4A]">No resume uploaded</p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-[#64748B]">
                Upload your resume to keep it ready for applications.
              </p>
            </div>
          )}
        </Card>
      </div>

      <Card className="rounded-2xl border-[#E5EBF0] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)] sm:p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F7F77]">
            Make a strong first impression
          </span>
          <h2 className="mt-2 text-xl font-semibold text-[#142B4A]">
            Quick resume tips
          </h2>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icon: FileText,
              title: 'Keep it concise',
              description: 'Aim for one or two focused pages.',
            },
            {
              icon: ShieldCheck,
              title: 'Keep the layout clear',
              description: 'Choose a clean, single-column format.',
            },
            {
              icon: Target,
              title: 'Show your impact',
              description: 'Highlight results, skills and relevant experience.',
            },
            {
              icon: Lightbulb,
              title: 'Check the details',
              description: 'Review your contact information before uploading.',
            },
          ].map(({ icon: Icon, title, description }) => (
            <li
              className="rounded-xl border border-[#E8EEF2] bg-[#FAFCFD] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#C9DDE2] hover:shadow-[0_10px_24px_rgba(20,43,74,0.06)]"
              key={title}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5F7F4] text-[#0F7F77]">
                <Icon aria-hidden="true" size={17} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#253449]">{title}</p>
              <p className="mt-1 text-xs leading-5 text-[#64748B]">{description}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
