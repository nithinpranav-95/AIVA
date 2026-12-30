import { createLibrary, defineComponent, useRenderNode } from "@openuidev/react-lang";
import { z } from "zod/v4";
import React from "react";
import { AlertCircle, Calendar, CheckCircle2, ExternalLink, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getEventLink } from "@/lib/assistant/event-link";
import { useAivaActions } from "@/components/aiva-action-context";

/**
 * Container Card Component
 */
export const Card = defineComponent({
  name: "Card",
  description: "Container card for widgets, actions, and alerts.",
  props: z.object({
    children: z.any().describe("Content inside the card"),
    title: z.string().optional().describe("Optional card header title"),
  }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return (
    <div className="my-2.5 rounded-2xl border border-border/80 bg-card/85 p-4 shadow-sm backdrop-blur-sm space-y-3">
      {props.title && <h3 className="font-semibold text-sm text-foreground">{props.title}</h3>}
      {renderNode(props.children)}
    </div>
    );
  },
});

/**
 * Callout Component
 */
export const Callout = defineComponent({
  name: "Callout",
  description: "Informational callout box with an icon.",
  props: z.object({
    text: z.string().describe("Callout message"),
    variant: z.enum(["info", "warning", "success"]).optional().describe("Visual style"),
  }),
  component: ({ props }) => (
    <div className="my-2 flex items-start gap-2.5 rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-foreground">
      <AlertCircle className="size-4 text-blue-400 shrink-0 mt-0.5" />
      <span className="leading-relaxed">{props.text}</span>
    </div>
  ),
});

/**
 * Priority Alert Component
 * Renders urgent notices from Passport Authority, Consulates, or Critical deadlines.
 */
export const PriorityAlert = defineComponent({
  name: "PriorityAlert",
  description: "Urgent alert banner for Passport Authority of India, Visas, or critical notices.",
  props: z.object({
    title: z.string().describe("Alert headline, e.g. Passport Status Update"),
    details: z.string().describe("Actionable summary from the authority"),
    authority: z.string().optional().describe("Sender name e.g. Passport Authority of India"),
    deadline: z.string().optional().describe("Due date or appointment date if specified"),
    urgent: z.boolean().optional().describe("True if requires immediate reply or action"),
  }),
  component: ({ props }) => (
    <div className="my-2 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-foreground shadow-sm">
      <ShieldAlert className="size-5 text-rose-500 shrink-0 mt-0.5" />
      <div className="space-y-1 flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="font-semibold text-rose-400 text-sm leading-tight">{props.title}</h4>
          {props.authority && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300 bg-rose-500/20 px-2 py-0.5 rounded-full">
              {props.authority}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{props.details}</p>
        {props.deadline && (
          <div className="mt-1 flex items-center gap-1.5 text-xs text-rose-300 font-medium">
            <span>Action Deadline:</span>
            <span className="font-mono bg-rose-950/40 border border-rose-500/30 px-1.5 py-0.5 rounded text-[11px]">
              {props.deadline}
            </span>
          </div>
        )}
      </div>
    </div>
  ),
});

/**
 * Event Proposal Card Component
 * Renders detected meetup/booking/invitation from email with one-click calendar booking.
 */
export const EventProposalCard = defineComponent({
  name: "EventProposalCard",
  description: "Interactive event card with a direct source RSVP link and a separate calendar action. Pass the verified event URL as the fifth argument.",
  props: z.object({
    title: z.string().describe("Event name or invitation title"),
    datetime: z.string().describe("Date and time string"),
    location: z.string().optional().describe("Venue, address, or virtual meeting link"),
    sender: z.string().optional().describe("Who invited or sent the confirmation"),
    url: z.string().optional().describe("Exact original event RSVP URL from the tool result or email; never invent a URL"),
  }),
  component: ({ props }) => {
    const actions = useAivaActions();
    const [requested, setRequested] = React.useState(false);
    const eventLink = getEventLink(props.url);

    return (
      <div className="my-2 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card/70 p-4 shadow-sm hover:border-primary/40 transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Calendar className="size-5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-medium text-sm text-foreground break-words">{props.title}</h4>
            <p className="text-xs text-muted-foreground break-words">
              {props.datetime} {props.location ? `• ${props.location}` : ""}
            </p>
            {props.sender && (
              <p className="text-[11px] text-muted-foreground/80 mt-0.5">Via {props.sender}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {eventLink && (
          <Button asChild variant="outline" size="sm" className="text-xs">
            <a href={eventLink.url} target="_blank" rel="noopener noreferrer" aria-label={`${eventLink.label}: ${props.title}`}>
              <ExternalLink className="size-3.5" />
              {eventLink.label}
            </a>
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          disabled={!actions || actions.busy}
          onClick={() => {
            if (!actions || actions.busy) return;
            setRequested(true);
            actions.request(`Prepare a calendar proposal for ${props.title} at ${props.datetime}${props.location ? ` (${props.location})` : ""}${eventLink ? `. Source: ${eventLink.url}` : ""}. Show the exact slots and ask for my confirmation. This click is NOT confirmation to book.`);
          }}
          className="shrink-0 text-xs"
        >
          {requested ? (actions?.error ? "Retry proposal" : actions?.busy ? "Preparing…" : "Review in chat") : "Add to Calendar"}
        </Button>
        {requested && !actions?.busy && !actions?.error && <p className="w-full text-xs text-muted-foreground">Check the proposal in chat. Nothing is booked by this button.</p>}
        </div>
      </div>
    );
  },
});

/**
 * Task Tracker Card Component
 * Live interactive task status item.
 */
export const TaskItemCard = defineComponent({
  name: "TaskItemCard",
  description: "Visual to-do or habit card with interactive completion toggle.",
  props: z.object({
    title: z.string().describe("Task title"),
    due: z.string().optional().describe("Due date or time"),
    done: z.boolean().optional().describe("Whether task is currently finished"),
  }),
  component: ({ props }) => {
    const actions = useAivaActions();
    const matches = actions?.tasks.filter(t => t.title === props.title) ?? [];
    const task = matches.length === 1 ? matches[0] : undefined;
    const isDone = task?.done ?? Boolean(props.done);

    return (
      <div className="my-1.5 flex items-center justify-between gap-3 rounded-lg border border-border bg-card/50 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            aria-label={`${isDone ? "Reopen" : "Complete"} ${props.title}`}
            disabled={!task || !actions || actions.busy}
            onClick={() => {
              if (!task || !actions || actions.busy) return;
              actions.request(`Use update_task to set done=${!task.done} for task id ${JSON.stringify(task.id)} (${task.title}). Keep all its other fields unchanged.`);
            }}
            className={`size-4 rounded border flex items-center justify-center transition-colors ${
              isDone ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40 hover:border-primary"
            }`}
          >
            {isDone && <CheckCircle2 className="size-3.5" />}
          </button>
          <span className={`text-xs font-medium truncate ${isDone ? "line-through text-muted-foreground" : "text-foreground"}`}>
            {props.title}
          </span>
        </div>
        {props.due && (
          <span className="text-[11px] font-mono text-muted-foreground shrink-0 bg-secondary px-2 py-0.5 rounded">
            {props.due}
          </span>
        )}
      </div>
    );
  },
});

/**
 * OpenUI Generative Library for AIVA
 */
export const aivaLibrary = createLibrary({
  root: "Card",
  components: [
    Card,
    Callout,
    PriorityAlert,
    EventProposalCard,
    TaskItemCard,
  ],
});
