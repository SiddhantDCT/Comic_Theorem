import { z } from 'zod'

const issue = z
  .string()
  .max(120)
  .regex(/^[a-z0-9-]+\/\d+(?:\.\d+)?$/)
export const episodeIds = z.array(issue).max(5000)
export const roomSchema = z.strictObject({
  queue: episodeIds,
  positions: z.record(issue, z.int().nonnegative().max(100000)),
  recent: episodeIds.max(24),
  finished: episodeIds,
})
