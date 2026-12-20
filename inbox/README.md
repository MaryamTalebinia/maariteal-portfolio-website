# Maariteal – Brevo Free bridge

Deploy the Worker independently without Git integration. Bind CRM to the EU D1 database. Keep logging, previews and tracing disabled. Set production secrets ADMIN_KEY (random 48 ASCII letters/digits), BOT_TOKEN (dedicated private bot) and BREVO_KEY (restricted, Deals and Transactional email only). Never commit credentials. Ensure the Brevo account has MFA and maintain key rotation.

At the Worker root authenticate with the key, send the one-time pairing challenge to the dedicated bot, then enter the Telegram code. Pairing uses getUpdates and requires a bot without a webhook. To re-pair after compromise rotate secrets and clear state including active sessions. Run Test Brevo + Telegram, verify both the synthetic deal with its note and both email and Telegram alerts before enabling enquiries. Keep the public branch unpublished until this succeeds.

Brevo is the sole CRM. One deal per enquiry, with the brief and consented visit fields in a linked note. No campaign enrolment. Use Brevo stages, tasks, value and follow-up notes for subsequent changes. An interrupted write may leave an empty deal. Check the pipeline periodically and keep below the free open-deal limit. Failed submissions show the email fallback.

D1 stores delivery IDs, keyed fingerprints, throttling counters and login state. Cron 17 * * * * retries generic notifications and checks retention. After 12 months unchanged website deals and their original note expire. Renamed or exceptional records require review. Record ongoing activity by updating the deal. Check provider backups and processing terms separately.

Run node --test inbox/test.mjs tests/analytics-consent.test.mjs on Node 24. Tests use local SQLite and mocked APIs. Production module combines panel.mjs and worker.mjs with only the default export.

Email and Telegram are delivered independently after the note is saved. The only email recipient is info@maariteal.com. D1 records API acceptance separately from the Telegram status. Retries use the project link without saving the brief or contact information in D1. Confirm actual delivery in transactional logs.

## Private marketing dashboard
Sign in with the existing key and Telegram code. The report reads Brevo pipeline stages and up to 500 deals, excluding known tests. Amounts assume EUR. Won deals count as qualified. The source, qualification and optional next date are private D1 overrides retained for one year after saving. Clear the date to resume automatic scheduling.
The hourly trigger checks at 09:17 Brussels time on weekdays and retries failed channels at 10:17 and 11:17. New deals get one weekday after the latest Brevo update, other open deals three. Won and Lost are excluded. Only the owner receives due counts, via Telegram and email. No prospect is contacted.
