# NovaBuild AI Studio — Product & Technical Documentation

## 1. Product Requirement Document (PRD)
### Vision
NovaBuild AI Studio enables anyone to generate a complete, production-ready website or app from a single prompt. The product runs offline by default, supports local publishing, and provides full admin governance.

### Goals
- Convert a single prompt into full-stack project assets (frontend, backend, database schema, docs).
- Provide user authentication, credit-based usage, and admin control.
- Enable offline publishing and downloadable project bundles.
- Deliver an enterprise-level UI/UX with light + dark mode.

### Target Users
- Startup founders building MVPs quickly.
- Agencies delivering rapid prototypes for clients.
- Students and educators learning full-stack architecture.
- Internal enterprise teams prototyping offline apps.

### Success Metrics
- 90%+ prompt-to-project completion rate.
- 50%+ users publishing locally within the first week.
- Admin dashboards reduce support requests by 30%.

### Non-Goals
- No external paid APIs.
- No cloud dependencies required for baseline usage.

### Core Features
- Prompt-driven app generation
- Auth (signup/login/reset)
- 100 credits for new users; 50 credits per generation
- Admin panel (users/projects/credits/logs)
- Local publish option
- Downloadable artifacts (ZIP/EXE/files)

## 2. System Architecture (Text Diagram)
```
[User Browser]
     |
     v
[React UI + Local Storage]
     |
     |-- Auth & Credits Engine
     |-- Prompt Generator (Offline Template Engine)
     |-- Project Output Builder
     |-- Admin Console
     |
     v
[Local Publish Folder / Downloads]
```

## 3. Database Design (Logical)
### Tables
- `users`
  - id (UUID)
  - name
  - email
  - password_hash
  - credits
  - role (user/admin)
  - status (active/blocked)
  - created_at

- `projects`
  - id (UUID)
  - owner_id (UUID)
  - name
  - prompt
  - status (draft/generated/published)
  - settings (json)
  - outputs (json)
  - created_at

- `logs`
  - id (UUID)
  - timestamp
  - actor
  - action
  - metadata

## 4. API Flow (Offline First)
> All API calls are simulated in-browser for the offline demo.

- POST `/auth/signup` → create local user, assign credits
- POST `/auth/login` → verify password hash
- POST `/projects` → generate outputs + decrement credits
- POST `/projects/:id/publish` → mark as published locally
- GET `/admin/metrics` → user/project/credit totals

## 5. User Flow
1. Open app → Sign up
2. Receive 100 credits
3. Enter prompt → generate project
4. Preview generated pages
5. Edit settings
6. Publish locally
7. Download ZIP/EXE/files

## 6. Admin Flow
1. Login with admin credentials
2. View dashboard metrics
3. Manage users (block/delete/reset credits)
4. Manage projects
5. Adjust credit rules
6. Review system logs

## 7. Installation Guide
### Requirements
- Node.js 18+
- npm or pnpm

### Local Setup
```bash
npm install
npm run dev
```

### Build for Distribution
```bash
npm run build
npm run preview
```

## 8. Dummy Data
- Demo user: `demo@novabuild.ai / demo1234`
- Admin user: `Alimain7@gmail.com / ali123456789`
- Demo project: "Startup Landing Builder"

## 9. Future Roadmap
- Multi-language generator packs
- Export native Windows installers
- Visual drag-and-drop editor
- Plugin marketplace for templates
- Optional cloud sync

## 10. Final Checklist
- [x] Prompt-based generation
- [x] Auth with signup/login/reset
- [x] Admin panel with governance
- [x] Offline publish + downloads
- [x] Light/Dark theme
- [x] Full documentation
