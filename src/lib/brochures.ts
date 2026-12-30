/**
 * Downloadable files, served from public/downloads/ and listed in the header's
 * Downloads menu and the Brochure button beside WhatsApp.
 *
 * The brochure is RPM's two-page "More Than a Journey" leaflet; the portfolio
 * is their six-page "RPM Business Portfolio". Both are published exactly as
 * supplied, with no edits. To replace either, overwrite the file under the
 * same name.
 */
export const BROCHURES = [
  {
    href: "/downloads/rayan-premium-mobility-brochure.pdf",
    label: "RPM Brochure",
    detail: "2 pages · PDF · 1.4 MB",
  },
  {
    href: "/downloads/rayan-premium-mobility-business-portfolio.pdf",
    label: "Company Portfolio",
    detail: "6 pages · PDF · 1.1 MB",
  },
] as const;
