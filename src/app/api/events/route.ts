import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

/**
 * Photos arrive as an ordered array. Older admin builds (and any other caller)
 * may still send a single `image_url`, so accept both. The database trigger
 * mirrors the first entry back into `image_url` for app builds that predate
 * galleries, so we only ever have to write the array.
 */
function toImageUrls(body: { image_urls?: unknown; image_url?: unknown }): string[] {
  if (Array.isArray(body.image_urls)) {
    return body.image_urls.filter(
      (url): url is string => typeof url === 'string' && url.length > 0
    );
  }
  return typeof body.image_url === 'string' && body.image_url.length > 0
    ? [body.image_url]
    : [];
}

/** Extra dates beyond `event_date`: keep only valid ones, stored as ISO strings. */
function toExtraDates(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string' && !Number.isNaN(new Date(v).getTime()))
    .map((v) => new Date(v).toISOString());
}

/** Weekly repeat: {"type":"weekly","weekdays":[0-6,...],"until":"YYYY-MM-DD"|null}, or null for none. */
function toRepeatRule(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const raw = value as { type?: unknown; weekdays?: unknown; until?: unknown };
  if (raw.type !== 'weekly' || !Array.isArray(raw.weekdays)) return null;
  const weekdays = Array.from(
    new Set(raw.weekdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))
  ).sort((a, b) => a - b);
  if (weekdays.length === 0) return null;
  const until =
    typeof raw.until === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.until) ? raw.until : null;
  return { type: 'weekly', weekdays, until };
}

export async function GET(request: Request) {
  const { orgId } = await auth();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await getSupabaseAdmin()
    .from('events')
    .select('*')
    .eq('organization_id', orgId)
    .order('event_date', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(
    (data || []).map((event) => ({
      ...event,
      title: event.title ?? event.title_en ?? event.title_es ?? '',
      description: event.description ?? event.description_en ?? event.description_es ?? '',
    }))
  );
}

export async function POST(request: Request) {
  const { orgId } = await auth();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { data, error } = await getSupabaseAdmin()
    .from('events')
    .insert([{
      organization_id: orgId,
      title: body.title || '',
      title_en: body.title || '',
      title_es: body.title || '',
      description: body.description || null,
      description_en: body.description || null,
      description_es: body.description || null,
      event_date: body.event_date,
      location: body.location || null,
      extra_dates: toExtraDates(body.extra_dates),
      repeat_rule: toRepeatRule(body.repeat_rule),
      pinned: body.pinned === true,
      image_urls: toImageUrls(body),
      rsvp_fields: Array.isArray(body.rsvp_fields) ? body.rsvp_fields : [],
      created_by: 'admin',
    }])
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: Request) {
  const { orgId } = await auth();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const title = body.title || body.title_en || '';
  const description = body.description || body.description_en || null;
  const { data, error } = await getSupabaseAdmin()
    .from('events')
    .update({
      // Keep the legacy and bilingual columns in sync — the apps read the
      // *_en/*_es columns, so updating only `title`/`description` left edits
      // invisible on the site and app.
      title,
      title_en: title,
      title_es: title,
      description,
      description_en: description,
      description_es: description,
      event_date: body.event_date,
      location: body.location || null,
      extra_dates: toExtraDates(body.extra_dates),
      repeat_rule: toRepeatRule(body.repeat_rule),
      pinned: body.pinned === true,
      ...(body.image_urls !== undefined || body.image_url !== undefined
        ? { image_urls: toImageUrls(body) }
        : {}),
      ...(Array.isArray(body.rsvp_fields) ? { rsvp_fields: body.rsvp_fields } : {}),
    })
    .eq('id', body.id)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/** Quick toggle from the list: pin or unpin an event. */
export async function PATCH(request: Request) {
  const { orgId } = await auth();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  if (body.id === undefined || body.id === null) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const { data, error } = await getSupabaseAdmin()
    .from('events')
    .update({ pinned: body.pinned === true })
    .eq('id', body.id)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const { orgId } = await auth();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  const { error } = await getSupabaseAdmin()
    .from('events')
    .delete()
    .eq('id', id)
    .eq('organization_id', orgId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
