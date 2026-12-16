# Leslie Basilio — Negocios Inmobiliarios

Sitio web institucional y buscador de propiedades para **Leslie Basilio — Negocios Inmobiliarios**, enfocado en operaciones inmobiliarias (compra, alquiler, alquiler temporario y emprendimientos) en la **Provincia de Buenos Aires**.

🌐 **Demo en vivo:** [https://tomasg1985.github.io/leslie-basilio-real-state/](https://tomasg1985.github.io/leslie-basilio-real-state/)  
📦 **Repositorio:** [https://github.com/tomasg1985/leslie-basilio-real-state](https://github.com/tomasg1985/leslie-basilio-real-state)

---

## 📋 Descripción general

La aplicación presenta una interfaz comercial en español rioplatense diseñada para facilitar la búsqueda y exploración de inmuebles, la navegación por categorías principales y la captación de propietarios interesados en vender o tasar sus propiedades.

### Funcionalidades principales

- **Buscador de propiedades con filtros avanzados:**
  - **Operación:** Comprar, Alquilar y Temporario, además de opción **Apto crédito**.
  - **Precio:** Selector de moneda (`USD` y `ARS`) con rangos de valor mínimo y máximo.
  - **Ambientes y distribución:** Filtros por cantidad de ambientes, dormitorios y baños.
  - **Tipo de propiedad:** Categorías segmentadas en **Departamento** (Departamento, PH, Loft, Penthouse), **Casa** (Casa, Casa Dúplex, Casa quinta, Chalet), **Terreno** (Terreno, Lote) y **Comercial** (Local comercial, Oficina).
  - **Filtros adicionales:** Cocheras (`1 cochera`, `2 o más cocheras`), pileta (`Sí` / `No`), mascotas (`Sí` / `No`) y superficie cubierta/total en `m²`.
- **Gestión de propiedades:** El administrador permite cargar por separado la superficie total y la cubierta; ambas se muestran en las tarjetas y el detalle.
- **Exploración por categorías:** Acceso directo a secciones de *Departamentos*, *Casas*, *Alquileres Temporales* y *Emprendimientos*.
- **Carrusel de nuevos ingresos:** Módulo con controles de desplazamiento (`←` / `→`) y estado de carga dinámico (*"Cargando propiedades recientes..."*).
- **Captación y contacto:** Llamado a la acción orientado a propietarios (*"¿Querés vender tu propiedad?"*), accesos a *Quienes somos*, *Vender*, *Alquilar* y *Contactanos*, junto con enlaces institucionales y legales en el pie de página.

---

## 🛠️ Tecnologías y lenguajes

- **HTML5:** Estructura semántica de las secciones principales, formularios de filtrado, navegación y pie de página.
- **CSS3:** Maquetación responsiva, estilos de tarjetas, menús de filtros desplegables y adaptabilidad entre escritorio y dispositivos móviles.
- **JavaScript:** Interactividad en el cliente para alternar filtros, gestionar estados de búsqueda y renderizar o cargar propiedades recientes.
- **Git & GitHub Pages:** Control de versiones y despliegue continuo de sitio estático.

> *Si incorporaste preprocesadores (como Sass/SCSS), frameworks CSS o librerías adicionales en tu código fuente, añádelos aquí.*

---

## 📁 Estructura del proyecto

Revisa y ajusta esta estructura según los archivos reales de tu rama principal:

```text
leslie-basilio-real-state/
├── index.html          # Página principal, buscador con filtros, categorías y novedades
├── css/                # Hojas de estilo y diseño responsivos
├── js/                 # Lógica de filtros, carrusel y carga de propiedades
├── images/             # Logotipos (ej. site-logo-02.png), banners y fotografías de categorías
└── README.md           # Documentación del proyecto
