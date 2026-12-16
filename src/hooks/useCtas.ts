import { useState, useEffect, useCallback } from "react"
import { defaultCtas, parseCtas, type CtasConfig } from "@/data/ctasSchema"
import { apiUrl, DISABLE_REMOTE_API } from "@/lib/apiUrl"
import { adminAuthFetchInit } from "@/lib/adminSession"

const STORAGE_KEY = "ppf-ctas"

function loadFromStorage(): CtasConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as unknown
    return parseCtas(data)
  } catch {
    return null
  }
}

function writeToStorage(config: CtasConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* quota / private mode */
  }
}

export function useCtas(): {
  ctas: CtasConfig
  /** False until remote CTAs are fetched (or immediately true in no-API / cached mode). */
  ready: boolean
  loading: boolean
  saveCtas: (config: CtasConfig) => Promise<{ ok: boolean; error?: string }>
} {
  const [ctas, setCtas] = useState<CtasConfig>(() => loadFromStorage() ?? defaultCtas)
  const [ready, setReady] = useState(() => {
    if (DISABLE_REMOTE_API) return true
    return loadFromStorage() !== null
  })
  const [loading, setLoading] = useState(!DISABLE_REMOTE_API)

  useEffect(() => {
    if (DISABLE_REMOTE_API) return
    const url = apiUrl("/api/ctas")
    fetch(url, adminAuthFetchInit({ method: "GET" }))
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed to fetch"))))
      .then((data) => {
        const parsed = parseCtas(data)
        if (parsed) {
          writeToStorage(parsed)
          setCtas(parsed)
        }
      })
      .catch(() => {
        const stored = loadFromStorage()
        if (stored) setCtas(stored)
      })
      .finally(() => {
        setLoading(false)
        setReady(true)
      })
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue == null) return
      try {
        const parsed = parseCtas(JSON.parse(e.newValue) as unknown)
        if (parsed) setCtas(parsed)
      } catch {
        /* ignore */
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  const saveCtas = useCallback(
    async (config: CtasConfig): Promise<{ ok: boolean; error?: string }> => {
      if (!DISABLE_REMOTE_API) {
        const url = apiUrl("/api/ctas")
        try {
          const res = await fetch(
            url,
            adminAuthFetchInit({
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(config),
            })
          )
          if (!res.ok) {
            const text = await res.text()
            try {
              const j = JSON.parse(text) as { error?: string }
              return { ok: false, error: j?.error ?? (text || "Failed to save") }
            } catch {
              return { ok: false, error: text || "Failed to save" }
            }
          }
          const data = (await res.json()) as unknown
          const parsed = parseCtas(data)
          if (parsed) {
            writeToStorage(parsed)
            setCtas(parsed)
          }
          return { ok: true }
        } catch (e) {
          return { ok: false, error: e instanceof Error ? e.message : "Request failed" }
        }
      }
      try {
        writeToStorage(config)
        setCtas(config)
        return { ok: true }
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "Failed to save" }
      }
    },
    []
  )

  return { ctas, ready, loading, saveCtas }
}
