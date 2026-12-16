import { useId, useLayoutEffect, useRef, useState } from "react"
import type { CSSProperties } from "react"
import { X } from "lucide-react"
import { Dialog } from "radix-ui"
import type { Locale } from "@/data/content"
import { content } from "@/data/content"
import { useTeamConfig } from "@/contexts/TeamContext"
import { getMemberImageUrl, type TeamMemberConfig } from "@/data/teamSchema"
import { cn } from "@/lib/utils"

function memberImageStyle(member: TeamMemberConfig): CSSProperties | undefined {
  if (member.imageObjectPosition) {
    return { objectPosition: member.imageObjectPosition }
  }
  if (member.imagePosition === "top") {
    return { objectPosition: "center top" }
  }
  return undefined
}

function viewAllLabel(lang: Locale): string {
  return lang === "ur" ? "مکمل دیکھیں" : "View all"
}

function MemberBioModal({
  member,
  open,
  onOpenChange,
  lang,
}: {
  member: TeamMemberConfig
  open: boolean
  onOpenChange: (open: boolean) => void
  lang: Locale
}) {
  const imgSrc = getMemberImageUrl(member)
  const imgPos = memberImageStyle(member)
  const closeLabel = content[lang].floatingBar?.close ?? "Close"
  const titleId = useId()
  const descId = useId()

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-[4px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={descId}
          className={cn(
            "fixed left-1/2 top-1/2 z-[80] flex w-[min(28rem,calc(100vw-1.25rem))] max-h-[min(88dvh,40rem)] -translate-x-1/2 -translate-y-1/2 flex-col",
            "overflow-hidden rounded-2xl border border-white/[0.1] bg-[var(--color-bg)] shadow-[0_28px_90px_-20px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.06] outline-none",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-top-[2%] data-[state=open]:slide-in-from-top-[2%]",
          )}
        >
          <div className="relative shrink-0 border-b border-white/[0.07] bg-gradient-to-b from-white/[0.05] to-transparent px-5 pb-5 pt-4 sm:px-6">
            <Dialog.Close
              type="button"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-black/30 text-[var(--color-text-muted)] transition hover:border-white/20 hover:bg-white/10 hover:text-[var(--color-text)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] sm:right-4 sm:top-4"
              aria-label={closeLabel}
            >
              <X className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            </Dialog.Close>

            <div className="flex flex-col items-center pt-2 text-center sm:pt-1">
              <div className="relative">
                <div
                  className="absolute -inset-1.5 rounded-full bg-gradient-to-br from-[var(--color-accent)]/40 via-transparent to-white/10"
                  aria-hidden
                />
                <img
                  src={imgSrc}
                  alt=""
                  className="relative aspect-square h-[7.25rem] w-[7.25rem] rounded-full border border-white/15 object-cover shadow-[0_14px_36px_-14px_rgba(0,0,0,0.9)] sm:h-32 sm:w-32"
                  style={imgPos}
                />
              </div>
              <Dialog.Title
                id={titleId}
                className="font-display mt-4 max-w-[90%] text-balance text-xl font-bold tracking-tight text-[var(--color-text)] sm:text-2xl"
              >
                {member.name}
              </Dialog.Title>
              <p className="mt-2 inline-flex max-w-full items-center rounded-full border border-[var(--color-accent)]/25 bg-[var(--color-accent)]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
                {member.tag}
              </p>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6">
            <Dialog.Description
              id={descId}
              className="mx-auto max-w-prose whitespace-pre-line text-pretty text-[0.9375rem] leading-[1.7] text-[var(--color-text-muted)] sm:text-base sm:leading-[1.75]"
            >
              {member.bio}
            </Dialog.Description>
          </div>

          <div className="shrink-0 border-t border-white/[0.07] bg-[var(--color-bg-elevated)]/50 px-5 py-3.5 sm:px-6">
            <Dialog.Close
              type="button"
              className="inline-flex w-full items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] transition hover:border-[var(--color-accent)]/35 hover:bg-[var(--color-accent)]/10"
            >
              {closeLabel}
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function TeamMemberTile({
  member,
  compact,
  lang,
}: {
  member: TeamMemberConfig
  compact: boolean
  lang: Locale
}) {
  const imgPos = memberImageStyle(member)
  const imgSrc = getMemberImageUrl(member)
  const viewAll = viewAllLabel(lang)

  const bioRef = useRef<HTMLParagraphElement>(null)
  const [bioTruncated, setBioTruncated] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  useLayoutEffect(() => {
    const el = bioRef.current
    if (!el) return

    const measure = () => {
      setBioTruncated(el.scrollHeight > el.clientHeight + 2)
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener("resize", measure)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [member.bio, compact])

  if (compact) {
    return (
      <>
        <article className="flex h-full flex-col items-center rounded-xl border border-white/10 bg-white/[0.04] px-2 pb-3 pt-2.5">
          <div className="relative aspect-square w-[5.5rem] shrink-0 overflow-hidden rounded-full border-2 border-white/10 shadow-card">
            <img
              src={imgSrc}
              alt={member.name}
              className="h-full w-full object-cover"
              style={imgPos}
            />
          </div>
          <h3 className="font-display mt-2 w-full text-balance text-center text-[0.8125rem] font-bold leading-snug text-[var(--color-text)]">
            {member.name}
          </h3>
          <p className="mt-1 w-full text-balance text-center text-[0.6875rem] font-semibold leading-snug text-[var(--color-text)]">
            {member.tag}
          </p>
          <p
            ref={bioRef}
            className="mt-1.5 w-full text-balance text-center text-[0.625rem] leading-snug text-[var(--color-text-muted)] whitespace-pre-line line-clamp-5"
          >
            {member.bio}
          </p>
          {bioTruncated ? (
            <button
              type="button"
              className="mt-2 rounded-full border border-[var(--color-accent)]/35 bg-[var(--color-accent)]/10 px-2.5 py-1 text-[0.625rem] font-semibold tracking-wide text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]/18"
              onClick={() => setModalOpen(true)}
            >
              {viewAll}
            </button>
          ) : null}
        </article>
        <MemberBioModal member={member} open={modalOpen} onOpenChange={setModalOpen} lang={lang} />
      </>
    )
  }

  return (
    <>
      <div className="flex h-full w-full min-w-0 flex-col items-center px-1 text-center sm:px-0">
        <div className="relative mx-auto aspect-square w-full max-w-[min(16rem,calc(100vw-2.5rem))] overflow-hidden rounded-full border-4 border-white/10 shadow-card sm:max-w-[18rem] md:aspect-auto md:h-72 md:w-72 md:max-w-none">
          <img src={imgSrc} alt={member.name} className="h-full w-full object-cover" style={imgPos} />
        </div>
        <h3 className="font-display mt-5 max-w-full text-balance break-words text-xl font-bold text-[var(--color-text)] sm:mt-6 sm:text-2xl">
          {member.name}
        </h3>
        <p className="mt-2 max-w-md text-pretty break-words text-base font-semibold text-[var(--color-text)]">
          {member.tag}
        </p>
        <p
          ref={bioRef}
          className="mt-2 max-w-md whitespace-pre-line text-pretty break-words text-base leading-relaxed text-[var(--color-text-muted)] line-clamp-5"
        >
          {member.bio}
        </p>
        {bioTruncated ? (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-semibold tracking-[0.06em] text-[var(--color-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition hover:border-[var(--color-accent)]/45 hover:bg-[var(--color-accent)]/12 hover:text-[var(--color-accent)]"
          >
            {viewAll}
          </button>
        ) : null}
      </div>
      <MemberBioModal member={member} open={modalOpen} onOpenChange={setModalOpen} lang={lang} />
    </>
  )
}

type TeamSeg = { kind: "member"; member: TeamMemberConfig } | { kind: "chapter-divider" }

export function Team({ lang }: { lang: Locale }) {
  const { team } = useTeamConfig()
  const title = team.title[lang]
  const intro = team.intro[lang]
  const chapterLabel = team.chapterHeadsLabel[lang]
  const members = team.members
  const dividerAt = team.chapterHeadsAfter

  const segments: TeamSeg[] = []
  members.forEach((member, i) => {
    if (i === dividerAt && chapterLabel) segments.push({ kind: "chapter-divider" })
    segments.push({ kind: "member", member })
  })

  return (
    <section id="team" className="border-t border-[var(--color-border-soft)] bg-[var(--color-bg)] py-20 md:py-32">
      <div className="wrap">
        <div className="mb-5 flex items-center justify-center gap-3">
          <div className="h-px w-8 bg-[var(--color-accent)]" />
          <p className="font-display text-xs font-semibold uppercase tracking-[0.25em] text-[var(--color-label-red)]">
            Team
          </p>
          <div className="h-px w-8 bg-[var(--color-accent)]" />
        </div>
        <h2 className="font-display mt-4 text-center text-3xl font-semibold text-[var(--color-text)] md:text-4xl">
          {title}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl px-1 text-center text-pretty break-words text-[var(--color-text-muted)] sm:px-0">
          {intro}
        </p>

        <ul
          className="team-mobile-scroll mt-10 flex list-none flex-row gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [-webkit-overflow-scrolling:touch] snap-x snap-mandatory scroll-smooth max-md:-mx-5 max-md:scroll-pl-4 max-md:scroll-pr-4 sm:mt-12 md:hidden"
          role="list"
          aria-label={title}
        >
          {segments.map((seg, idx) =>
            seg.kind === "chapter-divider" ? (
              <li
                key={`divider-${idx}`}
                className="flex w-9 shrink-0 snap-start flex-col items-center justify-center border-x border-white/10 py-3"
                aria-hidden
              >
                <p className="font-display max-h-[6rem] text-center text-[0.45rem] font-semibold uppercase leading-tight tracking-[0.2em] text-[var(--color-label-red)] [writing-mode:vertical-rl] rotate-180">
                  {chapterLabel}
                </p>
              </li>
            ) : (
              <li key={seg.member.id} className="w-[9.5rem] min-w-0 shrink-0 snap-start sm:w-[10rem]">
                <TeamMemberTile member={seg.member} compact lang={lang} />
              </li>
            ),
          )}
        </ul>

        <div className="mt-12 hidden grid-cols-1 gap-10 sm:mt-16 sm:grid-cols-2 sm:gap-12 md:grid md:gap-14 lg:grid-cols-3">
          {segments.map((seg, idx) =>
            seg.kind === "chapter-divider" ? (
              <div
                key={`d-${idx}`}
                className="col-span-full flex justify-center pt-2 sm:col-span-2 sm:pt-4 lg:col-span-3"
              >
                <div className="flex w-full max-w-lg items-center justify-center gap-3 px-1 sm:px-0">
                  <div className="h-px w-8 shrink-0 bg-[var(--color-accent)]/40" aria-hidden />
                  <p className="shrink-0 font-display text-xs font-semibold uppercase tracking-[0.25em] text-[var(--color-label-red)]">
                    {chapterLabel}
                  </p>
                  <div className="h-px w-8 shrink-0 bg-[var(--color-accent)]/40" aria-hidden />
                </div>
              </div>
            ) : (
              <div key={seg.member.id} className="min-w-0">
                <TeamMemberTile member={seg.member} compact={false} lang={lang} />
              </div>
            ),
          )}
        </div>
      </div>
    </section>
  )
}
