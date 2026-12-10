import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BriefcaseBusiness,
  Building2,
  Camera,
  ExternalLink,
  FileText,
  Github,
  Globe2,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  getCandidateProfile,
  saveCandidateProfile,
} from '../../services/candidate.js';

const cardClass =
  'candidate-profile-card candidate-profile-enter !rounded-2xl !border-[#E7ECF2] p-5 shadow-[0_5px_20px_rgba(20,43,74,0.04)] sm:p-6';
const emptyEducation = {
  college: { degree: '', institution: '', year: '', score: '' },
  intermediate: { institution: '', year: '', percentage: '' },
  highSchool: { institution: '', year: '', percentage: '' },
};
const educationTiers = [
  {
    key: 'college',
    title: 'College / Graduation',
    fields: [
      ['degree', 'Degree'],
      ['institution', 'College / University'],
      ['year', 'Year'],
      ['score', 'Percentage / CGPA'],
    ],
  },
  {
    key: 'intermediate',
    title: 'Intermediate / 12th',
    fields: [
      ['institution', 'School / Board'],
      ['year', 'Year'],
      ['percentage', 'Percentage'],
    ],
  },
  {
    key: 'highSchool',
    title: 'High School / 10th',
    fields: [
      ['institution', 'School / Board'],
      ['year', 'Year'],
      ['percentage', 'Percentage'],
    ],
  },
];
const emptyProject = {
  title: '',
  techStack: '',
  description: '',
  liveUrl: '',
  githubUrl: '',
};
const emptyCertification = {
  name: '',
  organization: '',
  issueDate: '',
  credentialUrl: '',
};

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

function splitList(value) {
  return (Array.isArray(value) ? value : String(value || '').split(','))
    .map((item) => item.trim())
    .filter(Boolean);
}

function getProfileCompletion(profile) {
  const completedDetails = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.designation?.trim()),
    Boolean(profile.location?.trim()),
    Boolean(profile.phone?.trim()),
    Boolean(profile.summary?.trim()),
    splitList(profile.skills).length > 0,
    Object.values(profile.educationDetails || {}).some(
      (details) =>
        details &&
        Object.values(details).some((value) => String(value || '').trim()),
    ) || Boolean(profile.education?.trim()),
  ].filter(Boolean).length;

  return {
    completed: completedDetails,
    total: 7,
    percentage: Math.round((completedDetails / 7) * 100),
  };
}

function externalUrl(value) {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function formatIssueDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        year: 'numeric',
      }).format(date);
}

function LinkField({ id, label, name, onChange, value }) {
  return (
    <Input
      autoComplete="url"
      id={id}
      label={label}
      name={name}
      onChange={onChange}
      type="url"
      value={value || ''}
    />
  );
}

