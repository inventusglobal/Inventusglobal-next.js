import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { listTasks } from '@/lib/agency-intake-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const token = process.env.AGENCY_OPS_TOKEN;
  const actual = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + (token || ''));
  if (!token || token.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json({ tasks: await listTasks() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Tasks unavailable' }, { status: 503 });
  }
}
