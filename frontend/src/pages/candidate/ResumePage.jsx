import { useEffect, useRef, useState } from 'react';
import { CheckCircle, Download, FileText, Trash2, Upload } from 'lucide-react';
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
    <div className="mx-auto max-w-5xl">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">Resume</h1>
        <p className="mt-1 text-sm text-muted">
          Upload a PDF or DOCX file up to 5 MB.
        </p>
      </header>

      {error && (
        <p className="mb-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="mb-4 text-sm text-primary" role="status">
          {success}
        </p>
      )}

      <div className="grid items-stretch gap-5 md:grid-cols-2">
        <Card className="!border-[#E2E8F0] flex h-full flex-col p-5 sm:p-6">
          <h2 className="font-semibold">Upload Resume</h2>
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
                  ? 'border-primary bg-[#EBF3F9]/30'
                  : 'border-[#CBD5E1] bg-white hover:border-primary hover:bg-[#EBF3F9]/30'
              }`}
              htmlFor="resume-file"
              onDragLeave={() => setDragging(false)}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDrop={handleDrop}
            >
              <Upload className="mb-3 text-primary" size={24} aria-hidden="true" />
              <span className="text-sm font-medium">
                Drag a file here, or <span className="text-primary">browse</span>
              </span>
              <span className="mt-1 text-xs text-muted">PDF or DOCX, max 5 MB</span>
            </label>
            {file && (
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-white p-3">
                <FileText className="shrink-0 text-primary" size={18} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium text-ink">{file.name}</p>
                  <p className="mt-0.5 text-xs text-muted">{formatFileSize(file.size)}</p>
                </div>
              </div>
            )}
            <Button
              className="mt-4 w-full disabled:bg-[#E5E7EB] disabled:text-muted disabled:opacity-100"
              disabled={!file || uploading || removing}
              type="submit"
            >
              {uploading ? 'Uploading...' : 'Upload Resume'}
            </Button>
          </form>
        </Card>

        <Card className="!border-[#E2E8F0] flex h-full flex-col p-5 sm:p-6">
          <h2 className="font-semibold">Current Resume</h2>
          {loading ? (
            <p className="flex flex-1 items-center justify-center text-sm text-muted">
              Loading resume...
            </p>
          ) : resume ? (
            <div className="mt-4 flex flex-1 flex-col justify-center">
              <div className="flex items-start gap-3 rounded-lg border border-[#E2E8F0] p-4">
                <span className="rounded-lg bg-[#EBF3F9] p-2 text-primary">
                  <FileText aria-hidden="true" size={20} />
                </span>
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium text-ink">{resume.fileName}</p>
                  <p className="mt-1 text-xs text-muted">Uploaded {formatDate(resume.uploadedAt)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  className="inline-flex items-center gap-2"
                  disabled={downloading || removing}
                  onClick={handleDownload}
                  type="button"
                >
                  <Download size={16} aria-hidden="true" />
                  {downloading ? 'Preparing...' : 'Download'}
                </Button>
                <Button
                  className="inline-flex items-center gap-2"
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
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EBF3F9] text-primary">
                <FileText aria-hidden="true" size={24} />
              </span>
              <p className="mt-4 font-semibold text-ink">No resume uploaded</p>
              <p className="mt-1 text-sm text-muted">
                Upload your resume to keep it ready for applications.
              </p>
            </div>
          )}
        </Card>
      </div>

      <Card className="!border-[#E2E8F0] mt-5 p-5 sm:p-6">
        <h2 className="font-semibold">Quick Resume Tips</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            'Keep it concise (1–2 pages max)',
            'Use a clean, ATS-friendly single-column format',
            'Highlight measurable results and key skills',
            'Upload in PDF format for best formatting',
          ].map((tip) => (
            <li className="flex items-start gap-2 text-sm text-muted" key={tip}>
              <CheckCircle
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-primary"
                size={17}
              />
              {tip}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
