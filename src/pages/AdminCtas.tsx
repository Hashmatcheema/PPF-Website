import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { ImagePlus } from "lucide-react"
import { useCtasConfig } from "@/contexts/CtasContext"
import { apiUrl, DISABLE_REMOTE_API } from "@/lib/apiUrl"
import { adminAuthFetchInit } from "@/lib/adminSession"
import { ppfCtaPrimaryCompactClassName } from "@/lib/ppfCtaButton"
import { cn } from "@/lib/utils"
import type { CtasConfig, LocaleLabel } from "@/data/ctasSchema"
import { posterSrcForDisplay } from "@/lib/posterImageSrc"
import {
  formatPosterSizeLimit,
  MARCH_POSTER_MAX_BLOB_CLIENT_BYTES,
  MARCH_POSTER_MAX_EMBED_BYTES,
} from "../../shared/marchPosterLimits"

const fieldClassName =
  "w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-sm text-[var(--color-text)] placeholder:text-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition focus:border-[var(--color-accent)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/25"

const textareaClassName = `${fieldClassName} admin-poster-supporting-field min-h-[6.5rem] resize-y leading-relaxed`

function LocaleFields({
  label,
  hint,
  value,
  onChange,
  multiline = false,
}: {
  label: string
  hint?: string
  value: LocaleLabel
  onChange: (v: LocaleLabel) => void
  multiline?: boolean
}) {
  return (
    <div className="space-y-3">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
          {label}
        </span>
        {hint ? (
          <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]/90">{hint}</p>
        ) : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
            English
          </span>
          {multiline ? (
            <textarea
              placeholder="English text"
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className={textareaClassName}
            />
          ) : (
            <input
              type="text"
              placeholder="English text"
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className={fieldClassName}
            />
          )}
        </div>
        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
            Urdu
          </span>
          {multiline ? (
            <textarea
              placeholder="Urdu text"
              value={value.ur}
              onChange={(e) => onChange({ ...value, ur: e.target.value })}
              className={textareaClassName}
            />
          ) : (
            <input
              type="text"
              placeholder="Urdu text"
              value={value.ur}
              onChange={(e) => onChange({ ...value, ur: e.target.value })}
              className={fieldClassName}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function AdminSection({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-white/[0.015] shadow-[0_12px_40px_-24px_rgba(0,0,0,0.8)]">
      <div className="border-b border-white/[0.06] px-5 py-4 sm:px-6 sm:py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--color-label-red)]">
          {eyebrow}
        </p>
        <h2 className="font-display mt-1.5 text-lg font-semibold tracking-tight text-[var(--color-text)]">
          {title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--color-text-muted)]">
          {description}
        </p>
      </div>
      <div className="space-y-6 px-5 py-5 sm:px-6 sm:py-6">{children}</div>
    </section>
  )
}

function validateMarchPoster(url: string): string | null {
  const u = url.trim()
  if (!u) return null
  if (u.startsWith("data:image/")) {
    const maxEncoded = DISABLE_REMOTE_API ? 600_000 : 980_000
    if (u.length > maxEncoded) {
      return "That image is too large. Try a smaller photo, or ask your web team for help."
    }
    return null
  }
  if (u.startsWith("https://")) {
    try {
      new URL(u)
      return null
    } catch {
      return "That address does not look valid. Check with your web team."
    }
  }
  if (u.startsWith("/")) {
    if (u.includes("..") || u.length > 2048) return "That address is not allowed."
    return null
  }
  return "The saved poster image address is not valid. Choose a new photo from your device to replace it, or ask your web team."
}

function localeSnapshot(v: LocaleLabel): { en: string; ur: string } {
  return { en: v.en.trim(), ur: v.ur.trim() }
}

function ctasPersistSnapshot(config: CtasConfig): string {
  return JSON.stringify({
    joinUrl: config.joinUrl.trim(),
    joinLabel: localeSnapshot(config.joinLabel),
    contactLabel: localeSnapshot(config.contactLabel),
    heroCtaHeading: localeSnapshot(config.heroCtaHeading),
    heroCtaSubtext: localeSnapshot(config.heroCtaSubtext),
    volunteerLabel: localeSnapshot(config.volunteerLabel),
    donateLabel: localeSnapshot(config.donateLabel),
    marchEventTitle: localeSnapshot(config.marchEventTitle),
    marchEventBody: localeSnapshot(config.marchEventBody),
    marchPosterUrl: config.marchPosterUrl.trim(),
  })
}

function validate(config: CtasConfig): string | null {
  const labels: { key: string; v: LocaleLabel }[] = [
    { key: "joinLabel", v: config.joinLabel },
    { key: "contactLabel", v: config.contactLabel },
    { key: "heroCtaHeading", v: config.heroCtaHeading },
    { key: "heroCtaSubtext", v: config.heroCtaSubtext },
    { key: "volunteerLabel", v: config.volunteerLabel },
    { key: "donateLabel", v: config.donateLabel },
    { key: "marchEventTitle", v: config.marchEventTitle },
    { key: "marchEventBody", v: config.marchEventBody },
  ]
  const labelHint: Record<string, string> = {
    joinLabel: "Join Us button label",
    contactLabel: "Contact wording",
    heroCtaHeading: "Hero heading",
    heroCtaSubtext: "Hero subtext",
    volunteerLabel: "Volunteer wording",
    donateLabel: "Donate wording",
    marchEventTitle: "Poster main title",
    marchEventBody: "Poster supporting text",
  }
  for (const { key, v } of labels) {
    if (typeof v.en !== "string" || typeof v.ur !== "string") {
      return `Something went wrong with “${labelHint[key] ?? key}”. Refresh the page and try again.`
    }
    if (!v.en.trim() || !v.ur.trim()) {
      return `Please fill in both English and Urdu for: ${labelHint[key] ?? key}.`
    }
  }
  return validateMarchPoster(config.marchPosterUrl ?? "")
}

function fileToBase64Payload(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const comma = dataUrl.indexOf(",")
      const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
      resolve({ base64, mimeType: file.type })
    }
    reader.onerror = () => reject(reader.error ?? new Error("Read failed"))
    reader.readAsDataURL(file)
  })
}

