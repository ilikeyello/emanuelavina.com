'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Plus,
  Trash2,
  Calendar,
  MapPin,
  Users,
  ChevronDown,
  ChevronUp,
  Pencil,
  GripVertical,
  Pin,
  PinOff,
  Repeat,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import RichTextEditor from '@/components/ui/RichTextEditor';
import MultiImageUpload from '@/components/ui/MultiImageUpload';

interface BulletinBoardManagerProps {
  orgId: string;
}

type ItemType = 'announcement' | 'event' | 'post';
type Filter = 'all' | ItemType;

// ── Data shapes (as the API returns them) ───────────────────────────────────

interface RepeatRule {
  type: 'weekly';
  /** 0 = Sunday ... 6 = Saturday */
  weekdays: number[];
  until?: string | null;
}

interface RawAnnouncement {
  id: number;
  title: string;
  content: string;
  priority: string;
  kind?: string | null;
  pinned?: boolean | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  expires_at: string | null;
  created_at: string;
}

type RsvpFieldType = 'text' | 'number' | 'select' | 'boolean' | 'multiselect';

interface RsvpField {
  key: string;
  label: string;
  type: RsvpFieldType;
  required: boolean;
  options: string[];
}

// Builder-only shape: options edited as raw comma-separated text.
interface BuilderField {
  key: string;
  label: string;
  type: RsvpFieldType;
  required: boolean;
  optionsText: string;
}

interface EventRsvp {
  id: number;
  user_name: string | null;
  user_email: string | null;
  attendees: number | null;
  responses: Record<string, unknown> | null;
  created_at: string;
}

interface RawEvent {
  id: number;
  title: string;
  description: string | null;
  event_date: string;
  extra_dates?: string[] | null;
  repeat_rule?: RepeatRule | null;
  pinned?: boolean | null;
  location: string | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  rsvp_fields?: RsvpField[] | null;
  created_at: string;
}

type BoardItem =
  | { type: 'announcement' | 'post'; key: string; pinned: boolean; created: number; data: RawAnnouncement }
  | { type: 'event'; key: string; pinned: boolean; created: number; data: RawEvent };

