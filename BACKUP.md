# Database backups

The GitHub Action **Database backup** (`.github/workflows/backup.yml`) saves
the whole Supabase database every Monday: products, categories, quantity
options, orders, order history and admin logins. Each backup is encrypted
with your passphrase and kept for **90 days**.

## One-time setup

1. In Supabase → **Project Settings → Database → Connection string**, copy the
   **Session pooler** string and put your database password in it.
   (If the password was ever shared anywhere, reset it there first.)
2. On GitHub → repository **Settings → Secrets and variables → Actions →
   New repository secret**, add:
   - `SUPABASE_DB_URL` — the connection string from step 1
   - `BACKUP_PASSPHRASE` — a long passphrase you invent. **Write it down
     somewhere safe** (password manager): without it no backup can be opened.
3. **Actions → Database backup → Run workflow** to make the first backup now.
   It should finish green in a few minutes.

## Download a backup

**Actions → Database backup →** click a run **→ Artifacts →**
`astorija-backup-YYYY-MM-DD`. GitHub gives a `.zip` that contains
`astorija-backup-YYYY-MM-DD.tar.gz.gpg`. Keep an occasional copy on your own
computer or a USB stick as well.

## Open it (Windows, in Git Bash)

```bash
gpg -d -o astorija-backup.tar.gz astorija-backup-YYYY-MM-DD.tar.gz.gpg   # asks for the passphrase
tar -xzf astorija-backup.tar.gz
```

You get three files:

| File | Contents |
|---|---|
| `roles.sql` | database roles |
| `schema.sql` | tables, functions, rules (structure) |
| `data.sql` | all the rows: products, orders, … |

`data.sql` is plain text: you can open it to look up an old order.

## Restore into a new Supabase project

Only if the database is lost. Create a new Supabase project, take its
Session pooler connection string, then (needs `psql`, PostgreSQL 17):

```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql \
  --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql \
  --dbname "NEW_PROJECT_CONNECTION_STRING"
```

Then put the new project's URL and publishable key in Netlify's environment
variables and redeploy. Product photos are on Cloudinary, not in the
database, so they keep working.
