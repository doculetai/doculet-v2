/**
 * University Detail API
 * 
 * GET /api/v2/universities/[unitid] - Get university details by IPEDS UNITID
 */

import { NextRequest, NextResponse } from 'next/server'
import { IPEDSRepository } from '@/infrastructure/persistence/ipeds-repository'
import { createClient } from '@/infrastructure/persistence/supabase/client'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ unitid: string }> }
) {
  try {
    const { unitid } = await params
    const searchParams = req.nextUrl.searchParams
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!, 10) : undefined

    // Create repository
    const supabase = await createClient()
    const repository = new IPEDSRepository(supabase)

    // Get institution
    const institution = await repository.findByUnitId(unitid, year)

    if (!institution) {
      return NextResponse.json(
        {
          success: false,
          error: 'University not found',
        },
        { status: 404 }
      )
    }

    // Get programs
    const programs = await repository.getProgramsByUnitId(unitid, year)

    // Get tuition data
    const tuition = await repository.getTuitionData(unitid, year)

    return NextResponse.json({
      success: true,
      data: {
        institution,
        programs,
        tuition,
      },
    })
  } catch (error) {
    console.error('[University Detail API] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    )
  }
}

