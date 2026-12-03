import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "./database.generated"

export type UserRole = "admin" | "docente" | "estudiante"
export type UserStatus = "activo" | "archivado"
export type ContentType = "video" | "pdf" | "meet_link" | "quiz"
export type CourseDifficulty = "Basico" | "Intermedio" | "Avanzado"
export type CourseModality = "Virtual" | "Presencial" | "Semipresencial"

export interface Profile {
  id: string
  full_name: string | null
  avatar_url: string | null
  role: UserRole
  email: string
  created_at: string
  deleted_at: string | null
  is_active: boolean
  is_owner: boolean
  cargo: string | null
}

export interface Course {
  id: string
  title: string
  slug: string
  description: string | null
  image_url: string | null
  teacher_id: string | null
  is_published: boolean
  deleted_at: string | null
  created_at: string
  duration_hours: number
  difficulty: CourseDifficulty
  modality: CourseModality
  course_code: string | null
  start_date: string | null
  end_date: string | null
  price: number
}

export interface Certificate {
  id: string
  student_id: string
  course_id: string
  certificate_code: string
  issued_at: string
  completion_percentage: number
  final_grade: number | null
  pdf_url: string | null
  created_at: string
}

export interface CertificateWithDetails extends Certificate {
  student: Profile
  course: Course & { modules?: Pick<Module, "title" | "order_index">[] }
}

export interface Enrollment {
  id: string
  student_id: string
  course_id: string
  enrolled_at: string
  created_at: string
}

export interface Module {
  id: string
  course_id: string
  title: string
  order_index: number
  created_at: string
}

export interface Lesson {
  id: string
  module_id: string | null
  title: string
  meeting_link: string | null
  pdf_url: string | null
  is_visible: boolean
  order_index?: number
}

export interface Progress {
  student_id: string
  lesson_id: string
  is_completed: boolean
  completed_at: string
}

export interface Grade {
  id: string
  course_id: string
  student_id: string
  item_name: string
  score: number | null
  feedback: string | null
  created_at: string
}

export interface Invitation {
  id: string
  token: string
  role: UserRole
  course_id: string | null
  is_used: boolean
  created_by: string | null
  created_at: string
}

export interface BlogCategory {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt: string | null
  image_url: string | null
  category_id: string | null
  author_id: string | null
  read_time: string
  content: any // JSONB
  is_featured: boolean
  is_published: boolean
  created_at: string
  updated_at: string
}

export interface BlogPostWithDetails extends BlogPost {
  category: BlogCategory | null
  author: Profile | null
}

export interface CourseWithTeacher extends Course {
  teacher: Profile | null
}

export interface EnrollmentWithDetails extends Enrollment {
  student: Profile
  course: Course
}

export interface ModuleWithLessons extends Module {
  lessons: Lesson[]
}

export interface LessonWithProgress extends Lesson {
  progress: Progress | null
}

export interface CourseWithModules extends Course {
  modules: ModuleWithLessons[]
  teacher: Profile | null
}

export interface StudentProgress {
  student: Profile
  completed_lessons: number
  total_lessons: number
  percentage: number
}

export interface GradeWithStudent extends Grade {
  student: Profile
}

export type { Database, Json } from "./database.generated"

export type CourseFormData = Omit<Course, "id" | "created_at" | "slug">
export type ModuleFormData = Omit<Module, "id" | "created_at">
export type LessonFormData = Omit<Lesson, "id" | "order_index">
export type GradeFormData = Omit<Grade, "id" | "created_at">
export type BlogPostFormData = Omit<BlogPost, "id" | "created_at" | "updated_at">
export type BlogCategoryFormData = Omit<BlogCategory, "id" | "created_at">

export type TypedSupabaseClient = SupabaseClient<Database>