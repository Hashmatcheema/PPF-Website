import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react"
import { useTeamConfig } from "@/contexts/TeamContext"
import { ppfCtaPrimaryCompactClassName } from "@/lib/ppfCtaButton"
import { cn } from "@/lib/utils"
import {
  TEAM_PHOTO_MAX_DATA_URL_CHARS,
  createEmptyMember,
  getMemberImageUrl,
  type TeamConfig,
  type TeamMemberConfig,
} from "@/data/teamSchema"

const fieldClassName =
  "w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-sm text-[var(--color-text)] placeholder:text-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition focus:border-[var(--color-accent)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/25"

function isMemberComplete(m: TeamMemberConfig): boolean {
  return Boolean(m.name.trim() && m.tag.trim() && m.bio.trim() && m.imageUrl.trim())
}

function findIncompleteMember(config: TeamConfig): string | null {
  if (config.members.length === 0) {
    return "Add at least one team member."
  }
  for (let i = 0; i < config.members.length; i++) {
    const m = config.members[i]
    if (!m.name.trim() || !m.tag.trim() || !m.bio.trim()) {
      return `Finish or remove the incomplete person (slot ${i + 1}): name, role, and bio are required.`
    }
    if (!m.imageUrl.trim()) {
      return `Finish or remove the incomplete person (slot ${i + 1}): add a photo.`
    }
  }
  return null
}

function teamPersistSnapshot(config: TeamConfig): string {
  return JSON.stringify({
    chapterHeadsAfter: config.chapterHeadsAfter,
    members: config.members.map((m) => ({
      id: m.id,
      name: m.name.trim(),
      tag: m.tag.trim(),
      bio: m.bio.trim(),
      imageUrl: m.imageUrl.trim(),
      imagePosition: m.imagePosition ?? null,
      imageObjectPosition: m.imageObjectPosition ?? null,
    })),
  })
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error("Read failed"))
    reader.readAsDataURL(file)
  })
}

function IconBtn({
  label,
  disabled,
  danger,
  onClick,
  children,
}: {
  label: string
  disabled?: boolean
  danger?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-35",
        danger
          ? "border-red-400/25 text-red-300/90 hover:bg-red-500/10 hover:border-red-400/40"
          : "border-white/10 text-[var(--color-text-muted)] hover:border-white/20 hover:bg-white/[0.06] hover:text-[var(--color-text)]",
      )}
    >
      {children}
    </button>
  )
}

function SectionHeading({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
      <div className="flex items-center gap-3">
        <div className="h-px w-6 bg-[var(--color-accent)]" aria-hidden />
        <h2 className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-label-red)]">
          {title}
        </h2>
        <div className="h-px w-6 bg-[var(--color-accent)]" aria-hidden />
      </div>
      <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
        {count} {count === 1 ? "person" : "people"}
      </span>
    </div>
  )
}

function AddPersonCard({
  title,
  hint,
  onAdd,
}: {
  title: string
  hint: string
  onAdd: () => void
}) {
  return (
    <button
      type="button"
      onClick={onAdd}
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl border border-dashed border-white/15 bg-gradient-to-br from-white/[0.04] to-transparent px-5 py-6 text-left transition",
        "hover:border-[var(--color-accent)]/45 hover:from-[var(--color-accent)]/[0.08] hover:to-transparent",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]",
      )}
    >
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/25 text-[var(--color-accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition group-hover:border-[var(--color-accent)]/35 group-hover:bg-[var(--color-accent)]/15">
          <UserPlus className="h-5 w-5" strokeWidth={2.25} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold text-[var(--color-text)]">
            {title}
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-[var(--color-text-muted)]">
            {hint}
          </span>
        </span>
        <span className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)] transition group-hover:border-[var(--color-accent)]/30 group-hover:text-[var(--color-text)] sm:inline-flex">
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
          Add
        </span>
      </div>
    </button>
  )
}

