-- =============================================================================
-- Endurecimiento de seguridad — Industriarlc
-- Fecha: 2026-12-03
--
-- IMPORTANTE: aplicar SOLO DESPUÉS de desplegar el código que acompaña a este
-- archivo (registro e inserción de certificados vía servidor). Si se aplica
-- antes, el registro con invitación y la generación de certificados fallarán.
--
-- Aplicar desde Supabase Dashboard → SQL Editor. Todo va en una transacción:
-- si algo falla, no se aplica nada.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. invitations: los anónimos podían LISTAR todos los tokens sin usar
--    (incluidas invitaciones con rol admin) usando la anon key pública.
--    El registro ahora valida el token desde el servidor y el trigger
--    handle_new_user es SECURITY DEFINER, así que no necesitan esta política.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Usuarios anónimos pueden leer invitaciones válidas" ON public.invitations;

-- -----------------------------------------------------------------------------
-- 2. orders: cualquiera podía insertar pedidos directamente (sin pasar por
--    process_checkout: sin descontar stock y con el total que quisiera).
--    El checkout usa process_checkout con service_role, no esta política.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Público puede crear pedidos" ON public.orders;

-- -----------------------------------------------------------------------------
-- 3. certificates: un estudiante podía crear vía API un certificado de
--    cualquier curso con la nota y el % que quisiera (y validarlo en la web
--    pública). Ahora generateCertificate lo inserta desde el servidor tras
--    comprobar la elegibilidad.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Students can create their own certificates" ON public.certificates;

-- -----------------------------------------------------------------------------
-- 4. process_checkout
--    - Recalcula el total con los precios de la BD (antes se guardaba el total
--      enviado por el cliente). p_total_amount se mantiene en la firma para no
--      cambiar la API, pero se ignora.
--    - Rechaza cantidades <= 0 (con qty negativa se podía AUMENTAR el stock).
--    - Elimina la versión antigua de 5 parámetros (el código ya no la usa).
--    - Solo service_role puede ejecutarla (antes cualquiera vía /rest/v1/rpc).
-- -----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.process_checkout(text, text, text, numeric, jsonb);

CREATE OR REPLACE FUNCTION public.process_checkout(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_total_amount numeric,
  p_items jsonb,
  p_ruc text DEFAULT NULL::text,
  p_company_name text DEFAULT NULL::text
)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_order_id UUID;
  v_item RECORD;
  v_price NUMERIC;
  v_total NUMERIC := 0;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'El pedido no contiene productos.';
  END IF;

  -- PASO 1: Restar stock y calcular el total con el precio real de cada producto
  FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(id UUID, qty INT)
  LOOP
    IF v_item.qty IS NULL OR v_item.qty < 1 THEN
      RAISE EXCEPTION 'Cantidad inválida en el pedido.';
    END IF;

    UPDATE public.products
    SET stock = stock - v_item.qty
    WHERE id = v_item.id AND stock >= v_item.qty
    RETURNING price INTO v_price;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Stock insuficiente para uno de los productos.';
    END IF;

    v_total := v_total + (v_price * v_item.qty);
  END LOOP;

  -- PASO 2: Crear la orden con el total calculado en el servidor
  INSERT INTO public.orders (
    customer_name,
    customer_phone,
    customer_address,
    ruc,
    company_name,
    total_amount,
    items,
    status
  )
  VALUES (
    p_customer_name,
    p_customer_phone,
    p_customer_address,
    p_ruc,
    p_company_name,
    v_total,
    p_items,
    'pendiente'
  )
  RETURNING id INTO v_order_id;

  RETURN v_order_id;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.process_checkout(text, text, text, numeric, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_checkout(text, text, text, numeric, jsonb, text, text) TO service_role;

-- -----------------------------------------------------------------------------
-- 5. handle_new_user: bloquea la fila de la invitación (FOR UPDATE) para que
--    dos registros simultáneos no puedan usar el mismo token. Resto igual.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  invite_token text;
  invite_record public.invitations%ROWTYPE;
BEGIN
  invite_token := new.raw_user_meta_data->>'invite_token';

  IF invite_token IS NULL THEN
    RAISE EXCEPTION 'Se requiere un código de invitación para registrarse.';
  END IF;

  SELECT * INTO invite_record
  FROM public.invitations
  WHERE token = invite_token
  AND is_used = false
  FOR UPDATE;

  IF invite_record.id IS NULL THEN
    RAISE EXCEPTION 'Código de invitación inválido o ya utilizado.';
  END IF;

  -- El rol SIEMPRE sale de la invitación, nunca de los datos del usuario
  INSERT INTO public.profiles (id, full_name, avatar_url, email, role)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    '',
    new.email,
    invite_record.role
  );

  UPDATE public.invitations
  SET is_used = true
  WHERE id = invite_record.id;

  RETURN new;
