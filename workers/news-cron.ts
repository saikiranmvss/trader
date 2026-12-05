/**
 * Cloudflare Worker stub — free RSS refresh + optional Supabase write.
 * Deploy separately or as Pages Function later.
 *
 * wrangler secret put SUPABASE_URL
 * wrangler secret put SUPABASE_SERVICE_ROLE
 */

export interface Env {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE?: string
}

const FREE_FEEDS = [
  'https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx',
  // Prefer proper RSS endpoints you choose; placeholders for wiring.
]

export default {
  async fetch(_req: Request, env: Env): Promise<Response> {
    return Response.json({
      ok: true,
      service: 'trader-news-cron',
      feedsConfigured: FREE_FEEDS.length,
      supabase: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE),
      note: 'Wire RSS parsers here; keep Angel secrets only on Worker.',
    })
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      (async () => {
        // Placeholder: fetch free RSS → normalize → upsert news_articles
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE) return
      })(),
    )
  },
}
