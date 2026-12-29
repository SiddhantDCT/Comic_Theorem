import postgres from 'postgres'
let pool: ReturnType<typeof postgres> | undefined
export function database() {
  const url = process.env.DATABASE_URL
  if (!url) throw Error('DATABASE_URL required')
  return (pool ??= postgres(url, {
    max: 3,
    idle_timeout: 15,
    connect_timeout: 5,
    prepare: false,
    connection: { statement_timeout: 15000 },
    onnotice: () => {},
  }))
}