export function AdminCtas() {
  const navigate = useNavigate()
  const { ctas, saveCtas } = useCtasConfig()
  const [form, setForm] = useState<CtasConfig>(ctas)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [posterUploading, setPosterUploading] = useState(false)
  /** `null` until /api/admin/me; assume strict embed limit until then */
  const [marchPosterBlobUpload, setMarchPosterBlobUpload] = useState<boolean | null>(null)

  useEffect(() => {
    setForm(ctas)
  }, [ctas])

  useEffect(() => {
    if (DISABLE_REMOTE_API) {
      setMarchPosterBlobUpload(false)
      return
    }
    let cancelled = false
    fetch(apiUrl("/api/admin/me"), adminAuthFetchInit())
      .then(async (r) => {
        if (!r.ok) return null
        return (await r.json()) as { marchPosterBlobUpload?: boolean }
      })
      .then((data) => {
        if (cancelled || !data) return
        setMarchPosterBlobUpload(!!data.marchPosterBlobUpload)
      })
      .catch(() => {
        if (!cancelled) setMarchPosterBlobUpload(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const isDirty = ctasPersistSnapshot(form) !== ctasPersistSnapshot(ctas)
  const validationError = validate(form)
  const canSave = isDirty && !validationError && !saving && !posterUploading

  const statusText = (() => {
    if (message) return message.text
    if (validationError) return validationError
    if (!isDirty) return "No changes to save."
    return "Ready to save."
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isDirty) {
      setMessage({ type: "error", text: "No changes to save." })
      return
    }
    const err = validate(form)
    if (err) {
      setMessage({ type: "error", text: err })
      return
    }
    setSaving(true)
    setMessage(null)
    const result = await saveCtas(form)
    setSaving(false)
    if (result.ok) {
      setMessage({ type: "success", text: "Saved. Changes appear on the live site after a refresh." })
    } else {
      setMessage({ type: "error", text: result.error ?? "Failed to save" })
    }
  }

  const handleMarchPosterFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !file.type.startsWith("image/")) {
      if (file) setMessage({ type: "error", text: "Please choose a photo (not another file type)." })
      return
    }

    const maxPick = DISABLE_REMOTE_API
      ? MARCH_POSTER_MAX_EMBED_BYTES
      : marchPosterBlobUpload === true
        ? MARCH_POSTER_MAX_BLOB_CLIENT_BYTES
        : MARCH_POSTER_MAX_EMBED_BYTES

    if (file.size > maxPick) {
      const cap = formatPosterSizeLimit(maxPick)
      const hint = marchPosterBlobUpload === false ? " Try a smaller photo." : ""
      setMessage({
        type: "error",
        text: `This image is too large (${formatPosterSizeLimit(file.size)}). Maximum upload size is ${cap}.${hint}`,
      })
      return
    }

    if (DISABLE_REMOTE_API) {
      try {
        const reader = new FileReader()
        const dataUrl = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = () => reject(reader.error ?? new Error("Read failed"))
          reader.readAsDataURL(file)
        })
        if (dataUrl.length > 600_000) {
          setMessage({
            type: "error",
            text: "Image is too large for local storage; compress it or use a smaller file.",
          })
          return
        }
        const next = { ...form, marchPosterUrl: dataUrl }
        setForm(next)
        const saved = await saveCtas(next)
        if (saved.ok) {
          setMessage({
            type: "success",
            text: "Poster saved. Refresh the preview site to see it in the poster popup.",
          })
        } else {
          setMessage({
            type: "error",
            text: saved.error ?? "Poster loaded but could not save. Click Save.",
          })
        }
      } catch {
        setMessage({ type: "error", text: "Could not read the file." })
      }
      return
    }

    setPosterUploading(true)
    setMessage(null)
    try {
      const { base64, mimeType } = await fileToBase64Payload(file)
      const res = await fetch(
        apiUrl("/api/admin/march-poster"),
        adminAuthFetchInit({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base64, mimeType, filename: file.name }),
        })
      )
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok) {
        const apiErr = typeof data.error === "string" ? data.error : ""
        setMessage({ type: "error", text: apiErr || "Upload failed" })
        return
      }
      if (
        typeof data.url === "string" &&
        (data.url.startsWith("https://") || data.url.startsWith("data:image/"))
      ) {
        const url = data.url
        const next = { ...form, marchPosterUrl: url }
        setForm(next)
        const saved = await saveCtas(next)
        if (saved.ok) {
          setMessage({
            type: "success",
            text: "Poster uploaded and saved. Refresh the site and open the poster popup to confirm.",
          })
        } else {
          setMessage({
            type: "error",
            text:
              saved.error ??
              "Upload worked but saving failed. Click Save again, or contact support if it keeps happening.",
          })
        }
      } else {
        setMessage({ type: "error", text: "Upload returned an unexpected response." })
      }
    } catch {
      setMessage({ type: "error", text: "Upload request failed." })
    } finally {
      setPosterUploading(false)
    }
  }

  const posterMaxUploadBytes = DISABLE_REMOTE_API
    ? MARCH_POSTER_MAX_EMBED_BYTES
    : marchPosterBlobUpload === true
      ? MARCH_POSTER_MAX_BLOB_CLIENT_BYTES
      : MARCH_POSTER_MAX_EMBED_BYTES

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-24">
      <p className="max-w-xl text-sm leading-relaxed text-[var(--color-text-muted)]">
        Update Join Us links and the floating poster CTA. Use{" "}
        <strong className="text-[var(--color-text)]">Save content</strong> when you finish.
      </p>

      <AdminSection
        eyebrow="Sitewide"
        title="Join Us"
        description="Controls every Join Us button across the website: where it sends people, and the label in each language."
      >
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            Destination link
          </label>
          <input
            type="url"
            value={form.joinUrl}
            onChange={(e) => setForm((f) => ({ ...f, joinUrl: e.target.value }))}
            placeholder="WhatsApp group link or other sign-up link"
            className={fieldClassName}
          />
        </div>
        <LocaleFields
          label="Button label"
          hint="Shown on Join Us buttons in the header and other sections."
          value={form.joinLabel}
          onChange={(joinLabel) => setForm((f) => ({ ...f, joinLabel }))}
        />
      </AdminSection>

      <AdminSection
        eyebrow="Floating CTA"
        title="Poster button and popup"
        description="The floating red control at the bottom of the screen and the poster window it opens."
      >
        <LocaleFields
          label="Main title"
          hint="Shown on the red button and at the top of the poster popup."
          value={form.marchEventTitle}
          onChange={(marchEventTitle) => setForm((f) => ({ ...f, marchEventTitle }))}
        />
        <LocaleFields
          label="Supporting text"
          hint="Short paragraph under the image in the poster popup."
          value={form.marchEventBody}
          onChange={(marchEventBody) => setForm((f) => ({ ...f, marchEventBody }))}
          multiline
        />
      </AdminSection>

      <AdminSection
        eyebrow="Media"
        title="Poster image"
        description="The image shown in the poster popup. Choose a photo from your device to replace it, then save."
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/12 px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] transition hover:bg-[var(--color-accent)]/20">
            <ImagePlus className="h-4 w-4 text-[var(--color-accent)]" strokeWidth={2.25} aria-hidden />
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={posterUploading}
              title={`Maximum ${formatPosterSizeLimit(posterMaxUploadBytes)} per photo`}
              onChange={handleMarchPosterFile}
            />
            {posterUploading ? "Working…" : "Choose photo"}
          </label>
          <p className="text-xs text-[var(--color-text-muted)]">
            Max {formatPosterSizeLimit(posterMaxUploadBytes)}
            {!DISABLE_REMOTE_API && marchPosterBlobUpload === null ? " (checking…)" : null}
          </p>
        </div>

        {form.marchPosterUrl.trim() ? (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
              Preview
            </p>
            <div className="overflow-hidden rounded-xl border border-white/10 bg-black/35 p-3">
              <img
                key={posterSrcForDisplay(form.marchPosterUrl)}
                src={posterSrcForDisplay(form.marchPosterUrl)}
                alt=""
                className="mx-auto max-h-72 w-full max-w-md object-contain"
              />
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-sm text-[var(--color-text-muted)]">
            No poster image yet. The popup will open without a picture until you choose one.
          </p>
        )}
      </AdminSection>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[var(--color-bg)]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <p
              className={cn(
                "min-w-0 text-sm",
                message?.type === "success"
                  ? "text-[var(--color-accent-hover)]"
                  : message?.type === "error" || (!!validationError && isDirty)
                    ? "text-red-400"
                    : "text-[var(--color-text-muted)]",
              )}
            >
              {statusText}
            </p>
            {message?.type === "error" ? (
              <button
                type="button"
                onClick={() => setMessage(null)}
                className="shrink-0 rounded-lg border border-white/15 px-2.5 py-1 text-xs font-medium text-[var(--color-text-muted)] transition hover:bg-white/10 hover:text-[var(--color-text)]"
              >
                Dismiss
              </button>
            ) : null}
          </div>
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
                  : validationError
                    ? validationError
                    : "Save content"
              }
            >
              {saving ? "Saving…" : "Save content"}
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
