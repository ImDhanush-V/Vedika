# Vedika Engineering Workflow

This repository follows a structured engineering-department workflow so every change goes through version control, automated QA testing, code review, and controlled deployment.

## Branching Strategy

| Branch | Purpose | Protection |
|---|---|---|
| `main` | Production code (auto-deploys to Vercel & Render) | Only updated via Pull Requests |
| `develop` | Integration / staging branch for QA before release | PRs from feature branches |
| `feat/<name>` | New features (e.g. `feat/admin-support-tab`) | Branched from `main` or `develop` |
| `fix/<name>` | Bug fixes (e.g. `fix/upi-utr-validation`) | Branched from `main` or `develop` |
| `chore/<name>` | Docs, CI, dependencies, config changes | Branched from `main` or `develop` |

## Step-by-Step Software Delivery Cycle

1. **Plan & Branch**: Create a task branch off `main`:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/your-task-name
   ```
2. **Build (Engineering)**: Implement changes inside `backend/modules/*`, `backend/controllers/*`, or `frontend/src/*`.
3. **Local QA Verification**:
   ```bash
   cd backend && npm test
   cd ../frontend && npm run build
   ```
4. **Push & Open Pull Request**:
   ```bash
   git add .
   git commit -m "feat: concise description of change"
   git push -u origin feat/your-task-name
   ```
   Open a Pull Request into `main` (or `develop`) on GitHub using the PR template.
5. **Automated Test Team (GitHub Actions)**:
   The `.github/workflows/ci.yml` pipeline automatically runs:
   - `backend-qa`: syntax checks + PostgreSQL E2E & security test suite (`npm test`)
   - `frontend-qa`: TypeScript check (`tsc -b`) + Vite production bundle (`npm run build`) + ESLint report
6. **Review & Merge**: Once all required checks are green, merge the PR via **Squash and Merge**.
7. **Deployment**: Merging to `main` triggers automatic zero-downtime deployment on **Vercel** (frontend) and **Render** (backend), connected to **Neon / Supabase PostgreSQL**.
