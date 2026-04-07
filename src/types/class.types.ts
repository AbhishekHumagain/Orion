export interface Class {
  id: string;
  name: string;
  description: string;
  code: string; // enrollment join code
  teacherId: string;
  teacherName: string;
  studentCount: number;
  createdAt: string;
  isActive: boolean;
  coverColor?: string; // hex color for card bg
}

export interface ClassDetail extends Class {
  students: ClassStudent[];
  weeklyModules: WeeklyModule[];
}

export interface ClassStudent {
  userId: string;
  fullName: string;
  email: string;
  enrolledAt: string;
  progress: number; // 0–100
}

export interface WeeklyModule {
  id: string;
  classId: string;
  weekNumber: number;
  title: string;
  description?: string;
  isVisible: boolean;
  releasedAt?: string;
  contentIds: string[];
}

export interface CreateClassRequest {
  name: string;
  description: string;
}

export interface UpdateClassRequest {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface EnrollRequest {
  classCode: string;
}

export interface SetModuleVisibilityRequest {
  weekNumber: number;
  isVisible: boolean;
}
