import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

function createPrismaClient() {
  // 인스턴스당 연결 수. 1개면 Promise.all 로 보낸 쿼리가 한 줄로 순서대로 처리돼 느려진다.
  // DATABASE_URL 이 Supabase pooler(6543, pgbouncer) 이므로 소수 연결은 안전하다. 너무 키우면 풀 한도에 걸린다.
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 4 })
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
