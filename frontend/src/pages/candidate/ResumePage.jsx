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
      <header className="relative overflow-hidden rounded-[26px] border border-[#E8E2DC] bg-[linear-gradient(125deg,#FAF7F4_0%,#FAF7F4_58%,#FAF7F4_100%)] p-5 shadow-[0_12px_34px_rgba(38,33,30,0.05)] sm:p-7 lg:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E2DC] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#CC4E0B]">
            <FileText aria-hidden="true" size={14} />
            Candidate workspace
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#26211E] sm:text-4xl">
            Resume
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#665C56] sm:text-base">
            Keep your latest resume ready to support your next opportunity.
            PDF or DOCX files up to 5 MB are supported.
          </p>
        </div>
      </header>

      {error && (
        <Card className="rounded-2xl border-[#F2C5A7] bg-[#FCEEEB] p-4 text-sm text-[#9E2105]" role="alert">
          <p className="font-semibold">There was a problem with your resume.</p>
          <p className="mt-1">{error}</p>
        </Card>
      )}
      {success && (
        <Card className="flex items-center gap-3 rounded-2xl border-[#FDF1E8] bg-[#F4F1EE] p-4 text-sm text-[#CC4E0B]" role="status">
          <CheckCircle aria-hidden="true" size={19} />
          {success}
        </Card>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="flex h-full flex-col rounded-2xl border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)] sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
              <Upload aria-hidden="true" size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-[#26211E]">Upload a resume</h2>
              <p className="mt-1 text-sm text-[#665C56]">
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
                  ? 'border-[#CC4E0B] bg-[#FDF1E8]'
                  : 'border-[#E8E2DC] bg-[#F4F1EE] hover:border-[#CC4E0B] hover:bg-[#FDF1E8]'
              }`}
              htmlFor="resume-file"
              onDragLeave={() => setDragging(false)}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDrop={handleDrop}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#CC4E0B] shadow-sm">
                <Upload aria-hidden="true" size={22} />
              </span>
              <span className="text-sm font-semibold text-[#26211E]">
                Drag a file here, or <span className="text-[#CC4E0B]">browse</span>
              </span>
              <span className="mt-1 text-xs text-[#665C56]">
                PDF or DOCX · 5 MB maximum
              </span>
            </label>
            {file && (
              <div className="mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-[#E8E2DC] bg-[#F4F1EE] p-3">
                <FileText className="shrink-0 text-[#CC4E0B]" size={19} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-[#26211E]">{file.name}</p>
                  <p className="mt-0.5 text-xs text-[#665C56]">
                    {getFileType(file.name)} · {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
            )}
            {uploading && (
              <div className="mt-4" role="status">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#665C56]">
                  <span>Uploading your resume</span>
                  <span>Please wait</span>
                </div>
                <div
                  aria-label="Resume upload in progress"
                  className="h-1.5 overflow-hidden rounded-full bg-[#E8E2DC]"
                  role="progressbar"
                >
                  <span className="resume-upload-indicator block h-full w-2/5 rounded-full bg-[#CC4E0B]" />
                </div>
              </div>
            )}
            <Button
              className="mt-4 w-full !rounded-xl !bg-[#CC4E0B] !py-3 !font-semibold !text-white hover:!bg-[#A93E06] disabled:!bg-[#E8E2DC] disabled:!text-[#91867F] disabled:!opacity-100"
              disabled={!file || uploading || removing}
              type="submit"
            >
              {uploading ? 'Uploading...' : 'Upload Resume'}
            </Button>
          </form>
        </Card>

        <Card className="flex h-full flex-col rounded-2xl border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
              <FileCheck2 aria-hidden="true" size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-[#26211E]">Current resume</h2>
              <p className="mt-1 text-sm text-[#665C56]">
                Your latest uploaded file
              </p>
            </div>
          </div>
          {loading ? (
            <div className="mt-5 flex flex-1 animate-pulse flex-col justify-center gap-3" role="status">
              <span className="sr-only">Loading resume...</span>
              <span className="h-16 rounded-xl bg-[#F4F1EE]" />
              <span className="h-10 w-2/3 rounded-xl bg-[#F4F1EE]" />
            </div>
          ) : resume ? (
            <div className="mt-5 flex flex-1 flex-col justify-center">
              <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4">
                <span className="shrink-0 rounded-xl bg-[#FDF1E8] p-2.5 text-[#CC4E0B]">
                  <FileText aria-hidden="true" size={20} />
                </span>
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-[#26211E]">{resume.fileName}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {getFileType(resume.fileName) && (
                      <span className="rounded-full bg-[#FDF1E8] px-2.5 py-1 text-xs font-semibold text-[#26211E]">
                        {getFileType(resume.fileName)}
                      </span>
                    )}
                    {formatFileSize(resume.fileSize || resume.size) && (
                      <span className="rounded-full bg-[#F4F1EE] px-2.5 py-1 text-xs font-medium text-[#665C56]">
                        {formatFileSize(resume.fileSize || resume.size)}
                      </span>
                    )}
                  </div>
                  {resume.uploadedAt && (
                    <p className="mt-2 text-xs text-[#665C56]">
                      Uploaded {formatDate(resume.uploadedAt)}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  className="inline-flex items-center gap-2 !rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
                  disabled={downloading || removing}
                  onClick={handleDownload}
                  type="button"
                >
                  <Download size={16} aria-hidden="true" />
                  {downloading ? 'Preparing...' : 'Download'}
                </Button>
                <Button
                  className="inline-flex items-center gap-2 !rounded-xl !border-[#E8E2DC] !font-semibold !text-[#665C56] hover:!bg-[#F4F1EE]"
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
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#CC4E0B]">
                <FileText aria-hidden="true" size={24} />
              </span>
              <p className="mt-4 font-semibold text-[#26211E]">No resume uploaded</p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-[#665C56]">
                Upload your resume to keep it ready for applications.
              </p>
            </div>
          )}
        </Card>
      </div>

      <Card className="rounded-2xl border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)] sm:p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#CC4E0B]">
            Make a strong first impression
          </span>
          <h2 className="mt-2 text-xl font-semibold text-[#26211E]">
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
              className="rounded-xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#E8E2DC] hover:shadow-[0_10px_24px_rgba(38,33,30,0.06)]"
              key={title}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                <Icon aria-hidden="true" size={17} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#26211E]">{title}</p>
              <p className="mt-1 text-xs leading-5 text-[#665C56]">{description}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
