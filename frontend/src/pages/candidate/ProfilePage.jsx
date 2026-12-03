import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ExternalLink,
  Github,
  Globe2,
  Linkedin,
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

const cardClass = '!border-[#E2E8F0] p-5 sm:p-6';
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

function ProfileValue({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-ink">
        {value || <span className="font-normal text-muted">Not added yet</span>}
      </dd>
    </div>
  );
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
    try {
      await saveCandidateProfile(user.id, updatedProfile);
      setProfile(updatedProfile);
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
    return <Card className="p-6 text-sm text-muted">Loading profile...</Card>;
  }

  if (!profile) {
    return (
      <Card className="p-5 text-sm text-red-700" role="alert">
        {error || 'Unable to load your profile.'}
      </Card>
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

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {error && (
        <Card className="!border-[#E2E8F0] p-4 text-sm text-red-700" role="alert">
          {error}
        </Card>
      )}

      <Card className={cardClass}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-col items-center gap-2 sm:items-start">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary-tint text-xl font-semibold text-primary">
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
            <input
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={handlePhotoChange}
              ref={photoInput}
              type="file"
            />
            <button
              className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-hover"
              onClick={() => photoInput.current?.click()}
              type="button"
            >
              <Camera aria-hidden="true" size={15} />
              Upload Photo
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold text-ink">
              {profile.fullName || 'Your name'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {profile.designation || 'Add your professional designation'}
            </p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ProfileValue label="Location" value={profile.location} />
              <ProfileValue label="Phone" value={profile.phone} />
              <ProfileValue label="Gender" value={profile.gender} />
              <ProfileValue
                label="Experience"
                value={`${Number(profile.experienceYears) || 0} years`}
              />
            </dl>
          </div>

          <Button
            className="shrink-0 self-start"
            onClick={startBasicEdit}
            type="button"
          >
            Edit Profile
          </Button>
        </div>
      </Card>

      <Card className={cardClass}>
        <h2 className="text-lg font-semibold">About</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">
          {profile.summary || 'Add a short professional summary.'}
        </p>
        <div className="mt-5 border-t border-[#E2E8F0] pt-4">
          <h3 className="text-sm font-semibold text-ink">Social & Portfolio Links</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {socialLinks.map(({ label, url, icon: Icon }) => (
              <div className="flex min-w-0 items-center gap-2" key={label}>
                <Icon aria-hidden="true" className="shrink-0 text-primary" size={18} />
                {url ? (
                  <a
                    className="truncate text-sm font-medium text-primary hover:text-primary-hover"
                    href={externalUrl(url)}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {label}
                  </a>
                ) : (
                  <span className="text-sm text-muted">{label} not added</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Education</h2>
          {!editingEducation && (
            <Button
              className="shrink-0"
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
                className="grid gap-4 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2"
                key={tier.key}
              >
                <legend className="px-1 text-sm font-semibold text-ink">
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
              <Button disabled={saving} type="submit">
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
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {educationTiers.map((tier) => {
              const details = profile.educationDetails?.[tier.key] || {};
              const values = tier.fields
                .map(([field, label]) => [label, details[field]])
                .filter(([, value]) => value);
              return (
                <div
                  className="rounded-lg border border-[#E2E8F0] p-4"
                  key={tier.key}
                >
                  <h3 className="font-medium text-ink">{tier.title}</h3>
                  {values.length ? (
                    <dl className="mt-3 space-y-2">
                      {values.map(([label, value]) => (
                        <div key={label}>
                          <dt className="text-xs text-muted">{label}</dt>
                          <dd className="text-sm text-ink">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-2 text-sm text-muted">No details added yet</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className={cardClass}>
        <h2 className="text-lg font-semibold">Skills</h2>
        <form className="mt-4 flex gap-2" onSubmit={addSkill}>
          <Input
            aria-label="Add a skill"
            id="new-profile-skill"
            onChange={(event) => setSkillInput(event.target.value)}
            placeholder="Add a skill"
            value={skillInput}
          />
          <Button disabled={saving || !skillInput.trim()} type="submit">
            Add
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {skills.length ? (
            skills.map((skill, index) => (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-[#EBF3F9] py-1 pl-3 pr-1 text-sm font-medium text-primary"
                key={`${skill}-${index}`}
              >
                {skill}
                <button
                  aria-label={`Remove ${skill}`}
                  className="rounded-full p-1 hover:bg-white"
                  disabled={saving}
                  onClick={() => removeSkill(skill)}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              </span>
            ))
          ) : (
            <p className="text-sm text-muted">No skills added yet</p>
          )}
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Projects</h2>
          <Button
            className="flex shrink-0 items-center gap-2"
            onClick={() => startProjectEdit()}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add Project
          </Button>
        </div>

        {projectForm && (
          <form
            className="mt-5 grid gap-4 rounded-lg border border-[#E2E8F0] p-4 sm:grid-cols-2"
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
              className="text-sm font-medium text-ink sm:col-span-2"
              htmlFor="project-description"
            >
              Description
              <textarea
                className="mt-1.5 min-h-20 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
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
              <Button disabled={saving} type="submit">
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

        <div className="mt-4 divide-y divide-[#E2E8F0]">
          {projects.length ? (
            projects.map((project, index) => (
              <article className="py-4 first:pt-0 last:pb-0" key={`${project.title}-${index}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-medium text-ink">{project.title}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {project.description || 'No description added'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {splitList(project.techStack).map((tech) => (
                        <span
                          className="rounded-full bg-[#EBF3F9] px-2.5 py-1 text-xs font-medium text-primary"
                          key={tech}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4">
                      {project.liveUrl && (
                        <a
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover"
                          href={externalUrl(project.liveUrl)}
                          rel="noreferrer"
                          target="_blank"
                        >
                          <ExternalLink aria-hidden="true" size={15} />
                          Live Link
                        </a>
                      )}
                      {project.githubUrl && (
                        <a
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover"
                          href={externalUrl(project.githubUrl)}
                          rel="noreferrer"
                          target="_blank"
                        >
                          <Github aria-hidden="true" size={15} />
                          GitHub Repo
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      aria-label={`Edit ${project.title}`}
                      className="rounded p-2 text-muted hover:bg-primary-tint hover:text-primary"
                      onClick={() => startProjectEdit(index)}
                      type="button"
                    >
                      <Pencil aria-hidden="true" size={16} />
                    </button>
                    <button
                      aria-label={`Delete ${project.title}`}
                      className="rounded p-2 text-muted hover:bg-primary-tint hover:text-primary"
                      onClick={() => deleteProject(index)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className="py-3 text-sm text-muted">No projects added yet</p>
          )}
        </div>
      </Card>

      <Card className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Certifications</h2>
          <Button
            className="flex shrink-0 items-center gap-2"
            onClick={() => startCertificationEdit()}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add Certification
          </Button>
        </div>

        {certificationForm && (
          <form
            className="mt-5 grid gap-4 rounded-lg border border-[#E2E8F0] p-4 sm:grid-cols-2"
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
              <Button disabled={saving} type="submit">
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

        <div className="mt-4 divide-y divide-[#E2E8F0]">
          {certifications.length ? (
            certifications.map((certification, index) => (
              <article
                className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                key={`${certification.name}-${index}`}
              >
                <div className="min-w-0">
                  <h3 className="font-medium text-ink">{certification.name}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {certification.organization}
                    {certification.issueDate &&
                      ` · ${formatIssueDate(certification.issueDate)}`}
                  </p>
                  {certification.credentialUrl && (
                    <a
                      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-primary-hover"
                      href={externalUrl(certification.credentialUrl)}
                      rel="noreferrer"
                      target="_blank"
                    >
                      View Credential
                      <ExternalLink aria-hidden="true" size={14} />
                    </a>
                  )}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    aria-label={`Edit ${certification.name}`}
                    className="rounded p-2 text-muted hover:bg-primary-tint hover:text-primary"
                    onClick={() => startCertificationEdit(index)}
                    type="button"
                  >
                    <Pencil aria-hidden="true" size={16} />
                  </button>
                  <button
                    aria-label={`Delete ${certification.name}`}
                    className="rounded p-2 text-muted hover:bg-primary-tint hover:text-primary"
                    onClick={() => deleteCertification(index)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={16} />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="py-3 text-sm text-muted">No certifications added yet</p>
          )}
        </div>
      </Card>

      {editingBasic && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-gray-900/30 p-4">
          <section
            aria-labelledby="edit-profile-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-7"
            role="dialog"
          >
            <h2 className="text-xl font-semibold" id="edit-profile-title">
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
                <Button disabled={saving} type="submit">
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-gray-900/30 p-4">
          <section
            aria-labelledby="crop-photo-title"
            aria-modal="true"
            className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6"
            role="dialog"
          >
            <h2 className="text-xl font-semibold text-ink" id="crop-photo-title">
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
