"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { enquirySchema, parseForm } from "@/lib/validation";
import { clientFingerprint, clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEnquiryNotification } from "@/lib/mailer";
import { hashIp } from "@/lib/password";
import {
  emptyEnquiryValues,
  readEnquiryValues,
  type EnquiryState,
} from "@/lib/enquiry-state";

/**
 * Minimum time a genuine person needs to complete the form.
 *
 * Deliberately low. A visitor using browser autofill can finish in under two
 * seconds, and a flagged enquiry sends no notification email — so a false
 * positive still goes unanswered in practice even though it is now stored.
 * Bots post in milliseconds, so this catches them without catching people.
 */
const MIN_FILL_MS = 1500;

export async function submitEnquiry(
  _prev: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  const values = readEnquiryValues(formData);
  const parsed = parseForm(enquirySchema, formData);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      errors: parsed.errors,
      values,
    };
  }

  const data = parsed.data;

  // --- Spam protection -----------------------------------------------------
  // A tripped check flags the enquiry rather than discarding it. Discarding
  // lost real customers: the response said "received" while nothing was
  // stored, so neither the visitor nor the office ever knew. Saving it with
  // status SPAM keeps the bot starved of any signal — the response is
  // identical either way — while leaving a false positive sitting in the
  // dashboard's Spam tab where it can be recovered.
  const suspectedSpam =
    (data.rpmRef !== undefined && data.rpmRef.trim().length > 0) ||
    (data.elapsed > 0 && data.elapsed < MIN_FILL_MS);

  // --- Rate limiting -------------------------------------------------------
  const ip = await clientIp();
  const limit = await rateLimit(`enquiry:${hashIp(ip)}`, 5, 60 * 15);
  if (!limit.ok) {
    return {
      status: "error",
      message: `Too many enquiries from this connection. Please try again in ${Math.ceil(
        limit.retryAfterSeconds / 60,
      )} minutes, or call us directly.`,
      errors: {},
      values,
    };
  }

  // --- Resolve related content so the subject line survives a later delete --
  const [vehicle, service, destination, pkg] = await Promise.all([
    data.vehicleId ? db.vehicle.findUnique({ where: { id: data.vehicleId }, select: { id: true, name: true } }) : null,
    data.serviceId ? db.service.findUnique({ where: { id: data.serviceId }, select: { id: true, name: true } }) : null,
    data.destinationId ? db.destination.findUnique({ where: { id: data.destinationId }, select: { id: true, name: true } }) : null,
    data.packageId ? db.package.findUnique({ where: { id: data.packageId }, select: { id: true, name: true } }) : null,
  ]);

  const subject =
    data.subject ||
    vehicle?.name ||
    service?.name ||
    destination?.name ||
    pkg?.name ||
    "General enquiry";

  const userAgent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;

  try {
    const enquiry = await db.enquiry.create({
      data: {
        type: data.type,
        name: data.name,
        email: data.email,
        phone: data.phone,
        message: data.message,
        travelDate: data.travelDate,
        passengers: data.passengers,
        pickup: data.pickup,
        dropoff: data.dropoff,
        subject,
        // Only link IDs that actually resolved, so a stale hidden field in a
        // cached page cannot produce a foreign-key error.
        vehicleId: vehicle?.id ?? null,
        serviceId: service?.id ?? null,
        destinationId: destination?.id ?? null,
        packageId: pkg?.id ?? null,
        sourcePath: data.sourcePath,
        ipHash: await clientFingerprint(),
        userAgent,
        status: suspectedSpam ? "SPAM" : "NEW",
      },
    });

    // Email is best-effort: a failed SMTP call must never lose the enquiry,
    // which is already safely stored above. Flagged submissions are stored
    // but not notified, so the inbox stays usable.
    if (!suspectedSpam) {
      await sendEnquiryNotification(enquiry.id).catch(() => undefined);
    }

    return {
      status: "success",
      message:
        "Thank you — your enquiry has been received. We will be in touch shortly to confirm availability and pricing.",
      errors: {},
      values: emptyEnquiryValues,
    };
  } catch {
    return {
      status: "error",
      message:
        "Something went wrong saving your enquiry. Please try again, or contact us directly by phone.",
      errors: {},
      values,
    };
  }
}
