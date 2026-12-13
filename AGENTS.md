# AGENTS.md

## Project

**Name:** MiniGram  
**Type:** Small full-stack portfolio web app  
**Goal:** Build a lightweight Instagram clone that demonstrates solid software-engineering fundamentals without unnecessary complexity. MiniGram is also a learning project for a developer gaining web-development experience.

## Required Tech Stack

### Frontend

- React and TypeScript
- Inertia.js with AdonisJS server-owned routing
- Tailwind CSS and shadcn/ui

### Backend

- AdonisJS and TypeScript
- Lucid ORM
- AdonisJS authentication and validation

### Database and Tooling

- SQLite for local development and the MVP
- Git and GitHub
- ESLint and Prettier
- `.env` configuration

Do not change the required stack without explicit approval.

## Required Reference Documents

Read the document relevant to the work before making a change:

- [Product scope](docs/product-scope.md): MVP features, non-goals, milestones, definition of done, and open decisions.
- [Architecture](docs/architecture.md): client-server design, request flow, routes, frontend organization, state, and image handling.
- [Application contract and rules](docs/api-contract.md): Inertia page and action routes, authentication, authorization, validation, errors, and test priorities.
- [Database schema](docs/database-schema.md): data model, foreign keys, and database constraints.
- [Architecture decisions](docs/architecture-decisions.md): decisions, reasons, tradeoffs, and deployment questions.

## Non-Negotiable Engineering Rules

- Use a React/Inertia application and AdonisJS modular monolith. AdonisJS owns application routes and normal page flows do not use a separate public REST API. Do not add React Router, microservices, or server-side rendering.
- Keep images outside SQLite; persist an image URL or path instead.
- Use migrations instead of manual database changes.
- Keep secrets out of source control and update `.env.example` when configuration changes.
- Use backend authorization for ownership and social-relationship rules; frontend checks are only UX.
- Preserve TypeScript type safety and avoid dependencies without a concrete reason.
- Do not add Redux by default or introduce speculative infrastructure.
- Prefer framework-native AdonisJS and React patterns, simple designs, and focused changes.

## Learning-First Development

Before starting a new implementation step, ask the developer about relevant requirements and preferences, and explain the proposed architecture, reasons, alternatives, and tradeoffs. Wait for their answers before coding.

Always explain relevant concepts in plain language without assuming the developer already knows them. Use a concrete example to show how the existing code works, what needs to change, and why. Explain any limitations or missing pieces before implementing a partial step.

Do not complete an entire milestone in one pass. For each milestone:

1. Explain the relevant web-development concept before coding.
2. Break the milestone into small, logical implementation steps.
3. Implement only one logical, testable step at a time.
4. Explain important code, including how data moves between the browser, React, the API, and the database when relevant.
5. Give the developer a concrete manual test to perform.
6. Stop and wait for explicit approval before continuing.

Prioritize understanding over speed. Explain decisions, alternatives, and tradeoffs in plain language. Avoid unexplained framework magic and large code dumps.

## Agent Operating Instructions

Before a substantial change:

1. Identify the milestone and inspect the existing implementation.
2. Read the relevant reference documents above.
3. Preserve the existing architecture and make the smallest coherent change.
4. Add or update tests when behavior changes.
5. Record architecture decisions and their reasons, tradeoffs, and unresolved deployment implications concisely in `docs/architecture-decisions.md`.

After completing a meaningful feature, implementation step, or project change, update the relevant documentation in the same step. Keep project status and milestone progress, behavior and routes, setup instructions, and architecture or data-model decisions accurate where affected. Record verification and any remaining work without presenting unverified behavior as complete.

When uncertain, prefer the simpler implementation. Ask only when the ambiguity would materially change architecture or product scope. Do not rewrite working areas solely for style.

## Git Workflow

After completing and verifying a medium or major milestone, commit its relevant changes and push to GitHub automatically. Use Conventional Commit messages such as `feat:`, `fix:`, `docs:`, or `chore:` with a concise description. Review the changes and current branch before committing; do not include unrelated work or secrets. Preserve the learning-first review between implementation steps.
