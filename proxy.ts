import { NextRequest, NextResponse } from 'next/server';

// ada.sprii.store/... serves /s/ada/...
export function proxy(req: NextRequest) {
  const sub = req.headers.get('host')?.match(/^([a-z0-9-]+)\.sprii\.store$/)?.[1];
  if (!sub || sub === 'www') return;
  const url = req.nextUrl.clone();
  url.pathname = `/s/${sub}${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}
export const config = { matcher: ['/((?!_next|favicon.ico).*)'] };