interface RsvpPanel {
  open: boolean;
  loading: boolean;
  rows?: EventRsvp[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const FIELD_TYPE_LABELS: Record<RsvpFieldType, string> = {
  text: 'Short text',
  number: 'Number',
  select: 'Dropdown (pick one)',
  boolean: 'Yes / No',
  multiselect: 'Checkboxes (pick several)',
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TYPE_LABELS: Record<ItemType, string> = {
  announcement: 'Announcement',
  event: 'Event',
  post: 'Post',
};

const TYPE_BADGE: Record<ItemType, string> = {
  announcement: 'bg-blue-100 text-blue-800',
  event: 'bg-green-100 text-green-800',
  post: 'bg-purple-100 text-purple-800',
};

const emptyForm = {
  type: 'announcement' as ItemType,
  title: '',
  content: '',
  image_urls: [] as string[],
  pinned: false,
  // announcement / post
  priority: 'normal',
  expires_at: '',
  // event
  event_date: '',
  extra_dates: [] as string[],
  location: '',
  repeat_on: false,
  repeat_days: [] as number[],
  repeat_until: '',
};

const makeKey = () => `f_${Math.random().toString(36).slice(2, 9)}`;

const toBuilderFields = (fields?: RsvpField[] | null): BuilderField[] =>
  (fields ?? []).map((f) => ({
    key: f.key || makeKey(),
    label: f.label ?? '',
    type: (f.type as RsvpFieldType) ?? 'text',
    required: !!f.required,
    optionsText: Array.isArray(f.options) ? f.options.join(', ') : '',
  }));

const toStoredFields = (fields: BuilderField[]): RsvpField[] =>
  fields
    .filter((f) => f.label.trim().length > 0)
    .map((f) => ({
      key: f.key,
      label: f.label.trim(),
      type: f.type,
      required: f.required,
      options:
        f.type === 'select' || f.type === 'multiselect'
          ? f.optionsText.split(',').map((o) => o.trim()).filter(Boolean)
          : [],
    }));

const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatAnswer = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—';
  return String(value);
};

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

/** One-line summary of when an event happens, for the list. */
const describeSchedule = (e: RawEvent): string => {
  const parts = [formatWhen(e.event_date)];
  const extra = e.extra_dates?.length ?? 0;
  if (extra > 0) parts.push(`+${extra} more date${extra === 1 ? '' : 's'}`);
  if (e.repeat_rule?.weekdays?.length) {
    const days = e.repeat_rule.weekdays.map((d) => WEEKDAYS[d]).join(', ');
    const until = e.repeat_rule.until
      ? ` until ${new Date(`${e.repeat_rule.until}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : '';
    parts.push(`Every ${days}${until}`);
  }
  return parts.join(' · ');
};

// ── Component ────────────────────────────────────────────────────────────────

export default function BulletinBoardManager({ orgId }: BulletinBoardManagerProps) {
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<RawAnnouncement[]>([]);
  const [events, setEvents] = useState<RawEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [showForm, setShowForm] = useState(false);
  // Editing an existing item: which kind of record it is, and its id.
  const [editing, setEditing] = useState<{ type: ItemType; id: number } | null>(null);
  // Bumped whenever the form is (re)opened so the rich-text editor starts fresh.
  const [formKey, setFormKey] = useState(0);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [fields, setFields] = useState<BuilderField[]>([]);
  const [rsvpPanels, setRsvpPanels] = useState<Record<number, RsvpPanel>>({});

  const fetchAll = useCallback(async () => {
    try {
      const [aRes, eRes] = await Promise.all([
        fetch(`/api/announcements?orgId=${orgId}`),
        fetch(`/api/events?orgId=${orgId}`),
      ]);
      if (aRes.ok) setAnnouncements(await aRes.json());
      if (eRes.ok) setEvents(await eRes.json());
      if (!aRes.ok || !eRes.ok) {
        toast({ title: 'Error', description: 'Some of the bulletin board failed to load', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load the bulletin board', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [orgId, toast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const items: BoardItem[] = useMemo(() => {
    const list: BoardItem[] = [
      ...announcements.map((a): BoardItem => {
        const type: 'announcement' | 'post' = a.kind === 'post' ? 'post' : 'announcement';
        return { type, key: `${type}-${a.id}`, pinned: a.pinned === true, created: new Date(a.created_at).getTime(), data: a };
      }),
      ...events.map((e): BoardItem => ({
        type: 'event',
        key: `event-${e.id}`,
        pinned: e.pinned === true,
        created: new Date(e.created_at).getTime(),
        data: e,
      })),
    ];
    // Pinned on top, then newest first.
    return list.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created - a.created);
  }, [announcements, events]);

  const counts = useMemo(
    () => ({
      all: items.length,
      announcement: items.filter((i) => i.type === 'announcement').length,
      event: items.filter((i) => i.type === 'event').length,
      post: items.filter((i) => i.type === 'post').length,
    }),
    [items]
  );

  const visible = filter === 'all' ? items : items.filter((i) => i.type === filter);

  // ── Form open / close ──
  const closeForm = () => {
    setFormData({ ...emptyForm });
    setFields([]);
    setEditing(null);
    setShowForm(false);
  };

  const startCreate = () => {
    setFormData({ ...emptyForm, type: filter === 'event' || filter === 'post' ? filter : 'announcement' });
    setFields([]);
    setEditing(null);
    setFormKey((k) => k + 1);
    setShowForm(true);
  };

  const startEdit = (item: BoardItem) => {
    setEditing({ type: item.type, id: item.data.id });
    if (item.type === 'event') {
      const e = item.data;
      const rule = e.repeat_rule;
      setFormData({
        ...emptyForm,
        type: 'event',
        title: e.title ?? '',
        content: e.description ?? '',
        pinned: e.pinned === true,
        event_date: toLocalInput(e.event_date),
        extra_dates: (e.extra_dates ?? []).map(toLocalInput).filter(Boolean),
        location: e.location ?? '',
        repeat_on: !!rule?.weekdays?.length,
        repeat_days: rule?.weekdays ?? [],
        repeat_until: rule?.until ?? '',
        // Events created before galleries only have image_url — show it as the
        // first photo so editing one doesn't silently drop its image.
        image_urls: e.image_urls?.length ? e.image_urls : e.image_url ? [e.image_url] : [],
      });
      setFields(toBuilderFields(e.rsvp_fields));
    } else {
      const a = item.data;
      setFormData({
        ...emptyForm,
        type: item.type,
        title: a.title ?? '',
        content: a.content ?? '',
        pinned: a.pinned === true,
        priority: a.priority === 'urgent' ? 'urgent' : 'normal',
        expires_at: toLocalInput(a.expires_at),
        image_urls: a.image_urls?.length ? a.image_urls : a.image_url ? [a.image_url] : [],
      });
      setFields([]);
    }
    setFormKey((k) => k + 1);
    setShowForm(true);
  };

  // ── Event dates ──
  const addExtraDate = () => setFormData((f) => ({ ...f, extra_dates: [...f.extra_dates, ''] }));
  const updateExtraDate = (index: number, value: string) =>
    setFormData((f) => ({ ...f, extra_dates: f.extra_dates.map((d, i) => (i === index ? value : d)) }));
  const removeExtraDate = (index: number) =>
    setFormData((f) => ({ ...f, extra_dates: f.extra_dates.filter((_, i) => i !== index) }));

  const toggleRepeat = (on: boolean) =>
    setFormData((f) => {
      // Start with the weekday of the first date selected, so one click is enough for "every week".
      const firstDay = f.event_date ? new Date(f.event_date).getDay() : NaN;
      const days = on && f.repeat_days.length === 0 && !Number.isNaN(firstDay) ? [firstDay] : f.repeat_days;
      return { ...f, repeat_on: on, repeat_days: days };
    });

  const toggleWeekday = (day: number) =>
    setFormData((f) => ({
      ...f,
      repeat_days: f.repeat_days.includes(day)
        ? f.repeat_days.filter((d) => d !== day)
        : [...f.repeat_days, day].sort((a, b) => a - b),
    }));

  // ── RSVP question builder ──
  const addField = () =>
    setFields((prev) => [...prev, { key: makeKey(), label: '', type: 'text', required: false, optionsText: '' }]);
  const updateField = (index: number, patch: Partial<BuilderField>) =>
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  const removeField = (index: number) => setFields((prev) => prev.filter((_, i) => i !== index));

  const toggleRsvps = async (eventId: number) => {
    const current = rsvpPanels[eventId];
    if (current?.open) {
      setRsvpPanels((p) => ({ ...p, [eventId]: { ...current, open: false } }));
      return;
    }
    if (current?.rows) {
      setRsvpPanels((p) => ({ ...p, [eventId]: { ...current, open: true } }));
      return;
    }
    setRsvpPanels((p) => ({ ...p, [eventId]: { open: true, loading: true } }));
    try {
      const res = await fetch(`/api/events/rsvps?eventId=${eventId}`);
      const rows: EventRsvp[] = res.ok ? await res.json() : [];
      setRsvpPanels((p) => ({ ...p, [eventId]: { open: true, loading: false, rows } }));
    } catch {
      setRsvpPanels((p) => ({ ...p, [eventId]: { open: true, loading: false, rows: [] } }));
    }
  };

  // ── Save ──
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = editing !== null;
    const type = formData.type;

    let url: string;
    let payload: Record<string, unknown>;

    if (type === 'event') {
      const first = new Date(formData.event_date);
      if (Number.isNaN(first.getTime())) {
        toast({ title: 'Error', description: 'Pick a date and time for the event', variant: 'destructive' });
        return;
      }
      if (formData.repeat_on && formData.repeat_days.length === 0) {
        toast({ title: 'Error', description: 'Pick at least one day for the weekly repeat', variant: 'destructive' });
        return;
      }
      const extra: string[] = [];
      for (const raw of formData.extra_dates) {
        if (!raw) continue; // an empty row is just ignored
        const d = new Date(raw);
        if (Number.isNaN(d.getTime())) {
          toast({ title: 'Error', description: 'One of the extra dates is not valid', variant: 'destructive' });
          return;
        }
        // Skip repeats of the first date or of each other.
        if (d.getTime() !== first.getTime() && !extra.includes(d.toISOString())) extra.push(d.toISOString());
      }
      extra.sort();

      url = '/api/events';
      payload = {
        ...(isEdit ? { id: editing!.id } : {}),
        title: formData.title,
        description: formData.content || null,
        event_date: first.toISOString(),
        extra_dates: extra,
        repeat_rule: formData.repeat_on
          ? { type: 'weekly', weekdays: formData.repeat_days, until: formData.repeat_until || null }
          : null,
        pinned: formData.pinned,
        location: formData.location || null,
        image_urls: formData.image_urls,
        rsvp_fields: toStoredFields(fields),
      };
    } else {
      url = '/api/announcements';
      payload = {
        ...(isEdit ? { id: editing!.id } : {}),
        kind: type,
        title: formData.title,
        content: formData.content,
        priority: type === 'post' ? 'normal' : formData.priority,
        pinned: formData.pinned,
        image_urls: formData.image_urls,
        // datetime-local has no time zone: convert so it means the admin's local time.
        expires_at: formData.expires_at ? new Date(formData.expires_at).toISOString() : null,
      };
    }

    setSubmitting(true);
    try {
      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        toast({
          title: 'Success',
          description: `${TYPE_LABELS[type]} ${isEdit ? 'updated' : 'created successfully'}`,
        });
        closeForm();
        fetchAll();
      } else {
        const err = await response.json().catch(() => ({ error: 'Unknown error' }));
        toast({ title: 'Error', description: err.error || `Failed to save ${TYPE_LABELS[type].toLowerCase()}`, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: `Failed to save ${TYPE_LABELS[type].toLowerCase()}`, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: BoardItem) => {
    const label = TYPE_LABELS[item.type].toLowerCase();
    if (!confirm(`Are you sure you want to delete this ${label}?`)) return;
    const base = item.type === 'event' ? '/api/events' : '/api/announcements';
    try {
      const response = await fetch(`${base}?id=${item.data.id}`, { method: 'DELETE' });
      if (response.ok) {
        toast({ title: 'Success', description: `${TYPE_LABELS[item.type]} deleted successfully` });
        fetchAll();
      } else {
        const err = await response.json().catch(() => ({ error: 'Unknown error' }));
        toast({ title: 'Error', description: err.error || `Failed to delete ${label}`, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: `Failed to delete ${label}`, variant: 'destructive' });
    }
  };

  const handleTogglePin = async (item: BoardItem) => {
    const base = item.type === 'event' ? '/api/events' : '/api/announcements';
    try {
      const response = await fetch(base, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.data.id, pinned: !item.pinned }),
      });
      if (response.ok) {
        fetchAll();
      } else {
        toast({ title: 'Error', description: 'Failed to change pin', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to change pin', variant: 'destructive' });
    }
  };

  if (loading) return <div>Loading bulletin board...</div>;

  const isEvent = formData.type === 'event';
  const typeLocked = editing !== null && (editing.type === 'event' || formData.type === 'event');

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-lg font-semibold">Bulletin Board</h3>
        <Button onClick={() => (showForm ? closeForm() : startCreate())}>
          <Plus className="h-4 w-4 mr-2" />
          Add to Bulletin Board
        </Button>
      </div>

      {showForm && (
        <form key={formKey} onSubmit={handleSubmit} className="border rounded-lg p-4 space-y-4">
          <h4 className="font-medium border-b pb-2">
            {editing ? `Edit ${TYPE_LABELS[formData.type]}` : `Create ${TYPE_LABELS[formData.type]}`}
          </h4>

          {/* What is this? */}
          <div className="space-y-2">
            <Label>What is this?</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['announcement', 'event', 'post'] as ItemType[]).map((t) => {
                const selected = formData.type === t;
                // An event is stored separately from announcements and posts, so
                // once it exists its type can't be switched (and vice versa).
                const disabled = editing !== null && (t === 'event') !== (editing.type === 'event');
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={disabled}
                    onClick={() => setFormData({ ...formData, type: t })}
                    className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                    }`}
                  >
                    {TYPE_LABELS[t]}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {formData.type === 'announcement' && 'Shows on the Home page and sends a notification to the app.'}
              {formData.type === 'event' && 'Has dates (one, several, or weekly) and RSVPs. Sends a notification to the app.'}
              {formData.type === 'post' && 'A regular post for the Bulletin Board. Does not show on Home and sends no notification.'}
              {typeLocked && ' Events can’t be switched to another type once created.'}
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder={isEvent ? 'Sunday Service' : 'Enter a title'}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>{isEvent ? 'Description' : 'Content *'}</Label>
              <RichTextEditor
                content={formData.content}
                onChange={(content) => setFormData({ ...formData, content })}
                placeholder={isEvent ? 'Describe your event...' : 'Write here...'}
              />
            </div>
            <div className="space-y-2">
              <Label>Photos</Label>
              <MultiImageUpload
                value={formData.image_urls}
                onChange={(urls) => setFormData({ ...formData, image_urls: urls })}
                label={`${TYPE_LABELS[formData.type]} photo`}
              />
            </div>
          </div>

          {/* Event: dates + repeat + location */}
          {isEvent && (
            <div className="space-y-4 border-t pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="event_date">Date & Time *</Label>
                  <Input
                    id="event_date"
                    type="datetime-local"
                    value={formData.event_date}
                    onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Main Sanctuary"
                  />
                </div>
              </div>

              {/* More dates */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>More dates</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addExtraDate}>
                    <Plus className="h-4 w-4 mr-1" /> Add another date
                  </Button>
                </div>
                {formData.extra_dates.length === 0 ? (
                  <p className="text-sm text-muted-foreground/70">
                    One date only. Add more if the event happens on several days (like a revival Fri, Sat and Sun).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {formData.extra_dates.map((value, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          type="datetime-local"
                          value={value}
                          onChange={(e) => updateExtraDate(index, e.target.value)}
                          aria-label={`Extra date ${index + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeExtraDate(index)}
                          className="text-muted-foreground/70 hover:text-red-600 shrink-0"
                          aria-label="Remove date"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Weekly repeat */}
              <div className="space-y-3 rounded-md border bg-muted/40 p-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={formData.repeat_on}
                    onChange={(e) => toggleRepeat(e.target.checked)}
                    className="h-4 w-4 rounded border-input"
                  />
                  <Repeat className="h-4 w-4" /> Repeats every week
                </label>
                {formData.repeat_on && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {WEEKDAYS.map((name, day) => {
                        const on = formData.repeat_days.includes(day);
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => toggleWeekday(day)}
                            aria-pressed={on}
                            className={`h-9 min-w-12 rounded-md border px-3 text-sm font-medium transition-colors ${
                              on ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                            }`}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-1 sm:max-w-xs">
                      <Label htmlFor="repeat_until" className="text-xs">Stop repeating after (optional)</Label>
                      <Input
                        id="repeat_until"
                        type="date"
                        value={formData.repeat_until}
                        onChange={(e) => setFormData({ ...formData, repeat_until: e.target.value })}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Repeats on these days at the same time as the first date, starting from the first date.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Announcement / post: priority + expiry */}
          {!isEvent && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t pt-4">
              {formData.type === 'announcement' && (
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <select
                    id="priority"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent (highlighted in the app)</option>
                  </select>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="expires_at">Hide after (optional)</Label>
                <Input
                  id="expires_at"
                  type="datetime-local"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* Pin */}
          <label className="flex items-start gap-2 rounded-md border p-3 text-sm">
            <input
              type="checkbox"
              checked={formData.pinned}
              onChange={(e) => setFormData({ ...formData, pinned: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-input"
            />
            <span>
              <span className="font-medium flex items-center gap-1"><Pin className="h-4 w-4" /> Pin to the top</span>
              <span className="block text-xs text-muted-foreground">
                Pinned items stay at the top of the Bulletin Board until you unpin them.
              </span>
            </span>
          </label>

          {/* Event: custom RSVP questions */}
          {isEvent && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Label>Custom RSVP questions</Label>
                  <p className="text-xs text-muted-foreground">
                    Asked in the app when someone RSVPs to this event. Name and party size are always collected.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addField} className="w-full shrink-0 sm:w-auto">
                  <Plus className="h-4 w-4 mr-1" /> Add question
                </Button>
              </div>

              {fields.length === 0 ? (
                <p className="text-sm text-muted-foreground/70">No custom questions. Add one to collect extra info per event.</p>
              ) : (
                <div className="space-y-3">
                  {fields.map((field, index) => (
                    <div key={field.key} className="rounded-md border bg-muted/40 p-3 space-y-3">
                      <div className="flex items-start gap-2">
                        <GripVertical className="h-4 w-4 text-muted-foreground/50 mt-2.5 shrink-0" />
                        <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Question</Label>
                            <Input
                              value={field.label}
                              onChange={(e) => updateField(index, { label: e.target.value })}
                              placeholder="e.g. Number of children"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Answer type</Label>
                            <select
                              value={field.type}
                              onChange={(e) => updateField(index, { type: e.target.value as RsvpFieldType })}
                              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                              {Object.entries(FIELD_TYPE_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeField(index)}
                          className="mt-6 text-muted-foreground/70 hover:text-red-600 shrink-0"
                          aria-label="Remove question"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {(field.type === 'select' || field.type === 'multiselect') && (
                        <div className="space-y-1 pl-6">
                          <Label className="text-xs">Options (comma-separated)</Label>
                          <Input
                            value={field.optionsText}
                            onChange={(e) => updateField(index, { optionsText: e.target.value })}
                            placeholder="e.g. 9am, 11am, 6pm"
                          />
                        </div>
                      )}

                      <label className="flex items-center gap-2 pl-6 text-sm text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) => updateField(index, { required: e.target.checked })}
                          className="h-4 w-4 rounded border-input"
                        />
                        Required
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
            <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? `Update ${TYPE_LABELS[formData.type]}` : `Save ${TYPE_LABELS[formData.type]}`}
            </Button>
          </div>
        </form>
      )}

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {([
          ['all', 'All'],
          ['announcement', 'Announcements'],
          ['event', 'Events'],
          ['post', 'Posts'],
        ] as [Filter, string][]).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${
              filter === value ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
            }`}
          >
            {label} ({counts[value]})
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {visible.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Nothing here yet. Add your first item!</p>
        ) : (
          visible.map((item) => {
            const isEventItem = item.type === 'event';
            const panel = isEventItem ? rsvpPanels[item.data.id] : undefined;
            const customFields = isEventItem ? (item.data as RawEvent).rsvp_fields ?? [] : [];
            return (
              <div key={item.key} className="border rounded-lg overflow-hidden">
                <div className="p-4 flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${TYPE_BADGE[item.type]}`}>
                        {TYPE_LABELS[item.type]}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-800 font-medium">
                          <Pin className="h-3 w-3" /> Pinned
                        </span>
                      )}
                      {item.type === 'announcement' && (item.data as RawAnnouncement).priority === 'urgent' && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-800 font-medium">Urgent</span>
                      )}
                      <h4 className="font-semibold truncate">{item.data.title}</h4>
                    </div>

                    {(() => {
                      const body = isEventItem ? (item.data as RawEvent).description : (item.data as RawAnnouncement).content;
                      return body ? (
                        <div className="text-sm text-muted-foreground mb-3 break-words overflow-hidden">
                          <div dangerouslySetInnerHTML={{ __html: body }} className="prose prose-sm max-w-none" />
                        </div>
                      ) : null;
                    })()}

                    {isEventItem ? (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 shrink-0" />
                          <span>{describeSchedule(item.data as RawEvent)}</span>
                        </div>
                        {(item.data as RawEvent).location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4 shrink-0" />
                            <span className="truncate">{(item.data as RawEvent).location}</span>
                          </div>
                        )}
                        {customFields.length > 0 && (
                          <span className="shrink-0 text-muted-foreground/70">
                            {customFields.length} custom question{customFields.length !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground/70">
                        Created: {new Date(item.data.created_at).toLocaleString()}
                        {(item.data as RawAnnouncement).expires_at &&
                          ` | Hides: ${new Date((item.data as RawAnnouncement).expires_at as string).toLocaleString()}`}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end shrink-0">
                    {isEventItem && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleRsvps(item.data.id)}
                        className="flex items-center gap-1"
                      >
                        <Users className="h-4 w-4" />
                        RSVPs
                        {panel?.open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTogglePin(item)}
                      className="flex items-center gap-1"
                      title={item.pinned ? 'Unpin' : 'Pin to top'}
                    >
                      {item.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                      {item.pinned ? 'Unpin' : 'Pin'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => startEdit(item)} className="flex items-center gap-1">
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(item)}
                      className="text-red-600 hover:text-red-700"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* RSVPs panel */}
                {isEventItem && panel?.open && (
                  <div className="border-t bg-muted/40 px-4 py-3">
                    {panel.loading ? (
                      <p className="text-sm text-muted-foreground">Loading RSVPs…</p>
                    ) : panel.rows && panel.rows.length > 0 ? (
                      <>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70 mb-2">
                          {panel.rows.length} RSVP{panel.rows.length !== 1 ? 's' : ''}
                          {' · '}
                          {panel.rows.reduce((sum, r) => sum + (r.attendees || 1), 0)} total attending
                        </p>
                        <div className="-mx-4 overflow-x-auto px-4">
                          <table className="w-full min-w-[520px] text-sm border-collapse">
                            <thead>
                              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground/70">
                                <th className="py-2 pr-4 font-semibold">Name</th>
                                <th className="py-2 pr-4 font-semibold">Email</th>
                                <th className="py-2 pr-4 font-semibold">Party</th>
                                {customFields.map((f) => (
                                  <th key={f.key} className="py-2 pr-4 font-semibold whitespace-nowrap">{f.label}</th>
                                ))}
                                <th className="py-2 pr-4 font-semibold">Date</th>
                              </tr>
                            </thead>
                            <tbody>
                              {panel.rows.map((rsvp) => (
                                <tr key={rsvp.id} className="border-t bg-card">
                                  <td className="py-2 pr-4 font-medium">{rsvp.user_name || 'Anonymous'}</td>
                                  <td className="py-2 pr-4 text-muted-foreground">{rsvp.user_email || '—'}</td>
                                  <td className="py-2 pr-4">{rsvp.attendees ?? 1}</td>
                                  {customFields.map((f) => (
                                    <td key={f.key} className="py-2 pr-4 text-foreground/80">
                                      {formatAnswer(rsvp.responses ? rsvp.responses[f.key] : undefined)}
                                    </td>
                                  ))}
                                  <td className="py-2 pr-4 text-muted-foreground/70 whitespace-nowrap">
                                    {new Date(rsvp.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">No RSVPs yet.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
