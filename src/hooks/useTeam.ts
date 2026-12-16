import { useState, useEffect, useCallback } from "react"
import { defaultTeam, parseTeam, type TeamConfig } from "@/data/teamSchema"

const STORAGE_KEY = "ppf-team"

function loadFromStorage(): TeamConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return parseTeam(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

function writeToStorage(config: TeamConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* quota / private mode */
  }
}

/** Repair bios that accidentally contain multiple people pasted into one field. */
function sanitizeMergedBios(config: TeamConfig): TeamConfig {
  const defaultsById = new Map(defaultTeam.members.map((m) => [m.id, m]))
  let changed = false
  const members = config.members.map((m) => {
    const fallback = defaultsById.get(m.id)
    if (!fallback) return m
    const otherSnippets = defaultTeam.members
      .filter((o) => o.id !== m.id)
      .map((o) => o.bio.split("\n")[0]?.trim())
      .filter((s): s is string => Boolean(s && s.length > 12))
    const merged =
      m.bio.length > fallback.bio.length * 2.5 &&
      otherSnippets.some((snippet) => m.bio.includes(snippet))
    if (!merged) return m
    changed = true
    return { ...m, bio: fallback.bio }
  })
  return changed ? { ...config, members } : config
}

function resolveTeam(): TeamConfig {
  const stored = loadFromStorage()
  if (stored) {
    const cleaned = sanitizeMergedBios(stored)
    // Persist migrated shape (imageKey → imageUrl) so admin never loses photos after schema changes
    writeToStorage(cleaned)
    return cleaned
  }
  return defaultTeam
}

export function useTeam(): {
  team: TeamConfig
  saveTeam: (config: TeamConfig) => Promise<{ ok: boolean; error?: string }>
} {
  const [team, setTeam] = useState<TeamConfig>(resolveTeam)

  useEffect(() => {
    setTeam(resolveTeam())
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue == null) return
      try {
        const parsed = parseTeam(JSON.parse(e.newValue) as unknown)
        if (parsed) setTeam(parsed)
      } catch {
        /* ignore */
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const saveTeam = useCallback(async (config: TeamConfig) => {
    try {
      const normalized = parseTeam(config) ?? config
      writeToStorage(normalized)
      setTeam(normalized)
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Failed to save" }
    }
  }, [])

  return { team, saveTeam }
}