END;
$function$;

-- -----------------------------------------------------------------------------
-- 6. proteger_columna_role: además del rol, impide que un usuario no admin
--    cambie en su propio perfil deleted_at (se desarchivaría a sí mismo),
--    is_owner (se haría imborrable) o email.
--    La regla de "role" queda exactamente igual que antes. Las nuevas reglas
--    no aplican a service_role ni al SQL Editor (auth.uid() es NULL).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.proteger_columna_role()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'::user_role
    ) THEN
      RAISE EXCEPTION 'Operación denegada: No puedes modificar tu propio rol.';
    END IF;
  END IF;

  IF auth.uid() IS NOT NULL
     AND (
       NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
       OR NEW.is_owner IS DISTINCT FROM OLD.is_owner
       OR NEW.email IS DISTINCT FROM OLD.email
     )
     AND NOT EXISTS (
       SELECT 1 FROM public.profiles
       WHERE id = auth.uid() AND role = 'admin'::user_role
     )
  THEN
    RAISE EXCEPTION 'Operación denegada: no tienes permisos para modificar estos campos.';
  END IF;

  RETURN NEW;
END;
$function$;

-- -----------------------------------------------------------------------------
-- 7. get_certificate_by_code (pública, validación de certificados): devolvía
--    el perfil COMPLETO del alumno (email, rol, etc.) a cualquiera con el
--    código. La web solo usa el nombre: se devuelve id y full_name.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_certificate_by_code(code text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  result json;
begin
  if code is null or trim(code) = '' then
    return null;
  end if;

  select json_build_object(
    'id', c.id,
    'student_id', c.student_id,
    'course_id', c.course_id,
    'certificate_code', c.certificate_code,
    'issued_at', c.issued_at,
    'completion_percentage', c.completion_percentage,
    'final_grade', c.final_grade,
    'pdf_url', c.pdf_url,
    'created_at', c.created_at,
    'student', json_build_object('id', p.id, 'full_name', p.full_name),
    'course', row_to_json(cr.*)
  ) into result
  from certificates c
  join profiles p on p.id = c.student_id
  join courses cr on cr.id = c.course_id
  where c.certificate_code = trim(code)
  limit 1;

  return result;
end;
$function$;

-- -----------------------------------------------------------------------------
-- 8. search_path fijo en la función SECURITY DEFINER restante (buena práctica)
-- -----------------------------------------------------------------------------
ALTER FUNCTION public.is_admin() SET search_path TO 'public';

COMMIT;

-- =============================================================================
-- Verificación (ejecutar después, por separado)
-- =============================================================================
-- Debe devolver 0 filas:
--   select policyname from pg_policies
--   where policyname in (
--     'Usuarios anónimos pueden leer invitaciones válidas',
--     'Público puede crear pedidos',
--     'Students can create their own certificates');
--
-- Debe devolver 1 fila (solo la versión de 7 parámetros):
--   select oid::regprocedure from pg_proc where proname = 'process_checkout';

-- =============================================================================
-- Reversión de emergencia de las políticas (solo si algo falla en producción)
-- =============================================================================
-- create policy "Usuarios anónimos pueden leer invitaciones válidas" on public.invitations
--   for select to anon using (is_used = false);
-- create policy "Público puede crear pedidos" on public.orders
--   for insert to public with check (true);
-- create policy "Students can create their own certificates" on public.certificates
--   for insert to authenticated with check (student_id = auth.uid());
-- grant execute on function public.process_checkout(text, text, text, numeric, jsonb, text, text) to anon, authenticated;
