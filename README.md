# Life OS — aplicación (V2)

Sistema personal de planificación que funciona en local sobre una bóveda de notas en Markdown: un Jefe propone la semana, un Coach acompaña el día y unos especialistas proponen tareas. Nada se aplica sin la aprobación del propietario.

![El edificio de Life OS de día: una sala por agente, el panel lateral con el estado de cada uno y la actividad reciente](docs/capturas/edificio.png)

> **Proyecto personal.** Life OS es un proyecto personal, hecho para uso propio y para aprender. No es un producto ni un servicio.
>
> **Interfaz basada en [Habblaud](https://github.com/marmottajr/habblaud).** El mundo en pixel art, la simulación y los paneles son de Habblaud, de Márcio Junior, con licencia MIT. Life OS los adapta a su propio funcionamiento. Los personajes y los lugares son arte propio de Life OS. Ver [Créditos](#créditos).

V2: la interfaz web es el edificio de Habblaud adaptado a LifeOS (ADR-0022, ADR-0023). La V1 con la vista clásica en React queda en la etiqueta `v1-clasica`.

## Qué puedes hacer
- **Planificar la semana** con el Jefe: proponer, aprobar y replanificar, con límites de carga verificados en código.
- **Repartir actividades repetibles:** el sistema decide cada semana cuántas sesiones y qué días (ver [Actividades](#actividades-repetibles-adr-0027)).
- **Acompañar el día** con el Coach: el plan de hoy, check-ins y el cierre con vista previa.
- **Completar tareas al instante** con las casillas de Hoy. Cada tarea completada guarda su fecha `✅` (ADR-0025).
- **Ver tu constancia** en dos gráficos tipo GitHub: los días que completaste tareas y los que fuiste al gimnasio (ver [Constancia](#constancia-tareas-completadas-y-gimnasio-adr-0025)).
- **Ver el calendario del mes** con los bloques del plan y lo que vence. Al hacer clic en un día ves su detalle.
- **Google Calendar:** disponibilidad, publicación del plan aprobado y limpieza de una semana desde la web, con vista previa (ADR-0017, ADR-0024).
- **Especialistas** (Universidad, Proyectos, Carrera y Hobbies) que solo proponen. Nada cambia hasta que aceptas.
- **Ver a tus agentes trabajar** en un edificio pixel art con arte propio: cada agente es un robot y tú eres el amarillo (ADR-0026).
- **Actividad e historial:** lo último que pasó, con un botón «Limpiar» que vacía el panel sin borrar la auditoría.
- **Telegram, rituales programados, respaldo cifrado e indicadores**, desde la CLI y el servicio local.

## En funcionamiento
Capturas de la aplicación real con una bóveda de ejemplo: **todas las tareas, fechas y gráficos son inventados**.

### El edificio
Cada agente es un robot con su propia sala; el amarillo eres tú. Se mueven, trabajan y te avisan cuando necesitan que revises algo.

![Los robots de Carrera, Hobbies y Proyectos caminan por el pasillo mientras el propietario y el Coach trabajan en sus salas](docs/capturas/robots.gif)

De noche se encienden las luces, según la hora local:

![El mismo edificio de noche, con las lámparas y las farolas encendidas](docs/capturas/noche.png)

### Planificar la semana
El Jefe propone un plan y tú lo apruebas. Después ves la carga de cada día frente a tu límite.

| Propuesta del Jefe | Carga de la semana aprobada |
|:---:|:---:|
| <img src="docs/capturas/semana-propuesta.png" width="400" alt="Oficina del Jefe con la semana 2026-W45 propuesta y sus primeros bloques"> | <img src="docs/capturas/semana.png" width="400" alt="Carga por día de la semana aprobada, con barras frente al límite de horas"> |

### El día a día
Las casillas de Hoy completan tareas al instante. Tareas reúne la captura rápida y los próximos vencimientos.

| Hoy, con el Coach | Tareas |
|:---:|:---:|
| <img src="docs/capturas/hoy.png" width="400" alt="Oficina del Coach con las tareas de hoy, dos de ellas marcadas como hechas"> | <img src="docs/capturas/tareas.png" width="400" alt="Ventana de tareas con la captura rápida y los próximos vencimientos"> |

### Calendario y constancia

| Calendario del mes | Constancia |
|:---:|:---:|
| <img src="docs/capturas/calendario.png" width="400" alt="Calendario de noviembre de 2026 con bloques del plan y vencimientos"> | <img src="docs/capturas/constancia.png" width="400" alt="Gráficos tipo GitHub de tareas completadas y de días de gimnasio"> |

### Especialistas e indicadores
Los especialistas solo proponen: nada cambia hasta que pulsas «Aceptar».

| Especialistas | Propuestas |
|:---:|:---:|
| <img src="docs/capturas/agentes.png" width="400" alt="Ficha del especialista Universidad, activo, con su última ejecución"> | <img src="docs/capturas/propuestas.png" width="400" alt="Propuesta de subir la prioridad de una tarea, con los botones Aceptar y Rechazar"> |

| Indicadores |
|:---:|
| <img src="docs/capturas/indicadores.png" width="400" alt="Resumen de indicadores: racha de cierres, entregas, adherencia y uso"> |

## Sobre este repositorio
Repositorio de código de Life OS. La documentación de planificación (plan, reglas, ADR, specs, fases) vive en la carpeta padre `../` y no se copia aquí (ADR-0005).

## Requisitos
- Python 3.12 (`py` en Windows) y [uv](https://docs.astral.sh/uv/).

## Uso
```bash
uv sync                                    # crea .venv e instala dependencias de desarrollo
uv run pytest --cov --cov-report=term-missing
uv run ruff check . && uv run ruff format --check .
uv run mypy
uv run bandit -c pyproject.toml -r src
```

### Salida de las órdenes
En una terminal, todas las órdenes (`lifeos`, `lifeos-agentes`, `lifeos-calendario`, `lifeos-respaldo` y `lifeos-indicadores`) salen con formato y color (`src/lifeos/cli/style.py`):
- ✖ errores en rojo, ⚠ avisos en amarillo y ✔ acciones hechas en verde;
- secciones en negrita, separadas por una línea en blanco, y listas con viñetas •;
- referencias de propuestas e ids de tareas en magenta, órdenes sugeridas en cian, rutas en azul;
- estados (activo, borrador…) y prioridades (alta, media, baja) con su color.

Redirigida a un archivo o a otra orden, la salida es texto plano sin cambios. `NO_COLOR=1` lo desactiva siempre y `FORCE_COLOR=1` lo fuerza.

## Configuración
Copia `.env.example` a `.env` y complétalo. Las variables del entorno del proceso tienen prioridad sobre `.env`:
- `LIFEOS_VAULT_PATH`: ruta a tu bóveda real, fuera del repositorio. Las pruebas nunca la usan: crean una bóveda temporal.
- `NVIDIA_API_KEY`: clave del catálogo de NVIDIA (ADR-0007). Nunca se imprime ni se registra.
- `LIFEOS_LOGS_DIR`: carpeta de logs; vacío = `logs/` (ignorada por Git).
- `LIFEOS_TIMEZONE` (opcional): zona IANA; si se indica, debe coincidir con la de `_sistema/horario.md`.
- Un `.env` mal formado detiene el arranque con un error de configuración (nunca muestra valores).

La configuración declarativa vive en `config/`: `permissions.yaml` (política del propietario), `models.yaml` (proveedores y perfiles) y `agents/*.yaml` (Jefe y Coach, el núcleo). Al arrancar se valida todo junto; cualquier exceso o clave desconocida detiene el arranque. `especialistas/*.yaml` son plantillas para importar con `lifeos-agentes` (Fase 8); no se cargan solas.

## Uso diario (Fase 3, ADR-0006 y ADR-0009)
Antes de planificar, completa en tu bóveda `_sistema/horario.md` (plantilla en `../vault-template/_sistema/horario.md`, formato en `../docs/specs/horario-y-limites.md`). Sin `foco_max_dia`, `libre_min_dia` y `margen`, el Jefe no planifica (D-13).

```bash
uv run lifeos capturar "Idea para el proyecto"   # nota nueva en 00-Inbox/
uv run lifeos tareas --area universidad          # filtros: --area, --estado, --texto, --archivadas
uv run lifeos semana --semana 2026-W45           # propone y guarda Semanal/2026-W45.md como "propuesto"
uv run lifeos aprobar --semana 2026-W45          # revalida y publica Semanal/ y Diario/ como "aprobado"
uv run lifeos semana --ia                        # propuesta con el modelo del Jefe (requiere NVIDIA_API_KEY)
```

- Toda propuesta (heurística o IA) pasa por el validador determinista; un plan inválido no se guarda y se muestran sus conflictos (código de salida 1).
- Puedes revisar y ajustar los bloques de `Semanal/AAAA-Wnn.md` antes de aprobar: `aprobar` los vuelve a validar con la bóveda y la hora actuales y publica la versión canónica del plan.
- Un plan aprobado no se reemplaza: se revisa con `semana --replanificar` (ver abajo). Las notas diarias conservan `Check-ins`, `Cierre` y tus propias secciones.
- Códigos de salida: 0 correcto, 1 rechazo o error del caso de uso, 2 error de uso o de configuración.

## Ciclo diario (Fase 4, Hito H1)
```bash
uv run lifeos hoy                                    # bloque actual, siguiente, tiempo protegido y check-ins
uv run lifeos checkin "Empiezo" --estado empezando --tarea t-7f3k2m
uv run lifeos checkin --estado bloqueado             # micro-paso de 10 minutos como máximo
uv run lifeos checkin --estado cansado               # propone al Jefe "reducir carga hoy"
uv run lifeos checkin --estado perdido --tarea t-7f3k2m   # propone reubicar el bloque (ya empezado)
uv run lifeos checkin "Nota" --capturar "Idea suelta"     # además guarda una captura en 00-Inbox/
uv run lifeos cierre --hecho t-aaaaaa --avance t-bbbbbb=40 --restante t-bbbbbb=1h --no t-cccccc
uv run lifeos cierre ... --confirmar                 # solo con --confirmar se aplican los cambios
uv run lifeos semana --replanificar                  # propone Semanal/AAAA-Wnn-rN.md desde ahora
uv run lifeos aprobar                                # aprueba la revisión (solo hoy y los días siguientes)
uv run lifeos uso --mes 2026-11                      # resumen del log de uso (no necesita la bóveda)
```

- **Check-ins.** El Coach solo anexa en `## Check-ins` y crea capturas. Un `hecho` o el silencio nunca completan una tarea: el avance se confirma en el cierre.
- **Propuestas al Jefe.** Son líneas `ajuste:` del check-in (ADR-0011). Con `--ia`, el modelo solo redacta el mensaje; si falla, se usa la respuesta sin IA.
- **Cierre.** Sin `--confirmar` muestra los cambios y no toca nada.
  - Con `--confirmar` actualiza solo lo respondido, anexa el resumen en `## Cierre` y propone reubicar los bloques no realizados que ya empezaron.
  - Las tareas sin respuesta no cambian.
  - Se registra una vez por día; si hay que corregir algo, se hace a mano.
- **Replanificación.**
  - La revisión conserva tal cual lo que empezó antes del corte. Un plan aprobado nunca se reescribe y los días pasados no se republican.
  - Haz el cierre antes de replanificar: el trabajo hecho y no confirmado se vuelve a planificar.
- **Cerca de medianoche.** `hoy`, `checkin` y `cierre` usan el día local de la hora actual. Pasada la medianoche corresponden al día nuevo, así que cierra antes.

## Web local (Fase 5, Hito H2; ADR-0012 y ADR-0013)
Requiere además Node.js 20+ (con npm). La web usa los mismos casos de uso que la CLI.

```bash
cd web && npm ci && npm run build && cd ..   # compila el frontend en web/dist/ (una vez por cambio)
uv run lifeos-web                            # escucha solo en 127.0.0.1:8765 (LIFEOS_WEB_PORT)
```

- **Acceso.** Al arrancar se muestra una URL `http://127.0.0.1:8765/auth?token=…`.
  - Es de un solo uso y caduca en 5 minutos. Ábrela en el navegador y no la compartas.
  - Crea una sesión con una cookie `HttpOnly` y `SameSite=Strict` que dura 12 horas.
  - Reiniciar el servidor cierra todas las sesiones; para volver a entrar, usa la URL nueva.
  - Si la sesión sigue viva, abrir otra vez el enlace lleva a la app. La precarga del navegador no gasta el token.
  - El puerto se abre en exclusiva. Si ya hay un `lifeos-web` en marcha, el segundo no arranca (`no se pudo abrir 127.0.0.1:8765`).
- **Interfaz: el edificio** (adaptada de [Habblaud](https://github.com/marmottajr/habblaud); ver [Créditos](#créditos)):
  - Un mundo pixel art con una sala por agente: *Tu espacio*, *Oficina del Jefe*, *Oficina del Coach* y una por especialista. Cada estado sale de datos reales de tu bóveda.
  - **Robots y estación (ADR-0026):**
    - El color, la cabeza, la antena y el pecho de cada robot salen de su identificador, así que siempre se ve igual. El amarillo es solo tuyo.
    - La pantalla de la cara cambia con lo que hace: normal, dormido, contento, triste o en ámbar cuando pide tu atención.
    - Las salas son una estación: consolas, cápsulas de plantas, baterías y bancos de recarga. De noche se encienden las luces.
  - Un clic en un agente o en su sala abre su oficina; en un especialista, solo su ficha. Las ventanas son compactas: pestañas, listas paginadas y detalles plegados. La barra superior abre las mismas ventanas: Tareas, Semana, Hoy, Agentes, Propuestas, Historial, Indicadores y Calendario.
  - *Semana (Jefe):* proponer, aprobar y replanificar, con los conflictos del validador a la vista.
  - *Hoy (Coach):* el día, el check-in y el cierre; «Confirmar» solo se habilita tras la vista previa.
    - **Casillas de las tareas de hoy** (las del plan de hoy y las que vencen hoy): marcar la completa al instante y desmarcar lo deshace. El cierre ya no pregunta por lo marcado.
  - *Constancia:* dos gráficos tipo GitHub de 53 semanas, uno con los días que completaste tareas y otro con los que fuiste al gimnasio, más el botón «¿Fuiste al gimnasio hoy?» (ver [Constancia](#constancia-tareas-completadas-y-gimnasio-adr-0025)).
  - *Tareas:* captura rápida, búsqueda por área, estado y texto, y próximos vencimientos.
  - *Calendario:* tres pestañas.
    - **Mes:** cada día muestra los bloques de trabajo del plan y las tareas que vencen. Se navega con ‹ ›, «Hoy» y las flechas del teclado. La casilla «Mostrar hechas y canceladas» muestra también esas tareas.
    - **Clic en un día:** su detalle, con los bloques en orden de hora (trabajo, fijo y protegido), lo que vence y, con permiso de lectura, «Ver ocupado en Google».
    - **Disponibilidad:** lo ocupado de la semana y los choques con el plan, y «Limpiar la semana en Google» (ver [Google Calendar](#google-calendar-fase-7-adr-0017)).
    - **Estado:** los permisos conectados.
  - *Agentes:* permisos efectivos, uso del mes, importar, probar, ejecutar, ciclo de vida y exportar especialistas.
  - Panel lateral de salas y agentes, actividad desde el historial y avisos de lo nuevo.
  - **Limpiar la actividad:** el botón «Limpiar» del panel de actividad lo vacía y desde entonces solo muestra lo nuevo.
    - Solo cambia la vista: el log de auditoría no se toca (ADR-0008) y la ventana **Historial** lo sigue mostrando todo.
    - Se recuerda en ese navegador (`localStorage`, clave `lifeos:actividad:limpiada`). Para volver a ver todo en el panel, borra esa clave.
  - Cada una de las rutas de la API tiene un botón o una ventana: lo comprueban `tests/web/test_edificio_rutas.py` y `web/src/lifeos-edificio/inventario.test.ts`.
- **IA.** Las casillas de IA usan las mismas opciones `--ia` de la CLI y necesitan `NVIDIA_API_KEY`. Admiten 6 peticiones por minuto.
- **Seguridad (SEC-11).**
  - Una petición sin sesión recibe 401.
  - Se rechaza (400/403) si el Host u Origin no son de 127.0.0.1 o localhost en ese puerto, si llega desde otro sitio (`Sec-Fetch-Site`) o si falta el token CSRF.
  - No hay CORS. La CSP es estricta y no admite scripts ni estilos en línea.
  - El límite es de 240 peticiones por minuto por sesión, con un cuerpo máximo de 64 KB.
  - No se registran los accesos, porque la URL de arranque lleva el token.
- **Desarrollo del frontend** (en `web/`):
  - `npm run lint`, `npm run typecheck`, `npm test` (Vitest) y `npm run test:coverage`.
  - `npm run e2e` (Playwright con Chromium). Antes necesita `npx playwright install chromium` y `npm run build`.
  - El E2E arranca `scripts/e2e_server.py`: una bóveda temporal con datos inventados, reloj fijo y token conocido.
  - **Cambiar el arte** (`web/src/lifeos-arte/`): `robot/` (personajes), `muebles/`, `superficies/` (suelos y paredes), `tema.ts` (colores de sala), `iconos.ts`, `pantallas.ts` y `exterior.ts`. Todo se dibuja en código, sin imágenes. Las pruebas comprueban que cada pieza conserva las medidas que el mundo espera (`muebles/contrato.json`).
  - **Regenerar el motor de Habblaud**, desde `project/` y con un clon en el commit `faa1a`: `py -I scripts/extraer_motor_habblaud.py <clon> web/src/habblaud`. No edites esa carpeta a mano: los cambios van en el script.

## Servicio de rituales y Telegram (Fase 6; ADR-0014 y ADR-0015)
`lifeos-servicio` corre en este PC: envía el briefing, los recordatorios de bloque, el aviso de cierre y la propuesta semanal a su hora, y recibe capturas por Telegram (texto y notas de voz). Un solo proceso, sin puertos abiertos (long polling).

1. **Bot.** Crea un bot con [@BotFather](https://t.me/BotFather) (`/newbot`) y copia el token a `.env` como `TELEGRAM_BOT_TOKEN=...`. No lo compartas ni lo pegues en ningún otro sitio.
2. **Tu chat.** Ejecuta `uv run lifeos-servicio --descubrir`, envía `/start` a tu bot y copia el número que aparece a `.env` como `TELEGRAM_OWNER_CHAT_ID=...`.
3. **Rituales.** Completa `_sistema/rituales.md` en la bóveda (formato en `../docs/specs/rituales-y-notificaciones.md`; plantilla en `../vault-template/_sistema/rituales.md`).
4. **Voz (opcional).** `uv sync --extra voz` instala faster-whisper. La primera nota de voz descarga el modelo (`small`, unos 460 MB; `LIFEOS_WHISPER_MODEL` admite `tiny`, `base`, `small` o `medium`).
5. **Prueba.** `uv run lifeos-servicio --una-vez` hace una sola vuelta. Para dejarlo en marcha: `uv run lifeos-servicio` (Ctrl+C para detener).
6. **Arranque con Windows.** Crea una tarea al iniciar sesión (desde una terminal, una sola vez):
   ```powershell
   schtasks /Create /TN "LifeOS servicio" /SC ONLOGON /RL LIMITED /TR "cmd /c cd /d <ruta del proyecto> && uv run lifeos-servicio >> state\servicio.log 2>&1"
   ```
   Para quitarla: `schtasks /Delete /TN "LifeOS servicio" /F`.

- **Silencio.** Fuera de tu disponibilidad (`horario.md`) y en `No molestar` no se envía nada. En tiempo protegido y compromisos fijos el aviso espera a que terminen. Lo que no se puede enviar a tiempo se descarta y se registra.
- **Apagado.** Al encender, los rituales que aún están dentro de su margen se envían (si no estás en silencio); los demás quedan como omitidos.
- **Bot.** Solo atiende tu `chat_id` (SEC-12): los demás se ignoran sin respuesta y se auditan con una huella, nunca con su contenido. Escribe cualquier texto para capturarlo en `00-Inbox/`; `/hoy` muestra el plan; `/ayuda`, la ayuda. Las notas de voz se guardan como capturas `sin_confirmar`. El bot no aprueba planes ni cambia tareas.
- **Estado.** `state/rituales.json` guarda qué se envió y `state/servicio.lock` impide dos servicios a la vez. Si `rituales.json` se daña, el servicio lo dice: revísalo o bórralo (puede repetir los avisos de hoy).
- **Privacidad.** Los mensajes pasan por los servidores de Telegram. El audio se transcribe en este PC y no se guarda.
- **Voz en segundo plano.** El bot contesta «la estoy transcribiendo» y sigue atendiendo mensajes y rituales; cuando termina, te envía el texto. El offset de Telegram se guarda en `state/telegram.json`: tras un reinicio no se repiten capturas.

## Constancia: tareas completadas y gimnasio (ADR-0025)
- **Fecha de completado.** Completar una tarea (con la casilla de Hoy o con «hecha» en el cierre) escribe `✅ AAAA-MM-DD` en su línea, el formato de Obsidian Tasks. Reabrirla quita la fecha y nada más.
- **Gráfico de tareas.** Cuenta las tareas distintas completadas cada día:
  - las que tienen la fecha `✅`, activas o archivadas;
  - las `hecha: t-…` de `## Cierre` de cada nota `Diario/`, que reconstruyen los días anteriores a la fecha `✅`.

  Una tarea que aparece en las dos solo cuenta una vez. Lo completado a mano en Obsidian sin fecha `✅` no se cuenta.
- **Gimnasio.** Solo sí o no, en la nota del día:
  ```markdown
  ## Hábitos
  - [gimnasio:: sí]
  ```
  - Si la nota del día no existe, se crea solo con esa sección; la publicación del plan la conserva.
  - Nunca se deduce del plan: lo marcas tú. Se puede marcar un día pasado (hasta un año), nunca uno futuro.
  - No guarda rutinas, pesos ni duración: no es un dato de Salud.
- **API:** `POST /api/tareas/{id}/completar` y `/reabrir`, `GET /api/constancia?dias=N` (hasta 371) y `POST /api/gimnasio` (`{"fue": true, "dia": "AAAA-MM-DD"}`, `dia` opcional). Las escrituras se auditan como `propietario` (`completar_tarea`, `reabrir_tarea` y `registrar_gimnasio`).

## Actividades repetibles (ADR-0027)
Una tarea con `[frecuencia:: 2-4]` es una actividad: el sistema decide cada semana cuántas sesiones hace, entre el mínimo y el máximo, y en qué días.

```markdown
- [ ] Inglés: sesión de práctica [id:: t-7f3k2m] [area:: carrera] [esfuerzo:: 1h] [prioridad:: alta] [frecuencia:: 2-4]
```

- `[esfuerzo::]` es lo que dura **una** sesión. `[frecuencia:: 0-2]` permite que descanse una semana entera.
- Orden del reparto: tareas de una vez, mínimos de todas las actividades y extras por importancia y olvido.
- La casilla de Hoy o «hecha» en el cierre registran la sesión en `## Sesiones` de `Diario/`; la actividad sigue abierta. Para retirarla, márcala `[x]` en su nota.
- Lo que va todos los días (proyectos, contenido, gimnasio) no es una actividad: es tiempo protegido de `_sistema/horario.md`.
- La justificación del plan dice cuántas sesiones recibe cada una y cuáles descansan.

## Respaldo cifrado de la bóveda (SEC-14; ADR-0016)
```bash
uv run lifeos-respaldo crear                       # pide la frase dos veces (mínimo 12 caracteres)
uv run lifeos-respaldo verificar RUTA.lorespaldo   # descifra y comprueba, sin escribir nada
uv run lifeos-respaldo restaurar RUTA.lorespaldo --destino C:\ruta\nueva   # nunca sobrescribe
```
- **Cifrado.** Comprime toda la bóveda (incluido `.obsidian/`; sin `.trash/` ni temporales) y la cifra con AES-256-GCM. La clave sale de tu frase con scrypt. Una frase incorrecta o un archivo alterado se detectan.
- **Destino.** Por defecto, `~/LifeOS-Respaldos`, fuera de OneDrive; se cambia con `LIFEOS_BACKUP_DIR`. Nunca se sobrescribe un respaldo anterior. El destino no puede estar dentro de la bóveda.
- **Restaurar.** Solo escribe en una carpeta nueva o vacía. Rechaza rutas que intenten salir del destino. Tu bóveda real no se toca nunca.
- **La frase no se guarda en ningún sitio.** Si la pierdes, el respaldo no se puede abrir. Para un respaldo programado, se puede poner en `LIFEOS_BACKUP_PASSPHRASE` dentro de `.env` (queda en claro en este PC).

## Google Calendar (Fase 7; ADR-0017)
Desactivado mientras falte `GOOGLE_CLIENT_ID` en `.env`. Para activarlo, una sola vez:
1. En Google Cloud, crea un proyecto y habilita la **Google Calendar API**.
2. Configura la pantalla de consentimiento en modo de pruebas y añade tu cuenta como usuario de prueba.
3. Crea un **cliente OAuth de tipo "aplicación de escritorio"** y copia su id y su secreto en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

```bash
uv run lifeos-calendario conectar --lectura            # solo disponibilidad (calendar.freebusy)
uv run lifeos-calendario conectar --escritura          # solo su calendario "Life OS" (calendar.app.created)
uv run lifeos-calendario estado                        # qué permisos están conectados
uv run lifeos-calendario disponibilidad --semana 2026-W46   # ocupado y choques con el plan
uv run lifeos-calendario publicar --semana 2026-W46         # muestra el cambio; no escribe
uv run lifeos-calendario publicar --semana 2026-W46 --confirmar   # publica el plan aprobado
uv run lifeos-calendario limpiar --semana 2026-W46          # lista los eventos de Life OS que se borrarían
uv run lifeos-calendario limpiar --semana 2026-W46 --confirmar    # los borra de Google (ADR-0024)
uv run lifeos-calendario revocar                       # revoca en Google y borra los tokens locales
```
- **Lectura.** Solo intervalos ocupados de tu calendario principal, nunca títulos. `semana` los evita y los anota en `## Eventos externos` con la fuente y la confianza (*alta*; *media* si duran 12 h o más). `aprobar` los vuelve a leer: si Google no responde, no aprueba. Un evento marcado en Google como **Disponible** no bloquea tiempo: úsalo para recordatorios de todo el día.
- **Escritura.** Solo los bloques de trabajo de un plan **aprobado**, en un calendario propio "Life OS". Nunca toca tus eventos. Republicar no duplica nada: lo que sobra se borra y lo cambiado a mano se restaura. Los bloques ya terminados no se crean ni se borran. La vista previa no escribe nada en Google y avisa si un bloque pisa ahora un evento.
- **Permisos separados.** Cada `conectar` pide un único permiso. Si Google concede otros, el token se revoca y no se guarda. Los tokens viven en `~/.lifeos` (`LIFEOS_TOKENS_DIR`), fuera de este proyecto y de OneDrive.
- **Limpiar una semana (ADR-0024).** Borra todos los eventos que Life OS publicó para esa semana en su calendario "Life OS", también los pasados, y nada más. No hace falta que el plan esté aprobado. Cada borrado queda en el log de auditoría. Para recuperarlos, vuelve a publicar el plan aprobado.
- **Web.** La ventana Calendario muestra los permisos, lo ocupado de la semana y los choques con el plan.
  - **Limpiar desde la web:** Calendario → Disponibilidad → «Ver qué se borraría» → «Borrar de Google». El botón de borrar solo se activa después de ver la lista de esa misma semana; cambiar la semana lo vuelve a bloquear.
  - **Solo en la CLI:** conectar, publicar y revocar, porque necesitan el navegador, la vista previa y `--confirmar`.
  - Si conectas un permiso con `lifeos-web` en marcha, reinícialo para usarlo.
- **Revocar.** Google revoca los dos permisos juntos. Si quitas el acceso desde tu cuenta de Google, Life OS lo detecta en el siguiente uso y pide volver a conectar. En modo de pruebas, Google caduca el acceso a los 7 días: basta con volver a conectar.

## Especialistas y registro de agentes (Fase 8; ADR-0004 y ADR-0018)
Universidad, Proyectos, Carrera y Hobbies leen solo su área y **proponen** al Jefe. No reservan tiempo ni cambian nada hasta que aceptas.

```bash
uv run lifeos-agentes importar config/especialistas/universidad.yaml   # queda en borrador
uv run lifeos-agentes probar universidad [--ia]   # prueba sin escrituras; pasa a probado
uv run lifeos-agentes aprobar universidad
uv run lifeos-agentes activar universidad
uv run lifeos-agentes ejecutar universidad [--semana 2026-W46] [--ia]   # escribe Propuestas/<semana>/universidad.md
uv run lifeos-agentes propuestas [--semana 2026-W46]
uv run lifeos-agentes aceptar 2026-W46/universidad/p1     # cambia la prioridad o crea la tarea
uv run lifeos-agentes rechazar 2026-W46/universidad/p2
uv run lifeos-agentes lista | desactivar <id> | restaurar <id> --version 1 | exportar <id> [--salida f.yaml]
```
- **Importar no activa ni concede nada.** Lo que pida más que `config/permissions.yaml` rechaza el archivo entero con todos los motivos. Una versión nueva exige subir `version` y vuelve a borrador.
- **Aceptar es seguro de repetir.** La tarea creada lleva `[propuesta:: <semana>/<nota>/<clave>]`. Si la aceptación se corta entre crear la tarea y marcar la propuesta, repetirla solo marca la propuesta. Si alguna nota no se puede leer, aceptar se rechaza en lugar de arriesgarse a duplicar.
- **Lo rechazado no vuelve.** Al ejecutar, un especialista no repite algo rechazado esa semana en su área: el mismo cambio de prioridad en la misma tarea, o una tarea nueva con el mismo título. Lo quitado se cuenta en una alerta. Si una nota de `Propuestas/<semana>/` no se puede leer, no escribe nada.
- **Restaurar** recupera la copia exacta de una versión anterior. Si ya estaba aprobada, queda aprobada: basta con activarla. Cada versión guarda su aprobación, y `registro.json` conserva las últimas 200 transiciones (el detalle completo está en la auditoría).
- **Estado** en `state/agentes/` (`LIFEOS_STATE_DIR`): `registro.json` y una copia `vN.yaml` por versión. Antes de usar o exportar una copia se comprueba su sha256. Un candado entre procesos evita que la CLI y la web se pisen.
- **Metas** por área en `<área>/metas.md`: `- [meta:: m1] Título [horizonte:: AAAA-MM-DD] [estado:: activa]`. Una tarea se enlaza con `[meta:: m1]`.
- **Web:** pestaña Agentes, con importar o editar, probar, aprobar, activar, desactivar, restaurar, exportar, ejecutar y el panel de propuestas.
- Salud y Finanzas siguen sin lectura de agentes (evaluación de privacidad F8-T03).

## Carga adaptativa (DT-01)
`semana` mira los cierres de los últimos 7 días. Con al menos 3 días cerrados, calcula cuánto cumpliste: hecha cuenta 1, avance 0,5 y no realizada 0. Según eso, la propuesta usa:
- el 100 % de `foco_max_dia` si cumpliste el 80 % o más;
- el 85 % entre el 50 % y el 80 %;
- el 70 % por debajo del 50 %, nunca menos de 1 h.

El límite del horario es un techo: la carga nunca lo supera. La justificación del plan explica el ajuste. Aprobar valida contra tu límite original.

## Indicadores de utilidad (Fase 9, F9-T03)
```bash
uv run lifeos-indicadores            # últimos 28 días
uv run lifeos-indicadores --dias 7   # de 1 a 90 días
```
Solo lectura y sin IA. Mide lo que pide PLAN §13 con tus notas y los logs:
- entregas cumplidas y tareas olvidadas;
- cumplimiento del plan diario y racha de cierres;
- días de uso (solo lo que haces tú, no los rituales);
- planes aprobados con cambios menores;
- costo y latencia por ritual;
- carga de notificaciones.

Lo que no se puede medir se dice con su motivo, y lo desconocido aparece como «desconocido», nunca como 0. Las notas o líneas ilegibles se cuentan y no detienen el informe. La web lo muestra en la pestaña *Indicadores* (`GET /api/indicadores`, 30 s de caché).

## Verificación real del proveedor
```bash
uv run python scripts/smoke_nvidia.py            # perfiles ligero y grande
uv run python scripts/smoke_nvidia.py --perfil ligero
```
Envía un texto fijo sin datos personales y deja un registro en `logs/usage-AAAA-MM.jsonl`. Las pruebas `live` están excluidas por defecto.

## Logs (ADR-0008)
`logs/usage-AAAA-MM.jsonl` (un registro por intento de llamada) y `logs/audit-AAAA-MM.jsonl` (escrituras y rechazos de herramientas). No contienen prompts, respuestas, contenido de notas ni claves. La purga de meses cerrados hace más de 90 días es explícita: `lifeos.adapters.jsonl_logs.purge_logs(dir, ahora, dry_run=False)`; por defecto solo simula.

## Estructura
- `src/lifeos/domain/`: entidades y reglas puras (sin E/S).
- `src/lifeos/ports/`: contratos (Protocol) que usa la aplicación.
- `src/lifeos/adapters/`: implementaciones, p. ej. la bóveda Markdown.
- `src/lifeos/domain/`: también horario, capacidad, validador de planes, heurística y notas de plan (Fase 3).
- `src/lifeos/application/`: casos de uso, permisos efectivos, bóveda con permisos, herramientas, pasarela de modelos, caso de uso del Jefe (`jefe.py`, con replanificación), propuesta con IA (`jefe_ai.py`) y publicación (`plan_publication.py`). Además, Coach (`coach.py`, `coach_ai.py`), cierre diario (`closing.py`) y resumen de uso (`usage_report.py`) (Fase 4).
- `src/lifeos/domain/`: además, reglas del Coach, propuestas de ajuste, cierre y replanificación (`coach.py`, `adjustments.py`, `closing.py`, `replan.py`).
- `src/lifeos/cli/`: CLI `lifeos` (presentación, sin reglas de negocio).
- `src/lifeos/web/`: API local FastAPI y guardia de acceso (presentación, sin reglas de negocio; Fase 5). Lecturas nuevas en `application/history.py`, `agents_overview.py`, `tasks.upcoming_tasks`, `JefePlanner.semana` y `domain/load.py`.
- `src/lifeos/service/`: servicio `lifeos-servicio` (bucle, bot de Telegram; presentación, Fase 6). Rituales en `application/rituals.py`, `domain/rituals.py` y `domain/quiet.py`; adaptadores `telegram.py`, `whisper.py`, `json_state.py` y `process_lock.py`.
- Fase 8: `domain/agent_lifecycle.py`, `areas.py`, `goals.py`, `area_proposals.py` y `specialist_heuristic.py`; `application/agent_registry.py`, `specialists.py` y `proposal_review.py`; `adapters/agent_store.py`; `cli/agents.py` (`lifeos-agentes`); `web/agents_routes.py` y `web/src/lifeos-edificio/ventanas/agentes.ts`.
- Fase 9: `application/indicators.py` e `indicator_report.py`; `cli/indicators.py` (`lifeos-indicadores`); `web/indicators_routes.py` y `web/src/lifeos-edificio/ventanas/consultas.ts`.
- Calendario (ADR-0024): `CalendarPublisher.clear_preview` y `clear` en `application/calendar_publication.py`; la orden `limpiar` de `cli/calendar.py`; las rutas de limpieza en `web/calendar_routes.py`.
- Constancia (ADR-0025):
  - fecha `✅` en `domain/task_line.py` (`with_completion`);
  - `domain/habits.py` (gimnasio en `## Hábitos`);
  - `application/task_completion.py`, `gym.py`, `constancy.py` y `owner_audit.py`;
  - `web/constancy_routes.py`.
- Ventanas del edificio:
  - `ventanas/calendario.ts` con `mes.ts` (mes y detalle del día);
  - `ventanas/constancia.ts` con `rejilla.ts` (gráficos tipo GitHub);
  - `ventanas/hoy-tareas.ts` (casillas de Hoy);
  - `actividad.ts` (limpiar la actividad; el botón está en `habblaud/ui/feed.ts`, anotado en `habblaud/ORIGEN.md`).
- `web/`: frontend en TypeScript sin framework (Vite); `web/dist/` lo sirve el backend y no se versiona.
  - `web/src/habblaud/`: código portado de Habblaud (MIT). No conoce la API de LifeOS.
  - `web/src/lifeos-arte/`: arte propio (robots, muebles, suelos, exterior). Cumple el contrato `habblaud/art/api.ts`.
  - `web/src/lifeos-edificio/`: lo propio de LifeOS: adaptador de datos, store, acciones, barra, ventanas y estilos.
  - `web/src/api/`: cliente y tipos de la API local.
- `src/lifeos/bootstrap.py`: raíz de composición; único módulo que conecta adaptadores con casos de uso.
- `scripts/`: utilidades manuales (verificación real del proveedor) y el servidor de pruebas E2E.
- `docs/capturas/`: imágenes de este README, hechas con datos inventados.
- `tests/`: pruebas unitarias, de integración y de seguridad (marcadores `unit`, `integration`, `security`); `tests/web/` prueba la API real con `TestClient`.

## Créditos
### Habblaud
La interfaz gráfica de Life OS existe gracias a **[Habblaud](https://github.com/marmottajr/habblaud)**, de **Márcio Junior**: una oficina virtual en pixel art que muestra lo que hacen los agentes de Claude Code.

- **Licencia:** MIT, copyright (c) 2026 Márcio Junior. Copia literal en [`web/src/habblaud/LICENSE-habblaud.txt`](web/src/habblaud/LICENSE-habblaud.txt).
- **Qué es suyo:** todo lo que hay en `web/src/habblaud/` salvo los pocos archivos marcados como nuevos: las utilidades de dibujo, el mundo, la simulación, el dibujo, los paneles base y sus estilos. Parte del commit `faa1a`; cada archivo lleva su cabecera de origen.
- **Qué cambia Life OS:** quita la conexión con su servidor y lo propio de Claude Code (terminal, permisos, cuentas) y alimenta el mundo con los datos de la bóveda. El detalle por archivo (copiado, modificado o nuevo) está en [`web/src/habblaud/ORIGEN.md`](web/src/habblaud/ORIGEN.md).
- **Sin afiliación:** Life OS es independiente; no está afiliado a Habblaud ni a su autor, ni cuenta con su respaldo. Los fallos de esta adaptación son de Life OS.

### Assets visuales
Los personajes (robots), los lugares, el mobiliario, el exterior y parte de los iconos de estado son propios de Life OS (`web/src/lifeos-arte/`, ADR-0026). Se dibujan por código, sin imágenes, con el estilo de Habblaud como referencia. Siguen siendo de Habblaud el esqueleto de las poses, los objetos en la mano, los disfraces y adornos de temporada, el contenido de las pantallas, algunos iconos y las utilidades de dibujo. Por eso se conservan su licencia y estos créditos.

### Tipografía
[Pixelify Sans](https://github.com/eifetx/Pixelify-Sans), de The Pixelify Sans Project Authors, con licencia SIL Open Font License 1.1 (paquete `@fontsource/pixelify-sans`).
