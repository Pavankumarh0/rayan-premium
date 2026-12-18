-- Editable hero band for the pages that back a route.
--
-- Every listing route hardcoded its own eyebrow and intro paragraph, so the
-- dashboard could change a page's title and SEO but not the sentence a visitor
-- actually reads. All four columns are nullable with no default: a page nobody
-- has edited keeps rendering the wording built into the route.
ALTER TABLE "Page" ADD COLUMN "heroEyebrow" TEXT;
ALTER TABLE "Page" ADD COLUMN "heroIntro" TEXT;
ALTER TABLE "Page" ADD COLUMN "heroImage" TEXT;
ALTER TABLE "Page" ADD COLUMN "heroImageAlt" TEXT;
