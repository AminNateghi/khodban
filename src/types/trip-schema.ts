import { z } from "zod";
import type { TranslationKey } from "@/languages/useTranslation";
import { convertPersianNumberToEnglish } from "@/utils/number-format";

/**
 * Parses an odometer reading typed by the user.
 * Returns `null` for an empty field, a finite number for a valid reading and
 * `NaN` for an invalid one.
 */
export function parseOdometerDraft(value: string): number | null {
  const normalized = convertPersianNumberToEnglish(value.trim());
  if (normalized === "") return null;

  const reading = /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
  return Number.isSafeInteger(reading) ? reading : Number.NaN;
}

export const tripSchema = (t: (key: TranslationKey) => string) =>
  z
    .object({
      name: z.string(),
      startOdometer: z.string(),
      startLocationName: z.string(),
      endLocationName: z.string(),
      note: z.string(),
    })
    .superRefine((trip, context) => {
      const message = t("trips.invalidTripOdometer");
      const startOdometer = parseOdometerDraft(trip.startOdometer);

      if (Number.isNaN(startOdometer)) {
        context.addIssue({
          code: "custom",
          message,
          path: ["startOdometer"],
        });
      }
    });

export type TripFormData = z.infer<ReturnType<typeof tripSchema>>;
