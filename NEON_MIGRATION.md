# GitHub Pages + Neon

GitHub Pages continúa publicando el sitio estático. El frontend consulta Neon mediante su Data API (PostgREST), y Supabase se conserva solo para Auth y Storage: el inicio de sesión emite JWT que Neon valida, y las fotos siguen en el bucket `property-images`.

## 1. Habilitar Neon Data API

1. En Neon, selecciona el proyecto, la branch y la base de datos correctas.
2. Ve a **Postgres database > Data API** y habilita la API. Asegúrate de que existan los roles `authenticated` y `anonymous`.
3. En **Settings > Authentication**, agrega un proveedor externo con el JWKS de Supabase:
   `https://txgscvlgbdfjhpsnkqyw.supabase.co/auth/v1/.well-known/jwks.json`
4. En **Settings > CORS allowed origins**, permite `https://tomasg1985.github.io`. Es el origen, sin la ruta del repositorio. Si GitHub Pages usa un dominio personalizado, permite ese origen en su lugar.
5. Copia la URL del Data API desde la pestaña **API**. Debe ser la URL HTTPS que termina en `/rest/v1`.

El proyecto Supabase actualmente publica una clave JWKS ES256, compatible con la validación del proveedor externo de Neon. En Supabase Auth, habilita **Anonymous Sign-Ins** para que las páginas públicas puedan obtener un JWT de lectura. Los usuarios anónimos también tienen el rol `authenticated`, por eso el esquema RLS limita sus consultas a propiedades publicadas. Considera activar CAPTCHA/Turnstile y revisar los límites de Auth; Supabase conserva los usuarios anónimos hasta que se limpien.

## 2. Crear tablas y permisos

Después de habilitar Data API, ejecuta [`neon/schema.sql`](./neon/schema.sql) en el SQL Editor de Neon. El esquema concede acceso a las tablas mediante RLS: cualquier sesión puede leer propiedades publicadas, mientras que solo los UUID incluidos en `public.admin_users` pueden administrar propiedades e imágenes. Si las tablas ya existían, vuelve a ejecutar el esquema para agregar los campos de moneda, estado comercial, retasación, dirección del mapa y superficies total y cubierta; los precios existentes con prefijo `ARS` o `Pesos` se reconocen como pesos y los demás conservan la moneda USD predeterminada. Actualiza la caché del esquema de Neon Data API después de ejecutar los cambios.

La fila de `public.admin_users` en Neon debe contener el UUID de la cuenta Supabase del administrador. El comando de exportación del paso siguiente también migra esa tabla; si lo usas, no insertes antes el mismo UUID manualmente. Si no migras esa tabla, agrega el UUID desde el SQL Editor de Neon:

```sql
insert into public.admin_users (user_id)
values ('UUID-DE-LA-CUENTA-ADMIN')
on conflict (user_id) do nothing;
```

No pongas claves de conexión PostgreSQL ni claves privadas en el frontend.

En [`neon-config.js`](./neon-config.js), configura `dataApiUrl` con la URL del Data API copiada en el paso anterior. Esa URL es pública; la autorización real la aplican los JWT y las políticas RLS.

## 3. Migrar los datos existentes

Haz una copia de seguridad. Necesitas las cadenas privadas de PostgreSQL para exportar desde Supabase e importar en Neon; no uses la clave publicable. En PowerShell configura temporalmente `SUPABASE_DATABASE_URL` y `NEON_DATABASE_URL`, y ejecuta:

```powershell
pg_dump --dbname="$env:SUPABASE_DATABASE_URL" --data-only --no-owner --no-acl --table=public.properties --table=public.property_images --table=public.admin_users --file=.\neon-data.sql
psql "$env:NEON_DATABASE_URL" --set ON_ERROR_STOP=on --file=.\neon-data.sql
```

`pg_dump` requiere las herramientas cliente de PostgreSQL. El archivo temporal contiene datos del sitio: guárdalo de forma segura y elimínalo al terminar. Las imágenes no se copian: permanecen en Supabase Storage y sus rutas `storage_path` se conservan en Neon.

## 4. Probar desde GitHub Pages

Publica los cambios en la rama que GitHub Pages utiliza y comprueba:

- Listados de venta y alquiler, detalle, filtros y recomendaciones.
- Inicio de sesión en `/admin/`; una sesión anónima nunca debe mostrar el panel de administración.
- Crear, editar, publicar, archivar e importar propiedades con la cuenta autorizada.
- Subir y eliminar imágenes.
- Que una sesión anónima no autorizada solo pueda leer propiedades publicadas y no pueda modificar tablas.

Si modificas tablas o funciones después de habilitar Neon Data API, actualiza la caché del esquema desde la pestaña API de Neon.

## 5. Retirar datos antiguos de Supabase (opcional)

El cambio de código no borra tablas ni registros remotos. Conserva Supabase Auth y Storage porque el panel y las imágenes todavía dependen de ellos. Solo después de validar la migración y guardar una copia, puedes eliminar `public.property_images` y `public.properties` del proyecto Supabase. Conserva `public.admin_users` y las políticas de `storage.objects` mientras las imágenes sigan en Supabase.

Supabase Auth guarda usuarios anónimos. Para limpiar los más antiguos, revisa primero cuáles eliminarías y luego puedes ejecutar en el SQL Editor de Supabase una consulta de mantenimiento, por ejemplo para usuarios anónimos de más de 30 días:

```sql
delete from auth.users
where is_anonymous is true
  and created_at < now() - interval '30 days';
```
