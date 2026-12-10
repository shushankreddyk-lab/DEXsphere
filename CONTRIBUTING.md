# Contributing to DEXSPHERE

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Before opening a Pull Request, verify all checks pass locally:
   ```bash
   npm --prefix frontend run lint
   npm --prefix frontend test
   npm --prefix frontend run build
   ```
3. Keep PRs focused and never commit `.env.local` or database secrets.
