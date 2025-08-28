// Single source of truth for auth mode
export type AuthMode = "otp" | "magic";
export const AUTH_MODE: AuthMode = "otp"; // default: OTP on, Magic off