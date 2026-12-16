import { createContext, useContext } from "react"
import type { TeamConfig } from "@/data/teamSchema"
import { useTeam } from "@/hooks/useTeam"

export interface TeamContextValue {
  team: TeamConfig
  saveTeam: (config: TeamConfig) => Promise<{ ok: boolean; error?: string }>
}

const TeamContext = createContext<TeamContextValue | null>(null)

export function TeamProvider({ children }: { children: React.ReactNode }) {
  const value = useTeam()
  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>
}

export function useTeamConfig(): TeamContextValue {
  const value = useContext(TeamContext)
  if (!value) throw new Error("useTeamConfig must be used within TeamProvider")
  return value
}
