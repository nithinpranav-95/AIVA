<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Assistant chat streams from `src/routes/api/chat.ts` → `src/lib/assistant/chat.server.ts`; Gmail/Calendar go through connector gateway helpers in `google.server.ts`. Why: keeps keys and model calls server-side.
- Assistant inference uses the native Gateway Responses SDK first, adapting tool/text streams for the existing chat; direct Anthropic uses the same tools only after a pre-execution credit rejection, never after partial output, cancellation, or ambiguous failure. Why: preserves confirmations and prevents replaying side effects.
- Chat history lives in browser localStorage; tasks, reminders, practice speeches and finished-task wins sync per signed-in user via a single user_stores row (RLS, realtime) in useCloudSync, with localStorage as offline copy; speeches and wins are append-only and always merged by id (sync-merge.ts), never replaced. Why: cross-device sync without per-item tables, and no sync path can drop a speech.
- Derive task accountability locally with getTaskAccountability and render all mascot instances through AivaMascot. Why: task completion immediately clears visual stress without extra model calls, with consistent reduced-motion support.
- Filter the wardrobe locally by Berlin month and weather, validate saved manual choices against that list, and render through AivaMascot with one shared automatic session choice. Why: all mascot sizes stay consistent and stale preferences cannot bypass seasonal restrictions, without extra AI calls.
- Keep Sanctuary as the initial view and the planner as its click destination; render the existing connected conversation beside the task panels, stacking on narrow screens. Why: keeps chat accessible without duplicating conversation or task state.
- Public transport routing uses the free keyless BVG/VBB API via plan_transit_route in transit.server.ts; pure buffer/step helpers live in transit.ts. Why: exact Berlin lines without a Maps key.
- Berlin career-event discovery reads public schema.org event data from Luma and parallel Meetup technology, AI, product management, startup, business and networking searches in events.server.ts; pure parsing/filtering lives in events.ts. Why: broader professional coverage without paid event APIs, preserving exact event links and deduplicating across feeds.
- Event cards validate external URLs through the browser-safe event-link helper and open them separately from calendar actions. Why: preserves direct RSVP destinations without treating a link click as booking confirmation.
- Validate and explicitly embed only the two public Cloud connection settings in Vite configuration, using tracked public defaults when deployment staging omits dot-env files; managed environment values take precedence. Repair reserved runtime bindings with the managed rebind tool, never edit generated clients. Why: prevents shipping an unconfigured browser bundle without exposing private credentials.
- Derive the weather effects around the mascot locally with getWeatherScene and render them inside AivaMascot as CSS-only layers sized in container units. Why: every mascot size shows the same sky without extra AI calls, and reduced-motion users get a still version.
- Derive XP, levels, streaks and unlocked outfits from the append-only wins list with getProgress in rewards.ts; pay out wins from one effect over the task list, never in individual completion handlers. Why: ticks, chat and sync all count once, and clearing finished to-dos never lowers progress.
