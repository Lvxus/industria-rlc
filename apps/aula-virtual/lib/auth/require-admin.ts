import { createClient } from "@/lib/supabase/server"
import type { UserRole } from "@/types/database"

/**
 * Rol del usuario de la petición actual, o null si no hay sesión.
 * Las server actions son endpoints POST públicos y el middleware solo protege
 * páginas: toda acción sensible debe verificar el rol por sí misma.
 */
export async function getCurrentUserRole(): Promise<UserRole | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  return (profile?.role as UserRole | undefined) ?? null
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  return (await getCurrentUserRole()) === "admin"
}

/** Admin o docente: para pantallas que los docentes reutilizan (p. ej. matrícula). */
export async function isCurrentUserAdminOrTeacher(): Promise<boolean> {
  const role = await getCurrentUserRole()
  return role === "admin" || role === "docente"
}
