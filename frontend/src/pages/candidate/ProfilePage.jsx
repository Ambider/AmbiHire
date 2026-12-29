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
  'candidate-profile-card candidate-profile-enter !rounded-2xl !border-[#E8E2DC] p-5 shadow-[0_5px_20px_rgba(38,33,30,0.04)] sm:p-6';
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
          className="candidate-profile-card space-y-5 !rounded-2xl !border-[#E8E2DC] p-6"
          role="status"
        >
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 rounded-full bg-[#E8E2DC] motion-safe:animate-pulse" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="h-5 w-48 max-w-full rounded bg-[#E8E2DC] motion-safe:animate-pulse" />
              <div className="h-4 w-64 max-w-full rounded bg-[#F4F1EE] motion-safe:animate-pulse" />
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
          className="!rounded-2xl !border-[#F2C5A7] bg-[#FCEEEB] p-5 text-sm text-[#9E2105]"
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
          className="!rounded-2xl !border-[#F2C5A7] bg-[#FCEEEB] p-4 text-sm text-[#9E2105]"
          role="alert"
        >
          {error}
        </Card>
      )}
      {success && (
        <Card
          className="!rounded-2xl !border-[#FDF1E8] bg-[#F4F1EE] p-4 text-sm font-medium text-[#CC4E0B]"
          role="status"
        >
          {success}
        </Card>
      )}

      <section className="candidate-profile-enter candidate-profile-hero relative overflow-hidden rounded-[26px] border border-[#E8E2DC] p-5 shadow-[0_14px_36px_rgba(38,33,30,0.1)] sm:p-7 lg:p-8">
        <div className="relative z-10 grid gap-7 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative mx-auto shrink-0 sm:mx-0">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#FDF1E8] text-2xl font-semibold text-[#CC4E0B] shadow-[0_8px_24px_rgba(38,33,30,0.15)]">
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
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#CC4E0B] text-white shadow-md transition duration-200 hover:scale-105 hover:bg-[#A93E06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7]"
                  onClick={() => photoInput.current?.click()}
                  type="button"
                >
                  <Camera aria-hidden="true" size={16} />
                </button>
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#CC4E0B]">
                  Candidate profile
                </p>
                <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-[#26211E] sm:text-3xl">
                  {profile.fullName || 'Your name'}
                </h1>
                <p className="mt-1 text-sm font-medium text-[#665C56] sm:text-base">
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
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E8E2DC] bg-white/80 px-3 py-2.5 text-sm text-[#665C56]">
                <MapPin aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={16} />
                <span className="truncate">{profile.location || 'Location not added'}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E8E2DC] bg-white/80 px-3 py-2.5 text-sm text-[#665C56]">
                <Mail aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={16} />
                <span className="truncate">{user.email || 'Email not available'}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E8E2DC] bg-white/80 px-3 py-2.5 text-sm text-[#665C56]">
                <Phone aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={16} />
                <span className="truncate">{profile.phone || 'Phone not added'}</span>
              </div>
              <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#E8E2DC] bg-white/80 px-3 py-2.5 text-sm text-[#665C56]">
                <BriefcaseBusiness aria-hidden="true" className="shrink-0 text-[#CC4E0B]" size={16} />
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
                  <p className="text-sm font-semibold text-[#26211E]">
                    Profile completion
                  </p>
                  <p className="mt-1 text-xs text-[#665C56]">
                    {profileCompletion.completed} of {profileCompletion.total} core
                    details added
                  </p>
                </div>
                <span className="text-2xl font-semibold tabular-nums tracking-tight text-[#26211E]">
                  {profileCompletion.percentage}%
                </span>
              </div>
              <div
                aria-label="Profile completion"
                aria-valuemax="100"
                aria-valuemin="0"
                aria-valuenow={profileCompletion.percentage}
                aria-valuetext={`${profileCompletion.completed} of ${profileCompletion.total} core details added (${profileCompletion.percentage}%)`}
                className="mt-3 h-2 overflow-hidden rounded-full bg-[#E8E2DC]"
                role="progressbar"
              >
                <div
                  className="candidate-profile-progress-fill h-full rounded-full bg-gradient-to-r from-[#CC4E0B] to-[#CC4E0B]"
                  style={{ width: `${profileCompletion.percentage}%` }}
                />
              </div>
            </div>
            <Button
              className="inline-flex min-h-11 items-center justify-center gap-2 self-stretch !rounded-xl !bg-[#CC4E0B] !px-5 !py-2.5 !font-semibold !text-white transition duration-200 hover:-translate-y-0.5 hover:!bg-[#A93E06] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7] lg:self-end"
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
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
                About
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]">
                Professional summary
              </h2>
            </div>
            <Button
              aria-label="Edit profile summary"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center !rounded-lg !bg-[#F4F1EE] !p-0 !text-[#CC4E0B] hover:!bg-[#FDF1E8]"
              onClick={startBasicEdit}
              type="button"
              variant="secondary"
            >
              <Pencil aria-hidden="true" size={15} />
            </Button>
          </div>
          {profile.summary ? (
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#665C56]">
              {profile.summary}
            </p>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-[#E8E2DC] bg-[#F4F1EE] p-4">
              <p className="text-sm font-medium text-[#26211E]">
                Add a professional summary
              </p>
              <p className="mt-1 text-sm leading-5 text-[#665C56]">
                Introduce your background and the work you want to do next.
              </p>
              <button
                className="mt-3 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
                onClick={startBasicEdit}
                type="button"
              >
                Add summary
              </button>
            </div>
          )}
        </Card>

        <Card className={cardClass}>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
            Connect
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]">
            Social & portfolio links
          </h2>
          <div className="mt-4 space-y-2.5">
            {socialLinks.map(({ label, url, icon: Icon }) => (
              <div
                className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E8E2DC] bg-white p-3 transition-colors hover:border-[#E8E2DC]"
                key={label}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDF1E8] text-[#CC4E0B]">
                  <Icon aria-hidden="true" size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-[#665C56]">
                    {label}
                  </span>
                  {url ? (
                    <a
                      className="mt-0.5 block truncate text-sm font-semibold text-[#26211E] hover:text-[#A93E06]"
                      href={externalUrl(url)}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {url}
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-sm text-[#91867F]">
                      Not added
                    </span>
                  )}
                </span>
                {url && (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="shrink-0 text-[#91867F]"
                    size={15}
                  />
                )}
              </div>
            ))}
          </div>
          <button
            className="mt-3 text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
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
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
              Academic background
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]">
              Education
            </h2>
          </div>
          {!editingEducation && (
            <Button
              className="inline-flex min-h-10 shrink-0 items-center gap-2 !rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
                className="grid gap-4 rounded-xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 sm:grid-cols-2"
                key={tier.key}
              >
                <legend className="px-1 text-sm font-semibold text-[#26211E]">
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
                className="!rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
                  className="candidate-profile-subcard rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 sm:p-5"
                  key={tier.key}
                >
                  <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                    <Building2 aria-hidden="true" size={18} />
                  </span>
                  <h3 className="font-semibold text-[#26211E]">{tier.title}</h3>
                  {values.length ? (
                    <dl className="mt-4 space-y-3">
                      {values.map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs font-medium text-[#665C56]">{label}</dt>
                          <dd className="mt-0.5 break-words text-sm font-medium text-[#26211E]">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-2 text-sm leading-5 text-[#665C56]">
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
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
              Your strengths
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]">
              Skills
            </h2>
            <p className="mt-1 text-sm text-[#665C56]">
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
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 !rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E2DC] bg-[#F4F1EE] py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-[#CC4E0B] transition-colors hover:border-[#FDF1E8] hover:bg-[#FDF1E8]"
                key={`${skill}-${index}`}
              >
                {skill}
                <button
                  aria-label={`Remove ${skill}`}
                  className="rounded-full p-1 text-[#CC4E0B] transition-colors hover:bg-white hover:text-[#26211E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F2C5A7]"
                  disabled={saving}
                  onClick={() => removeSkill(skill)}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              </span>
            ))
          ) : (
            <div className="w-full rounded-xl border border-dashed border-[#E8E2DC] bg-[#F4F1EE] p-4 text-sm text-[#665C56]">
              No skills added yet. Add relevant skills to complete this section.
            </div>
          )}
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
              Selected work
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]">
              Projects
            </h2>
            <p className="mt-1 text-sm text-[#665C56]">
              Share projects and the technologies behind them.
            </p>
          </div>
          <Button
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start !rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06] sm:self-auto"
            onClick={() => startProjectEdit()}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add Project
          </Button>
        </div>

        {projectForm && (
          <form
            className="mt-5 grid gap-4 rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 sm:grid-cols-2 sm:p-5"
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
              className="text-sm font-medium text-[#26211E] sm:col-span-2"
              htmlFor="project-description"
            >
              Description
              <textarea
                className="mt-1.5 min-h-24 w-full rounded-xl border border-[#E8E2DC] bg-white px-3 py-2 text-sm font-normal text-[#26211E] outline-none transition focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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
                className="!rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
                  className="candidate-profile-subcard flex min-w-0 flex-col rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 sm:p-5"
                  key={`${project.title}-${index}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                      <FileText aria-hidden="true" size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-[#26211E]">
                        {project.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {project.githubUrl && (
                          <a
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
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
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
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
                        className="rounded-lg p-2 text-[#665C56] transition-colors hover:bg-[#FDF1E8] hover:text-[#A93E06]"
                        disabled={saving}
                        onClick={() => startProjectEdit(index)}
                        type="button"
                      >
                        <Pencil aria-hidden="true" size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${project.title}`}
                        className="rounded-lg p-2 text-[#665C56] transition-colors hover:bg-[#FCEEEB] hover:text-[#9E2105]"
                        disabled={saving}
                        onClick={() => deleteProject(index)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={15} />
                      </button>
                    </div>
                  </div>
                  {project.description && (
                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[#665C56]">
                      {project.description}
                    </p>
                  )}
                  {splitList(project.techStack).length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {splitList(project.techStack).map((tech) => (
                        <span
                          className="rounded-full border border-[#E8E2DC] bg-[#F4F1EE] px-2.5 py-1 text-xs font-medium text-[#26211E]"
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
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#E8E2DC] bg-[#F4F1EE] px-5 py-8 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FDF1E8] text-[#CC4E0B]">
                <FileText aria-hidden="true" size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#26211E]">
                No projects added yet
              </p>
              <p className="mt-1 text-sm text-[#665C56]">
                Add relevant work to give your profile more depth.
              </p>
            </div>
          )}
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
              Credentials
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#26211E]">
              Certifications
            </h2>
            <p className="mt-1 text-sm text-[#665C56]">
              Keep professional credentials easy to review.
            </p>
          </div>
          <Button
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start !rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06] sm:self-auto"
            onClick={() => startCertificationEdit()}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add Certification
          </Button>
        </div>

        {certificationForm && (
          <form
            className="mt-5 grid gap-4 rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 sm:grid-cols-2 sm:p-5"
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
                className="!rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
                  className="candidate-profile-subcard flex min-w-0 flex-col rounded-2xl border border-[#E8E2DC] bg-[#F4F1EE] p-4 sm:p-5"
                  key={`${certification.name}-${index}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F1EE] text-[#CC4E0B]">
                      <Award aria-hidden="true" size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-[#26211E]">
                        {certification.name}
                      </h3>
                      <p className="mt-1 break-words text-sm text-[#665C56]">
                        {certification.organization}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        aria-label={`Edit ${certification.name}`}
                        className="rounded-lg p-2 text-[#665C56] transition-colors hover:bg-[#FDF1E8] hover:text-[#A93E06]"
                        disabled={saving}
                        onClick={() => startCertificationEdit(index)}
                        type="button"
                      >
                        <Pencil aria-hidden="true" size={15} />
                      </button>
                      <button
                        aria-label={`Delete ${certification.name}`}
                        className="rounded-lg p-2 text-[#665C56] transition-colors hover:bg-[#FCEEEB] hover:text-[#9E2105]"
                        disabled={saving}
                        onClick={() => deleteCertification(index)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={15} />
                      </button>
                    </div>
                  </div>
                  {certification.issueDate && (
                    <p className="mt-4 text-xs font-medium text-[#665C56]">
                      Issued {formatIssueDate(certification.issueDate)}
                    </p>
                  )}
                  {certification.credentialUrl && (
                    <a
                      className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#CC4E0B] hover:text-[#A93E06]"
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
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#E8E2DC] bg-[#F4F1EE] px-5 py-8 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F1EE] text-[#CC4E0B]">
                <Award aria-hidden="true" size={19} />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#26211E]">
                No certifications added yet
              </p>
              <p className="mt-1 text-sm text-[#665C56]">
                Add certifications relevant to your career.
              </p>
            </div>
          )}
        </div>
      </Card>

      {editingBasic && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#26211E]/40 p-4 backdrop-blur-sm">
          <section
            aria-labelledby="edit-profile-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E8E2DC] bg-white p-5 shadow-[0_24px_70px_rgba(38,33,30,0.2)] sm:p-7"
            role="dialog"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CC4E0B]">
              Profile details
            </p>
            <h2
              className="mt-1 text-xl font-semibold tracking-tight text-[#26211E]"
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
                    className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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
                  className="mt-1.5 min-h-24 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-[#F2C5A7] focus:ring-2 focus:ring-[#F2C5A7]/10"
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
                <p className="text-sm text-[#9E2105]" role="alert">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  className="!rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#26211E]/40 p-4 backdrop-blur-sm">
          <section
            aria-labelledby="crop-photo-title"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[#E8E2DC] bg-white p-5 shadow-[0_24px_70px_rgba(38,33,30,0.2)] sm:p-6"
            role="dialog"
          >
            <h2 className="text-xl font-semibold tracking-tight text-[#26211E]" id="crop-photo-title">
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
              className="mt-2 w-full accent-[#CC4E0B]"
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
                className="!rounded-xl !bg-[#CC4E0B] !font-semibold !text-white hover:!bg-[#A93E06]"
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
