import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, User, Briefcase, Target, KeyRound, Building2, Eye, EyeOff } from "lucide-react";

export type ProfileFormValues = {
  full_name: string;
  email: string;
  phone: string;
  linkedin: string;
  location: string;
  date_of_birth: string;
  avatar_url: string;
  // career
  current_company: string;
  current_designation: string;
  current_ctc: string;
  expected_ctc: string;
  notice_period: string;
  target_designation: string;
  total_experience: string;
  companies: string;
  industry: string;
  education: string;
  // target
  target_roles: string;
  target_industries: string;
  preferred_location: string;
  open_to_relocation: boolean;
  target_sectors: string;
  key_strengths: string;
  // portals
  naukri_username: string;
  naukri_password: string;
  linkedin_username: string;
  linkedin_password: string;
  iimjobs_username: string;
  iimjobs_password: string;
  michael_page_username: string;
  michael_page_password: string;
};

export const EMPTY_PROFILE: ProfileFormValues = {
  full_name: "", email: "", phone: "", linkedin: "", location: "", date_of_birth: "", avatar_url: "",
  current_company: "", current_designation: "", current_ctc: "", expected_ctc: "", notice_period: "",
  target_designation: "", total_experience: "", companies: "", industry: "", education: "",
  target_roles: "", target_industries: "", preferred_location: "", open_to_relocation: false,
  target_sectors: "", key_strengths: "",
  naukri_username: "", naukri_password: "", linkedin_username: "", linkedin_password: "",
  iimjobs_username: "", iimjobs_password: "", michael_page_username: "", michael_page_password: "",
};

type Props = {
  values: ProfileFormValues;
  onChange: (v: ProfileFormValues) => void;
  disabled?: boolean;
  emailDisabled?: boolean;
  /** Which sections to show. Defaults to all. */
  sections?: Array<"personal" | "career" | "target" | "portals">;
};

function Section({
  icon: Icon, title, defaultOpen = true, children,
}: { icon: any; title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <button
        type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg grid place-items-center text-primary" style={{ background: "var(--primary-soft)" }}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="font-semibold text-sm">{title}</span>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="p-4 pt-0 border-t"><div className="pt-4">{children}</div></div>}
    </div>
  );
}

