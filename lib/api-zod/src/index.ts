import * as zod from "zod";
export * from "./generated/api";
export * from "./generated/types";

export const AuthUserSchema = zod.object({
  id: zod.string(),
  email: zod.string().nullish(),
  firstName: zod.string().nullish(),
  lastName: zod.string().nullish(),
  profileImageUrl: zod.string().nullish(),
});

export type AuthUser = zod.infer<typeof AuthUserSchema>;
