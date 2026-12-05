import { z } from "zod";
import type { TranslationKey } from "@/languages/useTranslation";

const optionalCoercedNumber = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce.number().optional(),
);

export const vehicleSchema = (t: (key: TranslationKey) => string) =>
  z
    .object({
      customName: z.string().min(1, { error: t("common.required") }),
      makeModel: z.string().optional(),
      year: optionalCoercedNumber,
      purchaseDate: z.string().nullable().optional(),
      purchasePrice: optionalCoercedNumber,
      purchaseOdometer: optionalCoercedNumber,
      sold: z.boolean(),
      soldDate: z.string().nullable().optional(),
      soldPrice: z.preprocess(
        (value) => (value === "" || value == null ? undefined : value),
        z.coerce.number().nonnegative().optional(),
      ),
      soldOdometer: z.preprocess(
        (value) => (value === "" || value == null ? undefined : value),
        z.coerce.number().nonnegative().optional(),
      ),
      fuelType: z.string().optional(),
      fuelUnit: z.string().min(1, { error: t("common.required") }),
      secondFuel: z.boolean(),
      secondFuelType: z.string().optional(),
      secondCapacity: optionalCoercedNumber,
      secondFuelUnit: z.string().optional(),
      type: z.string().optional(),
      capacity: optionalCoercedNumber,
      distanceUnit: z.string().min(1, { error: t("common.required") }),
      currencySymbol: z.string().min(1, { error: t("common.required") }),
    })
    .superRefine((vehicle, context) => {
      if (!vehicle.sold) return;

      if (!vehicle.soldDate) {
        context.addIssue({
          code: "custom",
          message: t("common.required"),
          path: ["soldDate"],
        });
      }
      if (vehicle.soldPrice === undefined) {
        context.addIssue({
          code: "custom",
          message: t("common.required"),
          path: ["soldPrice"],
        });
      }
      if (vehicle.soldOdometer === undefined) {
        context.addIssue({
          code: "custom",
          message: t("common.required"),
          path: ["soldOdometer"],
        });
      }
    });

export type VehicleFormData = z.infer<ReturnType<typeof vehicleSchema>>;