function MemberEditor({
  member,
  displayIndex,
  canMoveUp,
  canMoveDown,
  autoFocus,
  highlighted,
  onChange,
  onRemove,
  onMove,
  onPhotoError,
  onSettled,
}: {
  member: TeamMemberConfig
  displayIndex: number
  canMoveUp: boolean
  canMoveDown: boolean
  autoFocus?: boolean
  highlighted?: boolean
  onChange: (m: TeamMemberConfig) => void
  onRemove: () => void
  onMove: (dir: -1 | 1) => void
  onPhotoError: (text: string) => void
  onSettled?: () => void
}) {
  const cardRef = useRef<HTMLElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const onSettledRef = useRef(onSettled)
  onSettledRef.current = onSettled

  useEffect(() => {
    if (!autoFocus) return
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    const t = window.setTimeout(() => {
      nameRef.current?.focus()
      onSettledRef.current?.()
    }, 280)
    return () => window.clearTimeout(t)
  }, [autoFocus])

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      onPhotoError("Please choose a photo (image file).")
      return
    }
    if (file.size > 1_200_000) {
      onPhotoError("Photo is too large. Use a smaller image (under ~1.2 MB).")
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      if (dataUrl.length > TEAM_PHOTO_MAX_DATA_URL_CHARS) {
        onPhotoError("Photo is too large after encoding. Compress it or pick a smaller file.")
        return
      }
      onChange({ ...member, imageUrl: dataUrl })
    } catch {
      onPhotoError("Could not read that photo.")
    }
  }

  const hasPhoto = Boolean(member.imageUrl.trim())
  const photoSrc = hasPhoto ? getMemberImageUrl(member) : ""
  const isDraft = !isMemberComplete(member)

  return (
    <article
      ref={cardRef}
      className={cn(
        "overflow-hidden rounded-2xl border bg-gradient-to-br from-white/[0.05] to-white/[0.015] shadow-[0_12px_40px_-24px_rgba(0,0,0,0.8)] transition-[border-color,box-shadow] duration-300",
        highlighted || isDraft
          ? "border-[var(--color-accent)]/45 shadow-[0_0_0_1px_rgba(255,71,74,0.18),0_16px_48px_-24px_rgba(0,0,0,0.85)]"
          : "border-white/[0.08]",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)]/15 font-display text-xs font-bold text-[var(--color-accent)]">
            {displayIndex}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-[var(--color-text)]">
              {member.name.trim() || "New person"}
            </p>
            {isDraft ? (
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-accent)]">
                Draft · fill details below
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <IconBtn label="Move up" disabled={!canMoveUp} onClick={() => onMove(-1)}>
            <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
          </IconBtn>
          <IconBtn label="Move down" disabled={!canMoveDown} onClick={() => onMove(1)}>
            <ArrowDown className="h-4 w-4" strokeWidth={2.25} />
          </IconBtn>
          <IconBtn label="Remove member" danger onClick={onRemove}>
            <Trash2 className="h-4 w-4" strokeWidth={2.25} />
          </IconBtn>
        </div>
      </div>

      <div className="grid gap-5 p-4 sm:grid-cols-[9.5rem_1fr] sm:gap-6 sm:p-5">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div
              className="absolute -inset-1 rounded-full bg-gradient-to-br from-[var(--color-accent)]/35 via-transparent to-white/10 opacity-80"
              aria-hidden
            />
            {hasPhoto ? (
              <img
                src={photoSrc}
                alt=""
                className="relative aspect-square h-[7.5rem] w-[7.5rem] rounded-full border border-white/15 object-cover shadow-[0_10px_28px_-12px_rgba(0,0,0,0.75)]"
              />
            ) : (
              <div className="relative flex aspect-square h-[7.5rem] w-[7.5rem] items-center justify-center rounded-full border border-dashed border-white/20 bg-black/30 text-[var(--color-text-muted)]">
                <Camera className="h-7 w-7 opacity-60" strokeWidth={1.75} aria-hidden />
              </div>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[var(--color-text)] transition hover:border-[var(--color-accent)]/40 hover:bg-[var(--color-accent)]/10">
            <Camera className="h-3.5 w-3.5 text-[var(--color-accent)]" strokeWidth={2.25} aria-hidden />
            <input type="file" accept="image/*" className="sr-only" onChange={handlePhoto} />
            {hasPhoto ? "Change photo" : "Add photo"}
          </label>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                Name
              </label>
              <input
                ref={nameRef}
                type="text"
                value={member.name}
                onChange={(e) => onChange({ ...member, name: e.target.value })}
                placeholder="Full name"
                className={fieldClassName}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                Role
              </label>
              <input
                type="text"
                value={member.tag}
                onChange={(e) => onChange({ ...member, tag: e.target.value })}
                placeholder="e.g. President, Lahore Lead"
                className={fieldClassName}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
              Bio
            </label>
            <textarea
              value={member.bio}
              onChange={(e) => onChange({ ...member, bio: e.target.value })}
              rows={4}
              placeholder="Short bio shown on the website"
              className={cn(fieldClassName, "min-h-[6.5rem] resize-y leading-relaxed")}
            />
          </div>
        </div>
      </div>
    </article>
  )
}

export function AdminTeam() {
  const navigate = useNavigate()
  const { team, saveTeam } = useTeamConfig()
  const [form, setForm] = useState<TeamConfig>(team)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [focusMemberId, setFocusMemberId] = useState<string | null>(null)

  useEffect(() => {
    setForm({
      ...team,
      members: team.members.map((m) => ({ ...m, imageUrl: getMemberImageUrl(m) })),
    })
  }, [team])

  const split = form.chapterHeadsAfter
  const leadership = form.members.slice(0, split)
  const chapterHeads = form.members.slice(split)

  const updateMember = (index: number, member: TeamMemberConfig) => {
    setForm((f) => {
      const members = [...f.members]
      members[index] = member
      return { ...f, members }
    })
  }

  const removeMember = (index: number) => {
    setForm((f) => {
      const wasLeadership = index < f.chapterHeadsAfter
      return {
        ...f,
        members: f.members.filter((_, i) => i !== index),
        chapterHeadsAfter: wasLeadership
          ? Math.max(0, f.chapterHeadsAfter - 1)
          : f.chapterHeadsAfter,
      }
    })
  }

  const moveWithinSection = (index: number, dir: -1 | 1) => {
    setForm((f) => {
      const next = index + dir
      const leadEnd = f.chapterHeadsAfter
      const inLead = index < leadEnd
      if (inLead) {
        if (next < 0 || next >= leadEnd) return f
      } else if (next < leadEnd || next >= f.members.length) {
        return f
      }
      const members = [...f.members]
      const tmp = members[index]
      members[index] = members[next]
      members[next] = tmp
      return { ...f, members }
    })
  }

  const addLeadership = () => {
    const newbie = createEmptyMember()
    setForm((f) => {
      const members = [...f.members]
      members.splice(f.chapterHeadsAfter, 0, newbie)
      return { ...f, members, chapterHeadsAfter: f.chapterHeadsAfter + 1 }
    })
    setFocusMemberId(newbie.id)
    setMessage({ type: "success", text: "Leader draft added. Fill name, role, bio, and photo, then save." })
  }

  const addChapterHead = () => {
    const newbie = createEmptyMember()
    setForm((f) => ({
      ...f,
      members: [...f.members, newbie],
    }))
    setFocusMemberId(newbie.id)
    setMessage({
      type: "success",
      text: "Chapter head draft added. Fill name, role, bio, and photo, then save.",
    })
  }

  const savedSnapshot = teamPersistSnapshot({
    ...team,
    members: team.members.map((m) => ({ ...m, imageUrl: getMemberImageUrl(m) })),
  })
  const formSnapshot = teamPersistSnapshot(form)
  const isDirty = formSnapshot !== savedSnapshot
  const incompleteError = findIncompleteMember(form)
  const canSave = isDirty && !incompleteError && !saving

  const statusText = (() => {
    if (message) return message.text
    if (incompleteError) return incompleteError
    if (!isDirty) return "No changes to save."
    return "Ready to save."
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isDirty) {
      setMessage({ type: "error", text: "No changes to save." })
      return
    }
    const err = findIncompleteMember(form)
    if (err) {
      setMessage({ type: "error", text: err })
      return
    }
    setSaving(true)
    setMessage(null)
    const result = await saveTeam({
      ...form,
      title: team.title,
      intro: team.intro,
      chapterHeadsLabel: team.chapterHeadsLabel,
    })
    setSaving(false)
    if (result.ok) {
      setMessage({ type: "success", text: "Saved. Team section on the site updates immediately." })
      setFocusMemberId(null)
    } else {
      setMessage({ type: "error", text: result.error ?? "Failed to save" })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10 pb-24">
      <p className="max-w-md text-sm leading-relaxed text-[var(--color-text-muted)]">
        Update people on the public Team section.
      </p>

      <section className="space-y-4">
        <SectionHeading title="Leadership" count={leadership.length} />
        {leadership.map((member, i) => {
          const index = i
          return (
            <MemberEditor
              key={member.id}
              member={member}
              displayIndex={i + 1}
              canMoveUp={i > 0}
              canMoveDown={i < leadership.length - 1}
              autoFocus={focusMemberId === member.id}
              highlighted={focusMemberId === member.id}
              onChange={(m) => updateMember(index, m)}
              onRemove={() => removeMember(index)}
              onMove={(dir) => moveWithinSection(index, dir)}
              onPhotoError={(text) => setMessage({ type: "error", text })}
              onSettled={() => setFocusMemberId(null)}
            />
          )
        })}
        <AddPersonCard
          title="Add a leader"
          hint="Creates a new draft card. Add photo, name, role, and bio, then save."
          onAdd={addLeadership}
        />
      </section>

      <section className="space-y-4">
        <SectionHeading
          title={form.chapterHeadsLabel.en || "Chapter Heads"}
          count={chapterHeads.length}
        />
        {chapterHeads.map((member, i) => {
          const index = split + i
          return (
            <MemberEditor
              key={member.id}
              member={member}
              displayIndex={i + 1}
              canMoveUp={i > 0}
              canMoveDown={i < chapterHeads.length - 1}
              autoFocus={focusMemberId === member.id}
              highlighted={focusMemberId === member.id}
              onChange={(m) => updateMember(index, m)}
              onRemove={() => removeMember(index)}
              onMove={(dir) => moveWithinSection(index, dir)}
              onPhotoError={(text) => setMessage({ type: "error", text })}
              onSettled={() => setFocusMemberId(null)}
            />
          )
        })}
        <AddPersonCard
          title="Add a chapter head"
          hint="Creates a new draft card under Chapter Heads. Fill details, then save."
          onAdd={addChapterHead}
        />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[var(--color-bg)]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <p
            className={cn(
              "min-w-0 flex-1 text-sm",
              message?.type === "success"
                ? "text-[var(--color-accent-hover)]"
                : message?.type === "error" || (!!incompleteError && isDirty)
                  ? "text-red-400"
                  : "text-[var(--color-text-muted)]",
            )}
          >
            {statusText}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="rounded-xl border border-white/12 px-4 py-2 text-sm font-medium text-[var(--color-text-muted)] transition hover:bg-white/[0.05] hover:text-[var(--color-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className={ppfCtaPrimaryCompactClassName()}
              title={
                !isDirty
                  ? "No changes to save"
                  : incompleteError
                    ? incompleteError
                    : "Save team"
              }
            >
              {saving ? "Saving…" : "Save team"}
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
