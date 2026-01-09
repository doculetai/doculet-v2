
import { isAuthenticated } from '@/lib/auth'
import { getMediator } from '@/application/mediator-instance'
import { GetUserDocumentsQuery } from '@/application/document/queries'
import { GetWalletBalanceQuery } from '@/application/payment/queries'
import { Result } from '@/domain/shared/types'
import { redirect } from 'next/navigation'
import BrexDashboardClient from './BrexDashboardClient'
import { StudentDashboardInitialData } from '../StudentDashboardClient'


async function fetchDashboardData(userId: string): Promise<StudentDashboardInitialData> {
  const mediator = await getMediator()

  // Fetch all data in parallel
  const [documentsResult, walletResult] = await Promise.all([
    mediator.query(new GetUserDocumentsQuery(userId, { page: 1, limit: 100 })),
    mediator.query(new GetWalletBalanceQuery(userId)),
  ])

  // Build initial data object
  const initialData: StudentDashboardInitialData = {}

  if (Result.isOk(documentsResult)) {
    const data = documentsResult.value as { items: Array<{ id: string; fileName: string; type: string; status: string; createdAt: string; updatedAt: string; metadata?: { extractedFields?: { issuer?: string } }; verificationId?: string }>; total: number; hasMore: boolean }
    initialData.documents = {
      items: data.items.map((doc) => ({
        id: doc.id,
        fileName: doc.fileName,
        type: doc.type,
        status: doc.status,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        metadata: doc.metadata,
        verificationId: doc.verificationId,
      })),
      total: data.total,
      hasMore: data.hasMore,
    }
  }

  if (Result.isOk(walletResult)) {
    const data = walletResult.value as { available: { credits: number }; reserved: { credits: number }; total: { credits: number } }
    initialData.wallet = {
      available: data.available.credits,
      reserved: data.reserved.credits,
      total: data.total.credits,
    }
  }

  return initialData
}


const BrexDashboardPage = async () => {
  const session = await isAuthenticated()

  if (!session) {
    redirect('/login?redirect=/student/brex-dashboard')
  }

  const initialData = await fetchDashboardData(session.user.id)

  return <BrexDashboardClient initialData={initialData} />
};

export default BrexDashboardPage;
