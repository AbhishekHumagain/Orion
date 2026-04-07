import type { UserRole } from "./auth.types";

export interface FeatureFlag {
  id: string;
  key: string;
  label: string;
  description: string;
  enabledForRoles: UserRole[];
  isGloballyEnabled: boolean;
  updatedAt: string;
}

export interface UpdateFeatureFlagRequest {
  isGloballyEnabled?: boolean;
  enabledForRoles?: UserRole[];
}

export interface PlatformStats {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  totalContent: number;
  activeUsersToday: number;
}
