# agent-loop-demo

Monorepo of demo products. `sandbox-agents/` is the cloud coding agent; `outbound-ai/` is Voice Flow Agent
and Outreach (embeddable AI receptionist). Each has its own `Makefile`, tests and Dockerfile and deploys
as its own Railway service from this branch.

Rules that always apply:
- Never place a real call or send a real SMS unless the user writes `run real`. Everything defaults to mock.
- Run the subproject's `make test` before pushing. E2E uses Playwright at `/opt/pw-browsers`.
- UI work: load the design skills in `.claude/skills/README.md`. For a new page, use `frontend-design`
  then `web-design-guidelines` to review. For motion, `find-animation-opportunities` before `animate`,
  and `review-animations` before shipping. Keep the surfaces table in that README current.