export default function CandidateProfilePage() {
  const { user } = useAuth();
  const photoInput = useRef(null);
  const cropImageRef = useRef(null);
  const dragRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [cropImageUrl, setCropImageUrl] = useState('');
  const [cropDimensions, setCropDimensions] = useState(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const [basicForm, setBasicForm] = useState({});
  const [educationForm, setEducationForm] = useState(emptyEducation);
  const [projectForm, setProjectForm] = useState(null);
  const [projectIndex, setProjectIndex] = useState(null);
  const [certificationForm, setCertificationForm] = useState(null);
  const [certificationIndex, setCertificationIndex] = useState(null);
  const [skillInput, setSkillInput] = useState('');
  const [editingBasic, setEditingBasic] = useState(false);
  const [editingEducation, setEditingEducation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    getCandidateProfile(user)
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setPhotoUrl(result.photoUrl || '');
        setEducationForm({
          college: { ...emptyEducation.college, ...result.educationDetails?.college },
          intermediate: {
            ...emptyEducation.intermediate,
            ...result.educationDetails?.intermediate,
          },
          highSchool: {
            ...emptyEducation.highSchool,
            ...result.educationDetails?.highSchool,
          },
        });
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to load your profile.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!cropImageUrl) return undefined;
    return () => URL.revokeObjectURL(cropImageUrl);
  }, [cropImageUrl]);

  async function saveProfile(updates) {
    const updatedProfile = { ...profile, ...updates };
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await saveCandidateProfile(user.id, updatedProfile);
      setProfile(updatedProfile);
      setSuccess('Profile changes saved.');
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function startBasicEdit() {
    setBasicForm({
      fullName: profile.fullName || '',
      designation: profile.designation || '',
      location: profile.location || '',
      phone: profile.phone || '',
      gender: profile.gender || '',
      experienceYears: profile.experienceYears || 0,
      summary: profile.summary || '',
      portfolioUrl: profile.portfolioUrl || '',
      linkedinUrl: profile.linkedinUrl || '',
      githubUrl: profile.githubUrl || '',
    });
    setEditingBasic(true);
  }

  async function handleBasicSave(event) {
    event.preventDefault();
    const saved = await saveProfile({
      ...basicForm,
      experienceYears: Number(basicForm.experienceYears) || 0,
    });
    if (saved) setEditingBasic(false);
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Choose a JPG or PNG image.');
      event.target.value = '';
      return;
    }
    setError('');
    setCropImageUrl(URL.createObjectURL(file));
    setCropDimensions(null);
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
    event.target.value = '';
  }

  function handleCropPointerDown(event) {
    if (!cropDimensions || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: cropOffset.x,
      offsetY: cropOffset.y,
    };
  }

  function handleCropPointerMove(event) {
    if (!dragRef.current || !cropDimensions) return;
    const scale =
      Math.max(240 / cropDimensions.width, 240 / cropDimensions.height) *
      cropZoom;
    const maxX = Math.max(0, (cropDimensions.width * scale - 240) / 2);
    const maxY = Math.max(0, (cropDimensions.height * scale - 240) / 2);
    const nextX =
      dragRef.current.offsetX + event.clientX - dragRef.current.pointerX;
    const nextY =
      dragRef.current.offsetY + event.clientY - dragRef.current.pointerY;
    setCropOffset({
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    });
  }

  async function savePhoto() {
    const image = cropImageRef.current;
    if (!image || !cropDimensions) return;

    try {
      const outputSize = 480;
      const scale =
        Math.max(240 / cropDimensions.width, 240 / cropDimensions.height) *
        cropZoom;
      const canvas = document.createElement('canvas');
      canvas.width = outputSize;
      canvas.height = outputSize;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Unable to prepare the cropped photo.');

      context.scale(2, 2);
      context.beginPath();
      context.arc(120, 120, 120, 0, Math.PI * 2);
      context.clip();
      context.drawImage(
        image,
        120 - (cropDimensions.width * scale) / 2 + cropOffset.x,
        120 - (cropDimensions.height * scale) / 2 + cropOffset.y,
        cropDimensions.width * scale,
        cropDimensions.height * scale,
      );
      const croppedPhoto = canvas.toDataURL('image/png');
      if (await saveProfile({ photoUrl: croppedPhoto })) {
        setPhotoUrl(croppedPhoto);
        setCropImageUrl('');
        setCropDimensions(null);
      }
    } catch (cropError) {
      setError(cropError.message || 'Unable to crop the selected photo.');
    }
  }

  function closePhotoCrop() {
    setCropImageUrl('');
    setCropDimensions(null);
    setCropOffset({ x: 0, y: 0 });
    setError('');
  }

  function updateEducationField(tier, field, value) {
    setEducationForm((current) => ({
      ...current,
      [tier]: { ...current[tier], [field]: value },
    }));
  }

  async function handleEducationSave(event) {
    event.preventDefault();
    if (await saveProfile({ educationDetails: educationForm })) {
      setEditingEducation(false);
    }
  }

  async function addSkill(event) {
    event.preventDefault();
    const skill = skillInput.trim();
    const skills = splitList(profile.skills);
    if (!skill || skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      return;
    }
    if (await saveProfile({ skills: [...skills, skill].join(', ') })) {
      setSkillInput('');
    }
  }

  async function removeSkill(skillToRemove) {
    const skills = splitList(profile.skills).filter(
      (skill) => skill !== skillToRemove,
    );
    await saveProfile({ skills: skills.join(', ') });
  }

  function startProjectEdit(index = -1) {
    setProjectIndex(index);
    if (index < 0) {
      setProjectForm(emptyProject);
      return;
    }
    const project = profile.projects[index];
    setProjectForm({
      ...emptyProject,
      ...project,
      techStack: splitList(project.techStack).join(', '),
    });
  }

  async function saveProject(event) {
    event.preventDefault();
    const projects = [...(profile.projects || [])];
    const project = {
      ...projectForm,
      techStack: splitList(projectForm.techStack),
    };
    if (projectIndex < 0) projects.push(project);
    else projects[projectIndex] = project;

    if (await saveProfile({ projects })) {
      setProjectForm(null);
      setProjectIndex(null);
    }
  }

  async function deleteProject(index) {
    const projects = profile.projects.filter((_, itemIndex) => itemIndex !== index);
    await saveProfile({ projects });
  }

  function startCertificationEdit(index = -1) {
    setCertificationIndex(index);
    setCertificationForm(
      index < 0
        ? emptyCertification
        : { ...emptyCertification, ...profile.certifications[index] },
    );
  }

  async function saveCertification(event) {
    event.preventDefault();
    const certifications = [...(profile.certifications || [])];
    if (certificationIndex < 0) certifications.push(certificationForm);
    else certifications[certificationIndex] = certificationForm;

    if (await saveProfile({ certifications })) {
      setCertificationForm(null);
      setCertificationIndex(null);
    }
  }

  async function deleteCertification(index) {
    const certifications = profile.certifications.filter(
      (_, itemIndex) => itemIndex !== index,
    );
    await saveProfile({ certifications });
  }

  function updateCollectionField(setter) {
    return (event) =>
      setter((current) => ({
        ...current,
        [event.target.name]: event.target.value,
      }));
  }

  if (loading) {
    return (
      <div className="candidate-profile-page mx-auto max-w-6xl">
        <Card
          aria-label="Loading profile"
          className="candidate-profile-card space-y-5 !rounded-2xl !border-[#E7ECF2] p-6"
          role="status"
        >
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 rounded-full bg-[#E9EEF3] motion-safe:animate-pulse" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="h-5 w-48 max-w-full rounded bg-[#E9EEF3] motion-safe:animate-pulse" />
              <div className="h-4 w-64 max-w-full rounded bg-[#F0F3F6] motion-safe:animate-pulse" />
            </div>
          </div>
          <span className="sr-only">Loading profile...</span>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="candidate-profile-page mx-auto max-w-6xl">
        <Card
          className="!rounded-2xl !border-[#FECACA] bg-[#FEF7F7] p-5 text-sm text-[#991B1B]"
          role="alert"
        >
          {error || 'Unable to load your profile.'}
        </Card>
      </div>
    );
  }

  const skills = splitList(profile.skills);
  const projects = profile.projects || [];
  const certifications = profile.certifications || [];
  const basicField = updateCollectionField(setBasicForm);
  const projectField = updateCollectionField(setProjectForm);
  const certificationField = updateCollectionField(setCertificationForm);
  const socialLinks = [
    { label: 'Portfolio', url: profile.portfolioUrl, icon: Globe2 },
    { label: 'LinkedIn', url: profile.linkedinUrl, icon: Linkedin },
    { label: 'GitHub', url: profile.githubUrl, icon: Github },
  ];
  const cropBaseScale = cropDimensions
    ? Math.max(240 / cropDimensions.width, 240 / cropDimensions.height)
    : 1;
  const profileCompletion = getProfileCompletion(profile);

  return (
    <div className="candidate-profile-page mx-auto max-w-6xl space-y-6 sm:space-y-7">
      {error && (
        <Card
          className="!rounded-2xl !border-[#FECACA] bg-[#FEF7F7] p-4 text-sm text-[#991B1B]"
          role="alert"
        >
          {error}
        </Card>
      )}
      {success && (
        <Card
          className="!rounded-2xl !border-[#B8E5D2] bg-[#F0FAF5] p-4 text-sm font-medium text-[#176B47]"
          role="status"
        >
          {success}
        </Card>
      )}

      <section className="candidate-profile-enter candidate-profile-hero relative overflow-hidden rounded-[26px] border border-[#E5EDF2] p-5 shadow-[0_14px_36px_rgba(20,43,74,0.1)] sm:p-7 lg:p-8">
        <div className="relative z-10 grid gap-7 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative mx-auto shrink-0 sm:mx-0">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#EAF5F4] text-2xl font-semibold text-[#0F7F77] shadow-[0_8px_24px_rgba(20,43,74,0.15)]">
                  {photoUrl ? (
                    <img
                      alt={`${profile.fullName || 'Profile'} photo`}
                      className="h-full w-full object-cover"
                      src={photoUrl}
                    />
                  ) : (
                    getInitials(profile.fullName)
                  )}
                </div>
                <button
                  aria-label="Upload or change profile photo"
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0F9D91] text-white shadow-md transition duration-200 hover:scale-105 hover:bg-[#0D8B81] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#142B4A]"
                  onClick={() => photoInput.current?.click()}
                  type="button"
                >
                  <Camera aria-hidden="true" size={16} />
                </button>
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0F7F77]">
                  Candidate profile
                </p>
                <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-[#142B4A] sm:text-3xl">
                  {profile.fullName || 'Your name'}
                </h1>
                <p className="mt-1 text-sm font-medium text-[#52657A] sm:text-base">
                  {profile.designation || 'Add a professional headline'}
                </p>
              </div>
            </div>
            <input
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={handlePhotoChange}
              ref={photoInput}
              type="file"
            />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E7ECF2] bg-white/80 px-3 py-2.5 text-sm text-[#52657A]">
                <MapPin aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={16} />
                <span className="truncate">{profile.location || 'Location not added'}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E7ECF2] bg-white/80 px-3 py-2.5 text-sm text-[#52657A]">
                <Mail aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={16} />
                <span className="truncate">{user.email || 'Email not available'}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E7ECF2] bg-white/80 px-3 py-2.5 text-sm text-[#52657A]">
                <Phone aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={16} />
                <span className="truncate">{profile.phone || 'Phone not added'}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E7ECF2] bg-white/80 px-3 py-2.5 text-sm text-[#52657A]">
                <BriefcaseBusiness aria-hidden="true" className="shrink-0 text-[#0F7F77]" size={16} />
                <span>
                  {profile.experienceYears
                    ? `${profile.experienceYears} years experience`
                    : 'Experience not added'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-white/70 bg-white/85 p-4 shadow-sm backdrop-blur">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#253449]">
                    Profile completion
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {profileCompletion.completed} of {profileCompletion.total} core
                    details added
                  </p>
                </div>
                <span className="text-2xl font-semibold tabular-nums tracking-tight text-[#142B4A]">
                  {profileCompletion.percentage}%
                </span>
              </div>
              <div
                aria-label="Profile completion"
                aria-valuemax="100"
                aria-valuemin="0"
                aria-valuenow={profileCompletion.percentage}
                aria-valuetext={`${profileCompletion.completed} of ${profileCompletion.total} core details added (${profileCompletion.percentage}%)`}
                className="mt-3 h-2 overflow-hidden rounded-full bg-[#E6EDF2]"
                role="progressbar"
              >
                <div
                  className="candidate-profile-progress-fill h-full rounded-full bg-gradient-to-r from-[#0F9D91] to-[#4B8FE8]"
                  style={{ width: `${profileCompletion.percentage}%` }}
                />
              </div>
            </div>
            <Button
              className="inline-flex min-h-11 items-center justify-center gap-2 self-stretch !rounded-xl !bg-[#142B4A] !px-5 !py-2.5 !font-semibold !text-white transition duration-200 hover:-translate-y-0.5 hover:!bg-[#1D3D62] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F9D91] lg:self-end"
              onClick={startBasicEdit}
              type="button"
            >
              <Pencil aria-hidden="true" size={15} />
              Edit Profile
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card className={cardClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
                About
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#253449]">
                Professional summary
              </h2>
            </div>
            <Button
              aria-label="Edit profile summary"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center !rounded-lg !bg-[#F1F6F8] !p-0 !text-[#0F7F77] hover:!bg-[#E3F1EF]"
              onClick={startBasicEdit}
              type="button"
              variant="secondary"
            >
              <Pencil aria-hidden="true" size={15} />
            </Button>
          </div>
          {profile.summary ? (
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#52657A]">
              {profile.summary}
            </p>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-[#D7E2EA] bg-[#F8FAFC] p-4">
              <p className="text-sm font-medium text-[#253449]">
                Add a professional summary
              </p>
              <p className="mt-1 text-sm leading-5 text-[#64748B]">
                Introduce your background and the work you want to do next.
              </p>
              <button
                className="mt-3 text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
                onClick={startBasicEdit}
                type="button"
              >
                Add summary
              </button>
            </div>
          )}
        </Card>

        <Card className={cardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
            Connect
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#253449]">
            Social & portfolio links
          </h2>
          <div className="mt-4 space-y-2.5">
            {socialLinks.map(({ label, url, icon: Icon }) => (
              <div
                className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E8EDF2] bg-white p-3 transition-colors hover:border-[#D2E3E5]"
                key={label}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF5F4] text-[#0F7F77]">
                  <Icon aria-hidden="true" size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-[#64748B]">
                    {label}
                  </span>
                  {url ? (
                    <a
                      className="mt-0.5 block truncate text-sm font-semibold text-[#253449] hover:text-[#0F7F77]"
                      href={externalUrl(url)}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {url}
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-sm text-[#94A3B8]">
                      Not added
                    </span>
                  )}
                </span>
                {url && (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="shrink-0 text-[#94A3B8]"
                    size={15}
                  />
                )}
              </div>
            ))}
          </div>
          <button
            className="mt-3 text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
            onClick={startBasicEdit}
            type="button"
          >
            Edit links
          </button>
        </Card>
      </section>

      <Card className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
              Academic background
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#253449]">
              Education
            </h2>
          </div>
          {!editingEducation && (
            <Button
              className="inline-flex min-h-10 shrink-0 items-center gap-2 !rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
              onClick={() => {
                setEducationForm({
                  college: { ...emptyEducation.college, ...profile.educationDetails?.college },
                  intermediate: {
                    ...emptyEducation.intermediate,
                    ...profile.educationDetails?.intermediate,
                  },
                  highSchool: {
                    ...emptyEducation.highSchool,
                    ...profile.educationDetails?.highSchool,
                  },
                });
                setEditingEducation(true);
              }}
              type="button"
            >
              {profile.educationDetails ? 'Edit Education' : 'Add Education'}
            </Button>
          )}
        </div>

        {editingEducation ? (
          <form className="mt-5 space-y-5" onSubmit={handleEducationSave}>
            {educationTiers.map((tier) => (
              <fieldset
                className="grid gap-4 rounded-xl border border-[#E7ECF2] bg-[#F8FAFC] p-4 sm:grid-cols-2"
                key={tier.key}
              >
                <legend className="px-1 text-sm font-semibold text-[#253449]">
                  {tier.title}
                </legend>
                {tier.fields.map(([field, label]) => (
                  <Input
                    id={`education-${tier.key}-${field}`}
                    key={field}
                    label={label}
                    onChange={(event) =>
                      updateEducationField(tier.key, field, event.target.value)
                    }
                    value={educationForm[tier.key][field]}
                  />
                ))}
              </fieldset>
            ))}
            <div className="flex gap-2">
              <Button
                className="!rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
                disabled={saving}
                type="submit"
              >
                {saving ? 'Saving...' : 'Save Education'}
              </Button>
              <Button
                onClick={() => setEditingEducation(false)}
                type="button"
                variant="secondary"
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {educationTiers.map((tier) => {
              const details = profile.educationDetails?.[tier.key] || {};
              const values = tier.fields
                .map(([field, label]) => [label, details[field]])
                .filter(([, value]) => value);
              return (
                <div
                  className="candidate-profile-subcard rounded-2xl border border-[#E7ECF2] bg-[#FBFCFD] p-4 sm:p-5"
                  key={tier.key}
                >
                  <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5F4] text-[#0F7F77]">
                    <Building2 aria-hidden="true" size={18} />
                  </span>
                  <h3 className="font-semibold text-[#253449]">{tier.title}</h3>
                  {values.length ? (
                    <dl className="mt-4 space-y-3">
                      {values.map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs font-medium text-[#64748B]">{label}</dt>
                          <dd className="mt-0.5 break-words text-sm font-medium text-[#253449]">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-2 text-sm leading-5 text-[#64748B]">
                      No details added yet
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className={cardClass}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
              Your strengths
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#253449]">
              Skills
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Highlight the skills you want recruiters to notice.
            </p>
          </div>
          <form className="flex w-full gap-2 sm:max-w-md" onSubmit={addSkill}>
            <div className="min-w-0 flex-1">
              <Input
                aria-label="Add a skill"
                id="new-profile-skill"
                onChange={(event) => setSkillInput(event.target.value)}
                placeholder="Add a skill"
                value={skillInput}
              />
            </div>
            <Button
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 !rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
              disabled={saving || !skillInput.trim()}
              type="submit"
            >
              <Plus aria-hidden="true" size={16} />
              Add
            </Button>
          </form>
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {skills.length ? (
            skills.map((skill, index) => (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D5E9E7] bg-[#F0F8F7] py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-[#176B66] transition-colors hover:border-[#A9D6D1] hover:bg-[#E7F5F3]"
                key={`${skill}-${index}`}
              >
                {skill}
                <button
                  aria-label={`Remove ${skill}`}
                  className="rounded-full p-1 text-[#547A77] transition-colors hover:bg-white hover:text-[#142B4A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F9D91]"
                  disabled={saving}
                  onClick={() => removeSkill(skill)}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              </span>
            ))
          ) : (
            <div className="w-full rounded-xl border border-dashed border-[#D7E2EA] bg-[#F8FAFC] p-4 text-sm text-[#64748B]">
              No skills added yet. Add relevant skills to complete this section.
            </div>
          )}
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
              Selected work
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#253449]">
              Projects
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Share projects and the technologies behind them.
            </p>
          </div>
          <Button
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start !rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81] sm:self-auto"
            onClick={() => startProjectEdit()}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add Project
          </Button>
        </div>

        {projectForm && (
          <form
            className="mt-5 grid gap-4 rounded-2xl border border-[#DCE7EC] bg-[#F8FAFC] p-4 sm:grid-cols-2 sm:p-5"
            onSubmit={saveProject}
          >
            <Input
              id="project-title"
              label="Project Title"
              name="title"
              onChange={projectField}
              required
              value={projectForm.title}
            />
            <Input
              id="project-tech-stack"
              label="Tech Stack (comma-separated)"
              name="techStack"
              onChange={projectField}
              value={projectForm.techStack}
            />
            <label
              className="text-sm font-medium text-[#253449] sm:col-span-2"
              htmlFor="project-description"
            >
              Description
              <textarea
                className="mt-1.5 min-h-24 w-full rounded-xl border border-[#D9E1E9] bg-white px-3 py-2 text-sm font-normal text-[#253449] outline-none transition focus:border-[#0F9D91] focus:ring-2 focus:ring-[#0F9D91]/10"
                id="project-description"
                name="description"
                onChange={projectField}
                value={projectForm.description}
              />
            </label>
            <LinkField
              id="project-live-url"
              label="Live Link"
              name="liveUrl"
              onChange={projectField}
              value={projectForm.liveUrl}
            />
            <LinkField
              id="project-github-url"
              label="GitHub Repo"
              name="githubUrl"
              onChange={projectField}
              value={projectForm.githubUrl}
            />
            <div className="flex gap-2 sm:col-span-2">
              <Button
                className="!rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
                disabled={saving}
                type="submit"
              >
                {saving ? 'Saving...' : 'Save Project'}
              </Button>
              <Button
                onClick={() => {
                  setProjectForm(null);
                  setProjectIndex(null);
                }}
                type="button"
                variant="secondary"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className="mt-5">
          {projects.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {projects.map((project, index) => (
                <article
                  className="candidate-profile-subcard flex min-w-0 flex-col rounded-2xl border border-[#E7ECF2] bg-[#FBFCFD] p-4 sm:p-5"
                  key={`${project.title}-${index}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FC] text-[#356FC4]">
                      <FileText aria-hidden="true" size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-[#253449]">
                        {project.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {project.githubUrl && (
                          <a
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
                            href={externalUrl(project.githubUrl)}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <Github aria-hidden="true" size={13} />
                            GitHub
                          </a>
                        )}
                        {project.liveUrl && (
                          <a
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
                            href={externalUrl(project.liveUrl)}
                            rel="noreferrer"
                            target="_blank"
                          >
                            <ExternalLink aria-hidden="true" size={13} />
                            Live demo
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        aria-label={`Edit ${project.title}`}
                        className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#EAF5F4] hover:text-[#0F7F77]"
                        disabled={saving}
                        onClick={() => startProjectEdit(index)}
                        type="button"
                      >
                        <Pencil aria-hidden="true" size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${project.title}`}
                        className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        disabled={saving}
                        onClick={() => deleteProject(index)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={15} />
                      </button>
                    </div>
                  </div>
                  {project.description && (
                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[#52657A]">
                      {project.description}
                    </p>
                  )}
                  {splitList(project.techStack).length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {splitList(project.techStack).map((tech) => (
                        <span
                          className="rounded-full border border-[#DCE7F4] bg-[#F1F6FC] px-2.5 py-1 text-xs font-medium text-[#355D91]"
                          key={tech}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#D7E2EA] bg-[#F8FAFC] px-5 py-8 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF1FC] text-[#356FC4]">
                <FileText aria-hidden="true" size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#253449]">
                No projects added yet
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Add relevant work to give your profile more depth.
              </p>
            </div>
          )}
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
              Credentials
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#253449]">
              Certifications
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Keep professional credentials easy to review.
            </p>
          </div>
          <Button
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start !rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81] sm:self-auto"
            onClick={() => startCertificationEdit()}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add Certification
          </Button>
        </div>

        {certificationForm && (
          <form
            className="mt-5 grid gap-4 rounded-2xl border border-[#DCE7EC] bg-[#F8FAFC] p-4 sm:grid-cols-2 sm:p-5"
            onSubmit={saveCertification}
          >
            <Input
              id="certification-name"
              label="Certificate Name"
              name="name"
              onChange={certificationField}
              required
              value={certificationForm.name}
            />
            <Input
              id="certification-organization"
              label="Issuing Organization"
              name="organization"
              onChange={certificationField}
              required
              value={certificationForm.organization}
            />
            <Input
              id="certification-date"
              label="Issue Date"
              name="issueDate"
              onChange={certificationField}
              type="date"
              value={certificationForm.issueDate}
            />
            <LinkField
              id="certification-url"
              label="Credential URL (optional)"
              name="credentialUrl"
              onChange={certificationField}
              value={certificationForm.credentialUrl}
            />
            <div className="flex gap-2 sm:col-span-2">
              <Button
                className="!rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
                disabled={saving}
                type="submit"
              >
                {saving ? 'Saving...' : 'Save Certification'}
              </Button>
              <Button
                onClick={() => {
                  setCertificationForm(null);
                  setCertificationIndex(null);
                }}
                type="button"
                variant="secondary"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className="mt-5">
          {certifications.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {certifications.map((certification, index) => (
                <article
                  className="candidate-profile-subcard flex min-w-0 flex-col rounded-2xl border border-[#E7ECF2] bg-[#FBFCFD] p-4 sm:p-5"
                  key={`${certification.name}-${index}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F6FC] text-[#3B6CA9]">
                      <Award aria-hidden="true" size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-[#253449]">
                        {certification.name}
                      </h3>
                      <p className="mt-1 break-words text-sm text-[#64748B]">
                        {certification.organization}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        aria-label={`Edit ${certification.name}`}
                        className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#EAF5F4] hover:text-[#0F7F77]"
                        disabled={saving}
                        onClick={() => startCertificationEdit(index)}
                        type="button"
                      >
                        <Pencil aria-hidden="true" size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${certification.name}`}
                        className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        disabled={saving}
                        onClick={() => deleteCertification(index)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={15} />
                      </button>
                    </div>
                  </div>
                  {certification.issueDate && (
                    <p className="mt-4 text-xs font-medium text-[#64748B]">
                      Issued {formatIssueDate(certification.issueDate)}
                    </p>
                  )}
                  {certification.credentialUrl && (
                    <a
                      className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#0F7F77] hover:text-[#0B6F68]"
                      href={externalUrl(certification.credentialUrl)}
                      rel="noreferrer"
                      target="_blank"
                    >
                      View credential
                      <ExternalLink aria-hidden="true" size={14} />
                    </a>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#D7E2EA] bg-[#F8FAFC] px-5 py-8 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F6FC] text-[#3B6CA9]">
                <Award aria-hidden="true" size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#253449]">
                No certifications added yet
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Add certifications relevant to your career.
              </p>
            </div>
          )}
        </div>
      </Card>

      {editingBasic && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#142B4A]/40 p-4 backdrop-blur-sm">
          <section
            aria-labelledby="edit-profile-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_24px_70px_rgba(20,43,74,0.2)] sm:p-7"
            role="dialog"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0F7F77]">
              Profile details
            </p>
            <h2
              className="mt-1 text-xl font-semibold tracking-tight text-[#142B4A]"
              id="edit-profile-title"
            >
              Edit Profile
            </h2>
            <form className="mt-5 space-y-4" onSubmit={handleBasicSave}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  autoComplete="name"
                  id="profile-full-name"
                  label="Full Name"
                  name="fullName"
                  onChange={basicField}
                  required
                  value={basicForm.fullName}
                />
                <Input
                  id="profile-designation"
                  label="Designation"
                  name="designation"
                  onChange={basicField}
                  value={basicForm.designation}
                />
                <Input
                  id="profile-location"
                  label="Location"
                  name="location"
                  onChange={basicField}
                  value={basicForm.location}
                />
                <Input
                  autoComplete="tel"
                  id="profile-phone"
                  label="Phone"
                  name="phone"
                  onChange={basicField}
                  type="tel"
                  value={basicForm.phone}
                />
                <label className="block text-sm font-medium text-ink" htmlFor="profile-gender">
                  Gender
                  <select
                    className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                    id="profile-gender"
                    name="gender"
                    onChange={basicField}
                    value={basicForm.gender}
                  >
                    <option value="">Select gender</option>
                    {['Male', 'Female', 'Other', 'Prefer not to say'].map((gender) => (
                      <option key={gender} value={gender}>
                        {gender}
                      </option>
                    ))}
                  </select>
                </label>
                <Input
                  id="profile-experience"
                  label="Experience (years)"
                  min="0"
                  name="experienceYears"
                  onChange={basicField}
                  type="number"
                  value={basicForm.experienceYears}
                />
              </div>
              <label className="block text-sm font-medium text-ink" htmlFor="profile-summary">
                Professional Summary
                <textarea
                  className="mt-1.5 min-h-24 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  id="profile-summary"
                  name="summary"
                  onChange={basicField}
                  value={basicForm.summary}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <LinkField
                  id="profile-portfolio"
                  label="Portfolio / Website"
                  name="portfolioUrl"
                  onChange={basicField}
                  value={basicForm.portfolioUrl}
                />
                <LinkField
                  id="profile-linkedin"
                  label="LinkedIn URL"
                  name="linkedinUrl"
                  onChange={basicField}
                  value={basicForm.linkedinUrl}
                />
                <LinkField
                  id="profile-github"
                  label="GitHub URL"
                  name="githubUrl"
                  onChange={basicField}
                  value={basicForm.githubUrl}
                />
              </div>
              {error && (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  className="!rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </Button>
                <Button
                  onClick={() => {
                    setEditingBasic(false);
                    setError('');
                  }}
                  type="button"
                  variant="secondary"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {cropImageUrl && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#142B4A]/40 p-4 backdrop-blur-sm">
          <section
            aria-labelledby="crop-photo-title"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_24px_70px_rgba(20,43,74,0.2)] sm:p-6"
            role="dialog"
          >
            <h2 className="text-xl font-semibold tracking-tight text-[#142B4A]" id="crop-photo-title">
              Adjust Profile Photo
            </h2>
            <p className="mt-1 text-sm text-muted">
              Drag the image to reposition it.
            </p>
            <div
              aria-label="Drag to reposition profile photo"
              className="relative mx-auto mt-5 h-60 w-60 touch-none cursor-grab overflow-hidden rounded-full bg-canvas active:cursor-grabbing"
              onPointerDown={handleCropPointerDown}
              onPointerMove={handleCropPointerMove}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              onPointerCancel={() => {
                dragRef.current = null;
              }}
            >
              <img
                alt="Photo crop preview"
                className="pointer-events-none absolute max-w-none select-none"
                draggable="false"
                onLoad={(event) =>
                  setCropDimensions({
                    width: event.currentTarget.naturalWidth,
                    height: event.currentTarget.naturalHeight,
                  })
                }
                ref={cropImageRef}
                src={cropImageUrl}
                style={{
                  width: cropDimensions
                    ? cropDimensions.width * cropBaseScale
                    : 240,
                  left: `calc(50% + ${cropOffset.x}px)`,
                  top: `calc(50% + ${cropOffset.y}px)`,
                  transform: `translate(-50%, -50%) scale(${cropZoom})`,
                }}
              />
            </div>
            <label
              className="mt-5 block text-sm font-medium text-ink"
              htmlFor="photo-zoom"
            >
              Zoom <span className="font-normal text-muted">{cropZoom.toFixed(1)}x</span>
            </label>
            <input
              className="mt-2 w-full accent-[#005A9C]"
              id="photo-zoom"
              max="3"
              min="1"
              onChange={(event) => setCropZoom(Number(event.target.value))}
              step="0.1"
              type="range"
              value={cropZoom}
            />
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={closePhotoCrop} type="button" variant="secondary">
                Cancel
              </Button>
              <Button
                className="!rounded-xl !bg-[#0F9D91] !font-semibold !text-white hover:!bg-[#0D8B81]"
                disabled={saving || !cropDimensions}
                onClick={savePhoto}
                type="button"
              >
                {saving ? 'Saving...' : 'Save Photo'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
