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
- Tasks and chat history live in browser localStorage; the client sends tasks with each request and applies task-tool outputs by toolCallId. Why: user chose single conversation, browser-only storage.
- Derive task accountability locally with getTaskAccountability and render all mascot instances through AivaMascot. Why: task completion immediately clears visual stress without extra model calls, with consistent reduced-motion support.
