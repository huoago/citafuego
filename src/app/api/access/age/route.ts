import { NextRequest, NextResponse } from 'next/server';
import { ageDeclarationCookie, ageDeclarationDestination, ageDeclarationLifetime, ageDeclarationVersion } from '@/lib/age-declaration';

import {hasAgeDeclaration} from '@/lib/age-declaration.server';

const noStore = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  return NextResponse.json({confirmed:await hasAgeDeclaration()},{headers:noStore});
}

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'invalid_origin' }, { status: 403, headers: noStore });
  }
  const form = await request.formData().catch(() => null);
  const choice = form?.get('choice');
  if (choice !== 'adult' && choice !== 'decline') {
    return NextResponse.json({ error: 'invalid_choice' }, { status: 400, headers: noStore });
  }
  const path = choice === 'adult' ? ageDeclarationDestination(form?.get('next') ?? null) : '/safety';
  const response = NextResponse.redirect(new URL(path, request.nextUrl.origin), { status: 303, headers: noStore });
  response.cookies.set(ageDeclarationCookie, choice === 'adult' ? ageDeclarationVersion : '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: choice === 'adult' ? ageDeclarationLifetime : 0,
  });
  return response;
}
