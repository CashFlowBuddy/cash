export default async function ListingPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return (
    <div>
      <h1 className="text-4xl font-bold mb-4 text-center p-4">ListingPage</h1>
      <p className="text-center text-primary">{slug}</p>
    </div>
  )
}