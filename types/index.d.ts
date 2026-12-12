export type Sea = { percent: number; kind: string; resetsAt: string | null }

declare module 'claude-code' {
  interface PluginState {
    tidepool: { sea: Sea | null; model: string; sweeps: number }
  }
}
