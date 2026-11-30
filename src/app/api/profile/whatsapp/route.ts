import { NextResponse } from 'next/server';

// External transactional contact channels (WhatsApp/Telegram/private email) are closed
// in the showcase product. The route remains only as an explicit 410 so no legacy
// client can keep publishing contact data.
export async function GET(){return NextResponse.json({error:'contact_channel_closed'},{status:410});}
export async function PUT(){return NextResponse.json({error:'contact_channel_closed'},{status:410});}
export async function POST(){return NextResponse.json({error:'contact_channel_closed'},{status:410});}
export async function DELETE(){return NextResponse.json({error:'contact_channel_closed'},{status:410});}
