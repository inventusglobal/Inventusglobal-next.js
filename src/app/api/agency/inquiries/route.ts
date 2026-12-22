import { NextResponse } from 'next/server';
import { validateIntake } from '@/lib/agency-intake';
import { saveIntake } from '@/lib/agency-intake-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (process.env.AGENCY_INTAKE_ENABLED !== 'true') {
    return NextResponse.json({ error: 'Intake is currently unavailable.' }, { status: 503 });
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ error: 'JSON required.' }, { status: 415 });
  }
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        return NextResponse.json({ error: 'Request too large.' }, { status: 413 });
      }
      chunks.push(value);
    }
    const input = validateIntake(JSON.parse(Buffer.concat(chunks).toString('utf8')));
    if (!input) return NextResponse.json({ error: 'Check the required fields and consent.' }, { status: 400 });
    const result = await saveIntake(input);
    if (!result) return NextResponse.json({ error: 'Request ID already used.' }, { status: 409 });
    return NextResponse.json({ success: true, reference: result.id }, { status: result.duplicate ? 200 : 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
    console.error('Agency intake could not be saved.');
    return NextResponse.json({ error: 'Unable to save your request. Please try again.' }, { status: 503 });
  }
}
