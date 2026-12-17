/**
 * Database types. Mirrors supabase/migrations.
 * After connecting a Supabase project, regenerate with:
 *   npx supabase gen types typescript --project-id <id> > src/types/database.ts
 * Keep this file in sync with every new migration.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamp = string;

export type ItemType = "idea" | "business";
export type ItemStage = "idea" | "validating" | "building" | "active";
export type MemberRole = "owner" | "editor" | "viewer";
export type TaskStatus = "open" | "done" | "cancelled";
export type TaskWorkState = "doing" | "waiting";
export type TaskWaitingReason = "answer" | "partner" | "blocked";
export type TaskUrgency = "urgent" | "medium" | "general";
/** 11b: what a task is. Missing before migration 0023 (then: "task"). */
export type TaskKind = "task" | "meeting" | "reminder";
export type TaskRemind = "at" | "before10" | "before15" | "morning";
export type ItemEventKind =
  | "create"
  | "stage"
  | "type"
  | "pause"
  | "resume"
  | "archive"
  | "restore"
  | "rename"
  | "details"
  | "next_task"
  | "task_create"
  | "task_complete"
  | "task_reopen"
  | "task_rename"
  | "task_assign"
  | "task_delete"
  | "invite"
  | "member_join"
  | "member_leave"
  | "member_remove"
  | "member_role"
  | "goal"
  | "goal_progress"
  | "task_due"
  | "score"
  | "park"
  | "unpark";

type Table<
  Row,
  Required extends keyof Row,
  Optional extends keyof Row = Exclude<keyof Row, Required>,
> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type ProfileRow = {
  id: string;
  display_name: string;
  email: string;
  timezone: string;
  week_start: number;
  focus_limit: number;
  stuck_days: number;
  parking_days: number;
  parking_score_unlock: boolean;
  active_limit: number;
  weekly_email: boolean;
  /** When the first-run welcome was finished or skipped (null = show it). */
  onboarded_at: Timestamp | null;
  push_morning: boolean;
  push_overdue: boolean;
  /** Working hours for "plan my day" (stage 9c), "HH:MM:SS". */
  work_start: string;
  work_end: string;
  /** Accessibility menu settings (stage 9f, migration 0018). */
  a11y_prefs: Json;
  /** "free" | "pro" | "family" | "founder" (plans table, stage 10). Set only on the server. */
  plan: string;
  /** End of the free Pro month (10b, migration 0020); missing before it runs. */
  trial_ends_at?: Timestamp | null;
  /** Marketing consent per channel (10b, migration 0020); missing before it runs. */
  phone?: string | null;
  marketing_email?: boolean;
  marketing_whatsapp?: boolean;
  marketing_sms?: boolean;
  trial_reminded_at?: Timestamp | null;
  /** For the unsubscribe link in emails (no login needed). */
  unsubscribe_token?: string;
  created_at: Timestamp;
};

export type MarketingChannel = "email" | "whatsapp" | "sms";

/** Consent log (10b): written only by triggers, with the full wording and its version. */
export type MarketingConsentRow = {
  id: string;
  user_id: string;
  action: "grant" | "withdraw";
  channels: MarketingChannel[];
  wording: string;
  version: string;
  source: "signup" | "settings" | "unsubscribe_link";
  created_at: Timestamp;
};

/** Subscription plans (stage 10a), editable in SQL. Prices in agorot incl. VAT. */
export type PlanRow = {
  id: string;
  name: string;
  monthly_price_agorot: number | null;
  yearly_price_agorot: number | null;
  /** null = unlimited */
  max_active_items: number | null;
  max_members: number;
  sort: number;
  is_public: boolean;
  updated_at: Timestamp;
};

