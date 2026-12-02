# Security policy

This repository is private. If you have access and find a vulnerability, report it privately and do not open a public issue or pull request.

- Use GitHub's private vulnerability reporting (Security tab, "Report a vulnerability") or message the owner on LinkedIn: https://www.linkedin.com/in/juanescobarsv/
- Include the affected component, steps to reproduce and the impact. Never include real secrets or tokens.
- Expect an acknowledgement within a few days. There is no bug bounty.

Scope notes: this is a browser-only client. The GraphQL endpoint and optional bearer token come from `VITE_*` variables, which Vite embeds in the public bundle, so never put a secret in them. Tests never call a live API.
