import { ConsentedAnalytics } from "./consented-analytics";

/**
 * Analytics tags, loaded only when an ID has been entered (dashboard Settings
 * or the environment) and only after the visitor accepts the cookie banner.
 * With no ID configured there is nothing to ask about, so no banner either.
 */
export function Analytics({
  gaId,
  gtmId,
  metaPixelId,
}: {
  gaId: string | null;
  gtmId: string | null;
  metaPixelId: string | null;
}) {
  if (!gaId && !gtmId && !metaPixelId) return null;
  return <ConsentedAnalytics gaId={gaId} gtmId={gtmId} metaPixelId={metaPixelId} />;
}
