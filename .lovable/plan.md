# Website UI refresh

## Outcome
Refresh the existing resume-builder website with a restrained, Apple-inspired glass-and-neutral visual system while keeping all current behavior and content intact.

## Work
- Establish a consistent palette, typography, surface, border, and motion language in the global stylesheet and shared UI primitives.
- Refine the public homepage and shared navigation/footer, then carry the same visual system across resources, FAQ, legal/contact pages, sign-in, and authenticated builder/dashboard/admin screens.
- Keep resume template artwork and the live resume preview/export layout untouched; style only the surrounding application interface.
- Tune spacing, controls, and navigation for desktop and narrow mobile screens, and retain reduced-motion support.

## Technical details
- Reuse the existing Tailwind semantic tokens, shadcn controls, routes, and components; no new services, data changes, or workflow changes.
- Validate public and authenticated-facing screens at desktop and mobile sizes, inspect preview/build diagnostics, and run relevant existing checks.
