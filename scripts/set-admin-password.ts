import config from '@payload-config'
import { getPayload } from 'payload'

/**
 * Sets an admin's password directly, bypassing the reset-by-email flow.
 *
 * For when you're locked out of /admin and don't want to go through SMTP —
 * during development the reset mail only reaches the Mailpit catcher, never a
 * real inbox. Run with no arguments to list the admin accounts on file.
 *
 *   npm run admin:password
 *   npm run admin:password -- someone@example.com 'new-password'
 *
 * Local dev only: it needs direct DB access and prints the account list, so
 * never point it at a production database.
 */
async function setAdminPassword() {
  const payload = await getPayload({ config })

  // `payload run` passes script arguments through after a `--` separator,
  // which npm also inserts — drop both so the positions stay predictable.
  const args = process.argv.slice(2).filter((arg) => arg !== '--')
  const [email, password] = args

  if (!email || !password) {
    const admins = await payload.find({ collection: 'users', limit: 100, depth: 0 })
    console.log(`\nAdmin accounts (${admins.totalDocs}):`)
    for (const admin of admins.docs) console.log(`  ${admin.id}  ${admin.email}`)
    console.log("\nUsage: npm run admin:password -- <email> '<new-password>'\n")
    process.exit(admins.totalDocs === 0 ? 1 : 0)
  }

  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
  })
  const admin = existing.docs[0]

  if (!admin) {
    console.error(`\nNo admin user with email ${email}. Run without arguments to list them.\n`)
    process.exit(1)
  }

  // Passing `password` through update runs Payload's own hashing hook, so the
  // stored hash/salt match what the login endpoint expects.
  await payload.update({
    collection: 'users',
    id: admin.id,
    data: { password },
  })

  console.log(`\nPassword updated for ${email}. Sign in at /admin.\n`)
  process.exit(0)
}

await setAdminPassword()
