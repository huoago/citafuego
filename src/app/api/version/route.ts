import { NextResponse } from 'next/server';
import { PRODUCT_VERSION } from '@/lib/product-version';
import { version as buildVersion } from '../../../../package.json';

export function GET() {
  return NextResponse.json({ productVersion: PRODUCT_VERSION, buildVersion });
}
