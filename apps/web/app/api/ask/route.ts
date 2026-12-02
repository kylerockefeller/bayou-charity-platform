import { NextResponse } from 'next/server';
import {
  ASK_TEMPERATURE,
  DEFAULT_ASK_MODEL,
  MAX_MESSAGE_CHARS,
  MAX_OUTPUT_TOKENS,
  MAX_TURNS,
  NOT_CONFIGURED_MESSAGE,
  SAFE_REFUSAL,
  SYSTEM_PROMPT,
  screenInput,
  screenOutput,
} from '@/lib/ask/guard';
import { allowAsk } from '@/lib/ask/rate-limit';
import { isStagingHostname } from '@/lib/staging-host';

export const runtime = 'nodejs';

type Turn = { role: 'user' | 'assistant'; content: string };

function hostOf(request: Request): string | null {
  return request.headers.get('x-forwarded-host') ?? request.headers.get('host');
}

function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? 'unknown';
}

function turnsFrom(body: unknown): Turn[] | null {
  if (!body || typeof body !== 'object' || !Array.isArray((body as { messages?: unknown }).messages)) {
    return null;
  }
  const messages = (body as { messages: unknown[] }).messages;
  const turns: Turn[] = [];
  for (const item of messages) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null;
    if (content.length > MAX_MESSAGE_CHARS) return null;
    turns.push({ role, content });
  }
  if (turns.length === 0 || turns.length > MAX_TURNS || turns[turns.length - 1].role !== 'user') return null;
  return turns;
}

export async function POST(request: Request) {
  if (!isStagingHostname(hostOf(request))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (!allowAsk(clientIp(request))) {
    return NextResponse.json({ error: 'Please wait a bit and try again.' }, { status: 429 });
  }

  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: NOT_CONFIGURED_MESSAGE }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a short question.' }, { status: 400 });
  }
  const turns = turnsFrom(body);
  if (!turns) {
    return NextResponse.json({ error: 'Send up to six short messages, ending with your question.' }, { status: 400 });
  }

  for (const turn of turns) {
    if (turn.role !== 'user') continue;
    const blocked = screenInput(turn.content);
    if (blocked) return NextResponse.json({ reply: blocked });
  }

  const model = process.env.ASK_MODEL || DEFAULT_ASK_MODEL;
  let upstream: Response;
  try {
    upstream = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: ASK_TEMPERATURE,
        max_tokens: MAX_OUTPUT_TOKENS,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...turns],
      }),
    });
  } catch {
    return NextResponse.json({ error: "The guide couldn't answer just now." }, { status: 502 });
  }

  if (!upstream.ok) {
    return NextResponse.json({ error: "The guide couldn't answer just now." }, { status: 502 });
  }

  const payload = await upstream.json() as { choices?: { message?: { content?: string } }[] };
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return NextResponse.json({ reply: SAFE_REFUSAL });
  }
  return NextResponse.json({ reply: screenOutput(content) });
}
