import type { PortalId } from "@/lib/portal-permissions";
import type { PortalSubRoles } from "@/lib/permissions/sub-roles";

export type UserRole =
  | "platform_admin"
  | "super_admin"
  | "admin"
  | "manager"
  | "global_hr_manager"
  | "employee"
  | "viewer";

export interface User {
  id: string;
  email: string;
  name: string;
  nameAr: string;
  avatar: string;
  role: UserRole;
  companyId: string;
  companyName: string;
  isPlatformAdmin?: boolean;
  /** True when the authenticated uid has no `users/{uid}` profile document yet. */
  profileMissing?: boolean;
  /** Invitation provisioning is incomplete while this is `pending`. */
  onboardingStatus?: "pending" | "active";
  /** Custom portal subset assigned by super admin; falls back to role defaults when empty. */
  portalAccess?: PortalId[];
  /** Per-portal sub-roles (Tasks / CRM / People). */
  portalSubRoles?: PortalSubRoles;
  /** Granular custom permissions granted to this user. */
  customPermissions?: import("@/lib/permissions").Permission[];
  country?: string;
  countryScope?: string[];
  branchId?: string;
  workLocationId?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  companyName: string;
  commercialRegister?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
