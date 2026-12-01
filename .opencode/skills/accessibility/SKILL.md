---
name: accessibility
description: Review accessible responsive storefront and admin flows
---

# accessibility

Read AGENTS.md and relevant architecture/PRD sections.

## Procedure

Use semantic markup, labels, keyboard navigation, focus restore, aria-live for changes, contrast and reduced motion. Run axe and keyboard manual checks; do not claim compliance from automation alone. Test error and empty states.

## Verification

Add focused tests for the changed behavior; run relevant checks and record actual results. Report blockers rather than inventing APIs.

## Reference

https://www.w3.org/WAI/WCAG22/quickref/

Respect prefers-reduced-motion and test focus, route announcements, modal cleanup and keyboard after ClientRouter navigation.
