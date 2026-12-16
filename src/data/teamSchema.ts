import type { LocaleLabel } from "./ctasSchema"
import { images } from "./images"

export interface TeamMemberConfig {
  id: string
  name: string
  tag: string
  bio: string
  /** Public path, https URL, or data URL (local admin uploads) */
  imageUrl: string
  imagePosition?: "top"
  imageObjectPosition?: string
}

export interface TeamConfig {
  title: LocaleLabel
  intro: LocaleLabel
  chapterHeadsLabel: LocaleLabel
  /** Members before this index are leadership; at this index the chapter-heads divider is shown. */
  chapterHeadsAfter: number
  members: TeamMemberConfig[]
}

function newId(): string {
  return `tm-${Math.random().toString(36).slice(2, 10)}`
}

/** Legacy bundled keys → paths (for older localStorage saves). */
const LEGACY_IMAGE_KEYS: Record<string, string> = {
  team1: images.team1,
  team2: images.team2,
  team3: images.team3,
  team4: images.team4,
  team5: images.team5,
  team6: images.team6,
  team7: images.team7,
  team8: images.team8,
  team9: images.team9,
  team10: images.team10,
}

export const defaultTeam: TeamConfig = {
  title: { en: "Our Team", ur: "ہماری ٹیم" },
  intro: {
    en: "People behind PPF's mission and impact.",
    ur: "PPF کے مشن اور اثر کے پیچھے لوگ۔",
  },
  chapterHeadsLabel: { en: "Chapter Heads", ur: "چاپٹر ہیڈز" },
  chapterHeadsAfter: 3,
  members: [
    {
      id: "wahaj",
      name: "Wahaj Ahmad",
      tag: "President",
      bio: "By Day, AI Engineer.\nBy Heart, Full-time Palestine Activist.",
      imageUrl: images.team1,
      imagePosition: "top",
    },
    {
      id: "mushtaq",
      name: "Ex Senator Mushtaq Ahmad Khan",
      tag: "Patron",
      bio: "From the halls of power to the decks of the Sumud Flotilla: An ex Senator, human rights activist and unyielding champion of Palestine and the oppressed.",
      imageUrl: images.team2,
    },
    {
      id: "hassaan",
      name: "Dr Hassaan Bokhari",
      tag: "Research Mentor",
      bio: "Surgeon by training, historian by passion.\nAvid reader, thoughtful author and a dedicated mentor.",
      imageUrl: images.team3,
      imagePosition: "top",
    },
    {
      id: "hamza",
      name: "Hamza Zeb",
      tag: "Islamabad Lead",
      bio: "A Market research Analyst in the expert networking industry,\nbut his true calling lies in activism.",
      imageUrl: images.team4,
    },
    {
      id: "armaghan",
      name: "Armaghan Mahmood",
      tag: "Lahore Lead",
      bio: "Financial Professional who's got a thing for history and geopolitics.\nEqually passionate about numbers and narratives.",
      imageUrl: images.team5,
    },
    {
      id: "saad",
      name: "Saad Humayun",
      tag: "Karachi Lead",
      bio: "Forging strength beyond the gym.\nFitness trainer, youth mentor, and activist inspiring discipline, leadership, and awareness for global justice.",
      imageUrl: images.team6,
    },
    {
      id: "jawad",
      name: "Adv. Jawad Bhutta",
      tag: "Multan Lead",
      bio: "An all-round fighter for justice - here at home or wherever it calls.\nSpends his free time devouring books of history.",
      imageUrl: images.team8,
      imagePosition: "top",
    },
    {
      id: "huzaifa",
      name: "Huzaifa Iqbal",
      tag: "Sargodha Lead",
      bio: "Part activist, part coalition-builder.\nOften found connecting campuses, communities, and causes into one movement.",
      imageUrl: images.team9,
      imageObjectPosition: "50% 6%",
    },
    {
      id: "maria",
      name: "Maria Paracha",
      tag: "Relief Head",
      bio: "Shaping clay, shaping change.\nMSc Home Economics, Founder of MATTI, and a Quran student turning learning into action.",
      imageUrl: images.team10,
      imageObjectPosition: "50% 74%",
    },
  ],
}

function isLocaleLabel(x: unknown): x is LocaleLabel {
  return (
    typeof x === "object" &&
    x !== null &&
    typeof (x as LocaleLabel).en === "string" &&
    typeof (x as LocaleLabel).ur === "string"
  )
}

function resolveImageUrl(o: Record<string, unknown>): string | null {
  if (typeof o.imageUrl === "string" && o.imageUrl.trim()) return o.imageUrl.trim()
  if (typeof o.imageKey === "string" && o.imageKey in LEGACY_IMAGE_KEYS) {
    return LEGACY_IMAGE_KEYS[o.imageKey]
  }
  return null
}

/** Safe src for admin + public UI (handles legacy `imageKey` and empty urls). */
export function getMemberImageUrl(
  member: Partial<TeamMemberConfig> & { imageKey?: string },
): string {
  return resolveImageUrl(member as Record<string, unknown>) ?? images.team1
}

function parseMember(raw: unknown): TeamMemberConfig | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  if (typeof o.name !== "string" || typeof o.tag !== "string" || typeof o.bio !== "string") {
    return null
  }
  const imageUrl = resolveImageUrl(o)
  if (!imageUrl) return null
  const member: TeamMemberConfig = {
    id: typeof o.id === "string" && o.id.trim() ? o.id : newId(),
    name: o.name,
    tag: o.tag,
    bio: o.bio,
    imageUrl,
  }
  if (o.imagePosition === "top") member.imagePosition = "top"
  if (typeof o.imageObjectPosition === "string" && o.imageObjectPosition.trim()) {
    member.imageObjectPosition = o.imageObjectPosition.trim()
  }
  return member
}

export function parseTeam(raw: unknown): TeamConfig | null {
  if (!raw || typeof raw !== "object") return null
  const o = raw as Record<string, unknown>
  if (!Array.isArray(o.members)) return null
  const members = o.members.map(parseMember).filter((m): m is TeamMemberConfig => m !== null)
  if (members.length === 0) return null

  const title = isLocaleLabel(o.title) ? o.title : defaultTeam.title
  const intro = isLocaleLabel(o.intro) ? o.intro : defaultTeam.intro
  const chapterHeadsLabel = isLocaleLabel(o.chapterHeadsLabel)
    ? o.chapterHeadsLabel
    : defaultTeam.chapterHeadsLabel
  const chapterHeadsAfter =
    typeof o.chapterHeadsAfter === "number" && Number.isFinite(o.chapterHeadsAfter)
      ? Math.max(0, Math.min(members.length, Math.floor(o.chapterHeadsAfter)))
      : defaultTeam.chapterHeadsAfter

  return {
    title,
    intro,
    chapterHeadsLabel,
    chapterHeadsAfter,
    members,
  }
}

export function createEmptyMember(): TeamMemberConfig {
  return {
    id: newId(),
    name: "",
    tag: "",
    bio: "",
    imageUrl: "",
  }
}

/** Max encoded data-URL length for a team headshot in local storage. */
export const TEAM_PHOTO_MAX_DATA_URL_CHARS = 450_000
