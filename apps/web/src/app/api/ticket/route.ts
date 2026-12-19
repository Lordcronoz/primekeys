import { NextRequest, NextResponse } from 'next/server'
import { createTicket } from '@/lib/backend/firestore'
import { requireAuth } from '@/lib/backend/auth'
import { ticketSchema } from '@/lib/backend/validate'
import { sendTicketReceived } from '@/lib/backend/resend'
import { rateLimit } from '@/lib/backend/rateLimit'

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, 'ticket', 10, 60_000)
  if (limited) return limited
  try {
    const authResult = await requireAuth(req)
    if (authResult.error) return authResult.error

    const body = await req.json()
    const { error } = ticketSchema.validate(body, { abortEarly: false })
    if (error) return NextResponse.json({ message: 'Validation failed', errors: error.details.map(d => d.message) }, { status: 400 })

    const ticketId = await createTicket({ ...body, uid: authResult.ctx.uid, email: authResult.ctx.email || body.email })
    // Confirmation email to the account holder only (token email wins
    // over body email so this cannot mail arbitrary addresses).
    const to = authResult.ctx.email || body.email
    if (to) {
      sendTicketReceived({ to, name: body.name, ticketId }).catch(err =>
        console.error('[ticket] confirmation email failed:', err),
      )
    }
    return NextResponse.json({ message: 'Ticket created', ticketId }, { status: 201 })
  } catch (err) {
    console.error('createTicket error:', err)
    return NextResponse.json({ message: 'Failed to create ticket' }, { status: 500 })
  }
}