function PwField({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <Label>{label}</Label>
      <div className="relative">
        <Input type={show ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} disabled={disabled} className="pr-9" autoComplete="new-password" />
        <button type="button" onClick={() => setShow(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" tabIndex={-1}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function ProfileFormSections({
  values, onChange, disabled, emailDisabled = true, sections = ["personal", "career", "target", "portals"],
}: Props) {
  const set = <K extends keyof ProfileFormValues>(k: K, v: ProfileFormValues[K]) => onChange({ ...values, [k]: v });

  return (
    <div className="space-y-4">
      {sections.includes("personal") && (
        <Section icon={User} title="Personal Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Full Name</Label><Input value={values.full_name} disabled={disabled} onChange={e => set("full_name", e.target.value)} /></div>
            <div><Label>Email</Label><Input type="email" value={values.email} disabled={emailDisabled || disabled} onChange={e => set("email", e.target.value)} /></div>
            <div><Label>Phone</Label><Input value={values.phone} disabled={disabled} onChange={e => set("phone", e.target.value)} /></div>
            <div><Label>LinkedIn</Label><Input value={values.linkedin} disabled={disabled} onChange={e => set("linkedin", e.target.value)} placeholder="linkedin.com/in/…" /></div>
            <div><Label>Location</Label><Input value={values.location} disabled={disabled} onChange={e => set("location", e.target.value)} /></div>
            <div><Label>Date of Birth</Label><Input type="date" value={values.date_of_birth} disabled={disabled} onChange={e => set("date_of_birth", e.target.value)} /></div>
          </div>
        </Section>
      )}

      {sections.includes("career") && (
        <Section icon={Briefcase} title="Career Snapshot">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Current Employer</Label><Input value={values.current_company} disabled={disabled} onChange={e => set("current_company", e.target.value)} /></div>
            <div><Label>Current Designation</Label><Input value={values.current_designation} disabled={disabled} onChange={e => set("current_designation", e.target.value)} /></div>
            <div><Label>Current CTC</Label><Input value={values.current_ctc} disabled={disabled} onChange={e => set("current_ctc", e.target.value)} placeholder="e.g. 18 LPA" /></div>
            <div><Label>Expected CTC</Label><Input value={values.expected_ctc} disabled={disabled} onChange={e => set("expected_ctc", e.target.value)} placeholder="e.g. 25 LPA" /></div>
            <div><Label>Notice Period</Label><Input value={values.notice_period} disabled={disabled} onChange={e => set("notice_period", e.target.value)} placeholder="e.g. 60 days" /></div>
            <div><Label>Total Experience</Label><Input value={values.total_experience} disabled={disabled} onChange={e => set("total_experience", e.target.value)} placeholder="e.g. 8 years" /></div>
            <div><Label>Industry</Label><Input value={values.industry} disabled={disabled} onChange={e => set("industry", e.target.value)} /></div>
            <div><Label>Education</Label><Input value={values.education} disabled={disabled} onChange={e => set("education", e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Companies Worked At</Label><Textarea value={values.companies} disabled={disabled} onChange={e => set("companies", e.target.value)} rows={2} /></div>
          </div>
        </Section>
      )}

      {sections.includes("target") && (
        <Section icon={Target} title="Target Roles & Preferences">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Target Designation</Label><Input value={values.target_designation} disabled={disabled} onChange={e => set("target_designation", e.target.value)} /></div>
            <div><Label>Target Roles</Label><Input value={values.target_roles} disabled={disabled} onChange={e => set("target_roles", e.target.value)} /></div>
            <div><Label>Target Industries</Label><Input value={values.target_industries} disabled={disabled} onChange={e => set("target_industries", e.target.value)} /></div>
            <div><Label>Preferred Location</Label><Input value={values.preferred_location} disabled={disabled} onChange={e => set("preferred_location", e.target.value)} /></div>
            <div><Label>Target Sectors</Label><Input value={values.target_sectors} disabled={disabled} onChange={e => set("target_sectors", e.target.value)} /></div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div><Label className="mb-0">Open to Relocation</Label><p className="text-xs text-muted-foreground">Willing to move for the right role</p></div>
              <Switch checked={values.open_to_relocation} disabled={disabled} onCheckedChange={v => set("open_to_relocation", v)} />
            </div>
            <div className="sm:col-span-2"><Label>Key Strengths</Label><Textarea value={values.key_strengths} disabled={disabled} onChange={e => set("key_strengths", e.target.value)} rows={2} /></div>
          </div>
        </Section>
      )}

      {sections.includes("portals") && (
        <Section icon={KeyRound} title="Job Portals & LinkedIn Credentials" defaultOpen={false}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Naukri Username</Label><Input value={values.naukri_username} disabled={disabled} onChange={e => set("naukri_username", e.target.value)} autoComplete="off" /></div>
            <PwField label="Naukri Password" value={values.naukri_password} onChange={v => set("naukri_password", v)} disabled={disabled} />
            <div><Label>LinkedIn Username</Label><Input value={values.linkedin_username} disabled={disabled} onChange={e => set("linkedin_username", e.target.value)} autoComplete="off" /></div>
            <PwField label="LinkedIn Password" value={values.linkedin_password} onChange={v => set("linkedin_password", v)} disabled={disabled} />
            <div><Label>iimjobs Username</Label><Input value={values.iimjobs_username} disabled={disabled} onChange={e => set("iimjobs_username", e.target.value)} autoComplete="off" /></div>
            <PwField label="iimjobs Password" value={values.iimjobs_password} onChange={v => set("iimjobs_password", v)} disabled={disabled} />
            <div><Label>Michael Page Username</Label><Input value={values.michael_page_username} disabled={disabled} onChange={e => set("michael_page_username", e.target.value)} autoComplete="off" /></div>
            <PwField label="Michael Page Password" value={values.michael_page_password} onChange={v => set("michael_page_password", v)} disabled={disabled} />
          </div>
        </Section>
      )}
    </div>
  );
}

export { Section as ProfileSection, Building2 as _BuildingIcon };
