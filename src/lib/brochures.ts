/**
 * Downloadable PDFs, served from public/downloads/.
 *
 * The brochure is RPM's two-page "More Than a Journey" leaflet; the company
 * profile is their six-page deck (Rayan-Premium-Mobility.pptx) exported to
 * PDF exactly as supplied, with no edits; the business portfolio is their
 * six-page "RPM Business Portfolio" PDF, also unedited; the last entry is the
 * original PowerPoint deck itself, unedited. To replace any of
 * them, overwrite the file under the same name.
 */
export const BROCHURES = [
  {
    href: "/downloads/rayan-premium-mobility-brochure.pdf",
    label: "Brochure",
    detail: "2 pages · PDF · 1.4 MB",
  },
  {
    href: "/downloads/rayan-premium-mobility-company-profile.pdf",
    label: "Company profile",
    detail: "6 pages · PDF · 0.9 MB",
  },
  {
    href: "/downloads/rayan-premium-mobility-business-portfolio.pdf",
    label: "Business portfolio",
    detail: "6 pages · PDF · 1.1 MB",
  },
  {
    href: "/downloads/rayan-premium-mobility-company-profile.pptx",
    label: "Company profile (PowerPoint)",
    detail: "6 slides · PPTX · 5.3 MB",
  },
] as const;
