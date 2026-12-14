import { requirePawabase } from "./pawabase";

export { COURSES, getCourseInfo } from "./catalog";
export type { CourseInfo } from "./catalog";

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  purchasedAt: string;
  amount: number;
  expiresAt?: string;
}

export async function hasAccess(
  userId: string,
  courseId: string
): Promise<boolean> {
  try {
    const row = (await requirePawabase()
      .from("enrollments")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .first()) as any;
    return !!row && (!row.expires_at || row.expires_at > new Date().toISOString());
  } catch {
    return false;
  }
}

export async function getEnrolledCourses(
  userId: string
): Promise<Enrollment[]> {
  try {
    const now = new Date().toISOString();
    const rows = (await requirePawabase()
      .from("enrollments")
      .eq("user_id", userId)
      .order("created_at", "desc")
      .perPage(200)
      .all()) as any[];

    return rows
      .filter((row) => !row.expires_at || row.expires_at > now)
      .map((row) => ({
        id: row.id,
        userId: row.user_id,
        courseId: row.course_id,
        courseTitle: row.course_title,
        purchasedAt: row.purchased_at || row.created_at,
        amount: row.amount,
        expiresAt: row.expires_at || undefined,
      }));
  } catch {
    return [];
  }
}