/** 10e: subscriptions, payments and webhook events. Written only by the server (secret key). */
export type SubscriptionRow = {
  id: string;
  user_id: string;
  plan_id: string;
  period: "monthly" | "yearly";
  status: "pending" | "active" | "past_due" | "canceled" | "expired";
  provider: "payplus" | "max";
  provider_ref: string | null;
  current_period_end: Timestamp | null;
  cancel_at_period_end: boolean;
  canceled_at: Timestamp | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type PaymentRow = {
  id: string;
  user_id: string;
  subscription_id: string | null;
  amount_agorot: number;
  currency: "ILS";
  status: "succeeded" | "failed" | "refunded";
  provider: "payplus" | "max";
  provider_ref: string;
  invoice_number: string | null;
  invoice_url: string | null;
  paid_at: Timestamp | null;
  created_at: Timestamp;
};

/** 11c: the personal calendar link (the token is the secret). */
export type CalendarFeedRow = {
  id: string;
  user_id: string;
  token: string;
  created_at: Timestamp;
  revoked_at: Timestamp | null;
};

export type BillingEventRow = {
  provider: string;
  event_id: string;
  kind: string;
  payload: Json;
  received_at: Timestamp;
};

export type ItemRow = {
  id: string;
  owner_id: string;
  name: string;
  type: ItemType;
  stage: ItemStage;
  is_paused: boolean;
  /** New items start parked (stage 8c) and are activated later. */
  parked: boolean;
  /** 17ב: the personal "כללי" item (one per owner). Missing before migration 0031. */
  is_general?: boolean;
  /** 18 (migration 0032): manual importance order, focus now (+ optional end), not relevant. Missing before it runs. */
  importance_rank?: number | null;
  focus_now?: boolean;
  focus_until?: string | null;
  not_relevant_at?: Timestamp | null;
  description: string | null;
  notes: string | null;
  next_task_id: string | null;
  goal_text: string | null;
  goal_target: number | null;
  goal_current: number | null;
  goal_unit: string | null;
  /** YYYY-MM-DD */
  goal_due_on: string | null;
  /** Free note on where things stand ("25 לידים"), next to the number. */
  goal_note: string | null;
  score_need: number | null;
  score_payer: number | null;
  score_cost: number | null;
  score_profit: number | null;
  score_edge: number | null;
  score_scale: number | null;
  score_independence: number | null;
  /** Stage 3 (migration 0037). Missing before the migration runs. */
  score_basis?: unknown;
  scored_at: Timestamp | null;
  archived_at: Timestamp | null;
  stage_changed_at: Timestamp;
  /** 12ג (migration 0027). Missing before the migration runs. */
  tags?: string[];
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type ItemTemplateRow = {
  id: string;
  user_id: string;
  name: string;
  payload: Json;
  created_at: Timestamp;
};

export type FocusSessionRow = {
  id: string;
  user_id: string;
  item_id: string | null;
  task_id: string | null;
  started_at: Timestamp;
  minutes: number;
  created_at: Timestamp;
};

export type EmailInboxRow = {
  user_id: string;
  token: string;
  item_id: string | null;
  created_at: Timestamp;
};

export type InboundEmailRow = {
  message_id: string;
  user_id: string | null;
  task_id: string | null;
  received_at: Timestamp;
};

/** create_task_from_email (15ג). */
export type InboundEmailResult = "created" | "duplicate" | "unknown" | "no_item" | "not_editor";

export type SavedFilterRow = {
  id: string;
  user_id: string;
  name: string;
  path: "/items";
  query: string;
  created_at: Timestamp;
};

export type ItemMemberRow = {
  item_id: string;
  user_id: string;
  role: MemberRole;
  added_at: Timestamp;
  /** Area of responsibility (migration 0045), up to 60 characters. */
  responsibility: string | null;
};

export type InvitationRow = {
  id: string;
  item_id: string;
  email: string;
  role: MemberRole;
  token: string;
  invited_by: string | null;
  expires_at: Timestamp;
  accepted_at: Timestamp | null;
  created_at: Timestamp;
};

/** 18 (migration 0032): a project inside an item; every item has a default "כללי" one. */
export type ProjectRow = {
  id: string;
  item_id: string;
  name: string;
  is_default: boolean;
  position: number;
  archived_at: Timestamp | null;
  created_by: string | null;
  created_at: Timestamp;
  /** Migration 0042: only chosen participants see its tasks. Missing before the migration. */
  restricted?: boolean;
};

export type ProjectMemberRow = {
  project_id: string;
  user_id: string;
  added_by: string | null;
  created_at: Timestamp;
};

export type TaskRow = {
  id: string;
  item_id: string;
  title: string;
  assignee_id: string | null;
  status: TaskStatus;
  completed_at: Timestamp | null;
  completed_by: string | null;
  created_by: string | null;
  /** YYYY-MM-DD, optional due date */
  due_on: string | null;
  urgency: TaskUrgency | null;
  /** YYYY-MM-DD: the day I plan to do it (separate from the due date). */
  scheduled_on: string | null;
  /** HH:MM[:SS] local time on scheduled_on. */
  scheduled_at: string | null;
  duration_min: number | null;
  /** Phone reminder (stage 9b), sent to remind_user_id. */
  remind: TaskRemind | null;
  remind_user_id: string | null;
  /** Set by the reminders job only. */
  reminded_at: Timestamp | null;
  /** Recurring tasks (11a, migration 0022): the rule and template (parseRecurrence), the series, and
   *  the occurrence this one was created from. Missing before the migration runs. */
  recurrence?: Json | null;
  /** Missing before migration 0034: work state of an open task (null = to do), and why it waits. */
  work_state?: TaskWorkState | null;
  waiting_reason?: TaskWaitingReason | null;
  waiting_note?: string | null;
  /** Missing before migration 0033: how many times this occurrence was moved to another day. */
  postponed_count?: number;
  /** Missing before migration 0032. */
  project_id?: string | null;
  series_id?: string | null;
  prev_task_id?: string | null;
  kind?: TaskKind;
  /** Subtasks (12ב, migration 0026): [{id, title, done}]. Missing before the migration runs. */
  checklist?: Json;
  created_at: Timestamp;
};

/** Migration 0035: an extra goal of an item (the item's own goal fields stay the main goal). */
export type ItemGoalRow = {
  id: string;
  item_id: string;
  project_id: string | null;
  title: string;
  target: number | null;
  current: number;
  unit: string | null;
  due_on: string | null;
  note: string | null;
  position: number;
  reached_at: Timestamp | null;
  created_by: string | null;
  created_at: Timestamp;
};

/** Migration 0038: an income or expense of an item, in agorot. Visible to editors only. */
export type ItemFinanceRow = {
  id: string;
  item_id: string;
  kind: "income" | "expense";
  amount_agorot: number;
  occurred_on: string;
  category: string | null;
  note: string | null;
  created_by: string | null;
  created_at: Timestamp;
};

/** Migration 0039: a link in an item's documents folder. */
export type ItemDocumentRow = {
  id: string;
  item_id: string;
  title: string;
  /** A link, or null for an uploaded file (migration 0043). */
  url: string | null;
  note: string | null;
  visibility: "all" | "editors";
  storage_path?: string | null;
  file_name?: string | null;
  size_bytes?: number | null;
  mime_type?: string | null;
  created_by: string | null;
  created_at: Timestamp;
};

/** Migration 0040: AI assistant requests used in a month (Israel time, "YYYY-MM"). */
export type AiUsageRow = { user_id: string; month: string; used: number };

/** Migration 0041: a message from a person to the owner (feedback, bug report). */
export type FeedbackRow = {
  id: string;
  user_id: string;
  kind: "bug" | "idea" | "question";
  message: string;
  page: string | null;
  user_agent: string | null;
  created_at: Timestamp;
};

export type MilestoneKind =
  "spec" | "setup" | "launch" | "first_customer" | "profitability" | "expansion";

/** Migration 0035: one row per reached or planned milestone of an item. */
export type ItemMilestoneRow = {
  item_id: string;
  kind: MilestoneKind;
  due_on: string | null;
  done_on: string | null;
  updated_by: string | null;
  updated_at: Timestamp;
};

/** Migration 0034: "task_id waits for depends_on_id" (same item, no cycles). */
export type TaskDependencyRow = {
  task_id: string;
  depends_on_id: string;
  created_at: Timestamp;
};

export type TodaySelectionRow = {
  id: string;
  user_id: string;
  task_id: string;
  selected_on: string;
  removed_at: Timestamp | null;
  /** Missing before migration 0036: my manual place in the today list. */
  position?: number | null;
  created_at: Timestamp;
};

export type ItemEventRow = {
  id: string;
  item_id: string;
  kind: ItemEventKind;
  from_value: string | null;
  to_value: string | null;
  /** The task the event is about (kept after the task is deleted). */
  task_id: string | null;
  user_id: string | null;
  /** Name of the person a member event is about (kept after they leave). */
  target_name: string | null;
  created_at: Timestamp;
};

export type DismissedAlertRow = {
  user_id: string;
  kind: string;
  dismissed_at: Timestamp;
};

export type WeeklyFocusRow = {
  user_id: string;
  /** First day of the week the focus is for. */
  week_of: string;
  item_id: string;
  position: number;
  created_at: Timestamp;
};

export type PushSubscriptionRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string | null;
  created_at: Timestamp;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, "id">;
      items: Table<ItemRow, "owner_id" | "name" | "type">;
      item_members: Table<ItemMemberRow, "item_id" | "user_id" | "role">;
      invitations: Table<InvitationRow, "item_id" | "email" | "role">;
      tasks: Table<TaskRow, "item_id" | "title">;
      item_goals: Table<ItemGoalRow, "item_id" | "title">;
      item_milestones: Table<ItemMilestoneRow, "item_id" | "kind">;
      item_documents: Table<ItemDocumentRow, "item_id" | "title">;
      feedback: Table<FeedbackRow, "user_id" | "kind" | "message">;
      ai_usage: Table<AiUsageRow, "user_id" | "month">;
      item_finance_entries: Table<
        ItemFinanceRow,
        "item_id" | "kind" | "amount_agorot" | "occurred_on"
      >;
      task_dependencies: Table<TaskDependencyRow, "task_id" | "depends_on_id">;
      projects: Table<ProjectRow, "item_id" | "name">;
      project_members: Table<ProjectMemberRow, "project_id" | "user_id">;
      today_selections: Table<TodaySelectionRow, "task_id" | "selected_on">;
      item_events: Table<ItemEventRow, "item_id" | "kind">;
      dismissed_alerts: Table<DismissedAlertRow, "kind">;
      weekly_focus: Table<WeeklyFocusRow, "week_of" | "item_id" | "position">;
      push_subscriptions: Table<PushSubscriptionRow, "endpoint" | "p256dh" | "auth">;
      plans: Table<PlanRow, "id" | "name">;
      subscriptions: Table<SubscriptionRow, "user_id" | "plan_id" | "period" | "provider">;
      payments: Table<
        PaymentRow,
        "user_id" | "amount_agorot" | "status" | "provider" | "provider_ref"
      >;
      calendar_feeds: Table<CalendarFeedRow, "user_id">;
      billing_events: Table<BillingEventRow, "provider" | "event_id" | "kind">;
      saved_filters: Table<SavedFilterRow, "name" | "query">;
      item_templates: Table<ItemTemplateRow, "name" | "payload">;
      focus_sessions: Table<FocusSessionRow, "started_at" | "minutes">;
      email_inboxes: Table<EmailInboxRow, "user_id">;
      inbound_emails: Table<InboundEmailRow, "message_id">;
      marketing_consents: Table<
        MarketingConsentRow,
        "user_id" | "action" | "channels" | "wording" | "version" | "source"
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      delete_my_account: { Args: Record<string, never>; Returns: undefined };
      ensure_general_item: { Args: Record<string, never>; Returns: string | null };
      consume_ai_request: { Args: Record<string, never>; Returns: number };
      item_storage: { Args: { p_item: string }; Returns: { used: number; limit: number }[] };
      edit_task_checklist: {
        Args: {
          p_task: string;
          p_op: string;
          p_id?: string;
          p_title?: string;
          p_done?: boolean;
        };
        Returns: Json | null;
      };
      my_calendar_connection: {
        Args: Record<string, never>;
        Returns: {
          provider: string;
          connected_at: Timestamp;
          last_synced_at: Timestamp | null;
          last_error: string | null;
        }[];
      };
      renew_calendar_feed: { Args: Record<string, never>; Returns: string };
      renew_email_inbox: { Args: Record<string, never>; Returns: string };
      set_email_inbox_item: { Args: { p_item: string | null }; Returns: undefined };
      create_task_from_email: {
        Args: {
          p_token: string;
          p_message_id: string;
          p_title: string;
          p_scheduled_on?: string | null;
          p_scheduled_at?: string | null;
          p_urgency?: string | null;
        };
        Returns: InboundEmailResult;
      };
      revoke_calendar_feed: { Args: Record<string, never>; Returns: undefined };
      unsubscribe_marketing: {
        Args: { p_token: string; p_channel: MarketingChannel };
        Returns: boolean;
      };
      item_role: { Args: { p_item_id: string }; Returns: MemberRole | null };
      invitation_preview: {
        Args: { p_token: string };
        Returns: {
          item_name: string | null;
          inviter_name: string | null;
          role: MemberRole | null;
          email: string | null;
          status: "valid" | "expired" | "accepted" | "not_found";
        }[];
      };
      accept_invitation: { Args: { p_token: string }; Returns: string };
    };
    Enums: {
      item_type: ItemType;
      item_stage: ItemStage;
      member_role: MemberRole;
      task_status: TaskStatus;
      item_event_kind: ItemEventKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
