# Private inbox

The site remains in draft mode until the endpoint is set. Use the independent Worker with an EU-jurisdiction D1 database bound as CRM. Do not connect Git or grant access to repositories. Keep preview URLs, tracing and invocation logging off. Restrict production secrets to this Worker.

Set ADMIN_KEY to a password-manager-generated 48-character alphanumeric value and BOT_TOKEN to the dedicated Telegram bot token, both as secrets. Never commit them. Sign in at the production root, send the pairing challenge to the bot privately and confirm the first login with a Telegram code. Pairing uses getUpdates and requires a dedicated bot without a webhook. To re-pair after compromise, rotate both secrets and clear state, including active sessions, in D1.

Schedule 17 * * * * UTC for retries and expiration. Verify the cron trigger, processing terms and privacy notice before enabling submissions. Only after pairing set CONTACT_ENABLED=yes, test with synthetic data from the site origin, then enable the site endpoint. Check deletion, alert delivery, consent and anonymous denial. The worker refuses non-production hosts. D1 recovery history is separate from application expiry.

Run node --test inbox/test.mjs tests/analytics-consent.test.mjs on Node 24. Tests use local SQLite and mocked Telegram. The dashboard edition combines panel.mjs and worker.mjs in module scope with just the default export.
