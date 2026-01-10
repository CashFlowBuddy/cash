import prisma from '@/lib/prisma'

export const dynamic = 'force-static'
export async function GET() {
  const res = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
    },
  })
  const data = res.map((user) => ({
    ...user,
    name: user.name?.toUpperCase() || null,
  })) 
  return Response.json({ data })
}