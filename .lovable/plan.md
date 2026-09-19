# Fix PDF and DOCX exports

## Scope
Change only the PDF and DOCX export implementation. Keep the existing preview, templates, form flow, ordering logic, authentication, payment flow, and download controls unchanged.

## Implementation

### 1. Make export styling follow the existing template definitions
- Add a shared export-style mapping derived from the current four template definitions, without changing their visible preview.
- Preserve the selected section order and the existing filled-section filtering.
- Map each template’s existing typography, colours, heading treatment, alignment, margins, spacing, photo shape, and contact formatting into both export formats.

### 2. Repair PDF layout fidelity
- Align A4 page margins and sizing with the preview’s A4 proportions.
- Match each template’s header geometry, name/title/contact typography, section headings, entry spacing, dividers, and colours.
- Constrain header text beside photos so it wraps instead of colliding.
- Preserve photo aspect ratio with cover-style cropping and stable dimensions.
- Give title/date rows explicit flexible widths so long titles wrap without overlapping dates.
- Keep each entry together when practical, allow long sections to continue across pages, and prevent orphaned section headings.
- Use only fonts supported by the PDF renderer that correspond to the preview’s existing serif/sans-serif choices.

### 3. Replace the generic DOCX layout with four template-aware layouts
- Keep one data/content renderer, but drive document structure and paragraph/table styling from the selected template.
- Implement distinct Word output for Executive Blue, Minimal Modern, ATS Pro, and ATS Classic.
- Reproduce each template’s current header and section-heading treatment, including photo placement for the two photo templates and no photo for ATS templates.
- Use fixed-width, borderless layout tables only where Word needs them for stable photo/header and title/date alignment; set complete DXA widths on tables and cells.
- Use real Word bullets, explicit A4 page size/margins, paragraph keep rules, and matching font/line spacing.
- Continue embedding PNG/JPG/GIF photos and add WebP conversion/fallback handling if required by Word compatibility.

### 4. Validate all eight export combinations
- Create a representative local test fixture containing a photo, long contact details, multiline descriptions, dates, and enough content to cross a page.
- Generate PDF and DOCX for all four templates using the same selected order.
- Validate all DOCX packages, convert them to PDF for visual inspection, and render every PDF to images.
- Check for overlap, clipping, distorted photos, broken page breaks, incorrect template selection, order changes, and font/spacing regressions.
- Confirm the application build remains clean after the export-only changes.

## Expected result
Every PDF and DOCX reflects the selected preview template rather than a generic document, while retaining editable Word text and professionally typeset PDF text.
