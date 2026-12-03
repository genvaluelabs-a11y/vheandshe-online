# Security Policy

## Protecting Secrets & Credentials
- **Never commit or expose secrets in this repository.** This includes `.env`, `.env.local`, `.env.production`, API keys, Supabase service-role keys, OAuth client secrets, personal access tokens, or private keys.
- Only commit `.env.example` with placeholder variable names—never real values.
- Before pushing, double-check `git status` and `git diff` to ensure no credentials or sensitive configuration files are staged.
- If a secret is accidentally committed, **revoke and rotate it immediately** before rewriting or removing it from history.

## Reporting a Vulnerability
If you discover a security issue or accidentally exposed credential:
1. **Do not** open a public GitHub issue with sensitive details.
2. Contact the repository maintainers privately so the issue can be investigated and resolved promptly.
