# Sué móvil

En Today, la espiral muestra los 28 días que comienzan con la fecha actual. En Journal, la misma forma recorre los 28 días que terminan en la fecha elegida. Los números corresponden al calendario de Sué. Cada vuelta representa una semana.

<p>
<img src="hoy.webp" width="30%" alt="Today y la espiral de 28 días" />
<img src="llama.webp" width="30%" alt="Registro de la mañana" />
<img src="noche.webp" width="30%" alt="Curva de ánimo trazada a mano" />
</p>
<p>
<img src="taller.webp" width="30%" alt="Elegir una intención y duración" />
<img src="coro.webp" width="30%" alt="Tocadiscos con las pistas locales" />
<img src="cuaderno.webp" width="30%" alt="El cuaderno recorre días pasados" />
</p>

Capturas de la interfaz exportada, con datos ficticios. Las capturas muestran el prototipo anterior en español. La interfaz actual usa inglés como idioma principal.

## Arrancar sin credenciales

Usa Node 22 o posterior. Desde la raíz ejecuta `npm ci` y `npm run cap:sync`. La exportación estática de Next y los archivos de audio se copian a ambos proyectos. Repite la sincronización al cambiar el código web. El script de compilación aparta las rutas de servidor durante la exportación. Evita ejecutar otra compilación en paralelo sobre la misma carpeta.

### iOS

En macOS, `npx cap open ios` abre el proyecto en Xcode. Selecciona el esquema **App** y un simulador de iPhone. También se puede compilar para simulador con el siguiente comando.

```sh
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

El identificador existente es `app.pineros.sue`. Para la distribución falta configurar firma y revisar la declaración de privacidad con todos los componentes finales. El editor de eventos usa EventKit UI en iOS 17 o posterior. En versiones anteriores queda disponible la agenda de Sué. Se comparte únicamente el título y la hora del evento que la persona elige abrir en Calendario. No se lee la agenda del sistema. Al salir de la app se cubre la ventana. Hay que confirmar en dispositivo el comportamiento con el selector de fotos, una llamada, audífonos y el bloqueo de pantalla.

### Android

Abre `npx cap open android` o ejecuta `cd android && ./gradlew :app:assembleDebug` con JDK 21 y Android SDK 36. El APK de desarrollo queda en `android/app/build/outputs/apk/debug/`. Se usa la actividad del calendario del teléfono para confirmar eventos. Volver cierra primero la hoja activa y la aplicación desactiva la copia automática de Android. Verifica el selector de archivos y el comportamiento de audio en un dispositivo físico.

## Comprobar los recorridos

```sh
npm run test:calendar
npm run test:studio
npm run lint
npm run build
npm run cap:sync
npx playwright install chromium webkit
npm run test:mobile
```

Las pruebas de interfaz leen directamente los archivos de `out/` y comprueban que las solicitudes HTTP del recorrido se queden en el origen local. WebKit de escritorio con tamaño de teléfono permite revisar la interfaz. La cámara, las interrupciones de audio y los puentes de Capacitor requieren otra prueba en hardware.

1. Abrir Today en modo avión. Pulsar la fecha exterior, avanzar un día, volver y abrir el centro. Probar el día especial de fin de año.
2. Registrar la mañana al 0 %, guardar una nota ficticia y una imagen. Cerrar y abrir. Elegir Evening, ajustar otra llama y dibujar un trazo con huecos. Deshacer, corregir en sentido inverso y guardar.
3. Ver las dos lecturas en Journal. Abrir un día anterior. Comprobar que los huecos se conserven y probar los tres controles alternativos.
4. En Workshop, comenzar un bloque, pausar, reabrir, continuar y terminar con una pista. Reabrir el proyecto y comprobar que aparece la pista. Cambiar el tono desde el menú de privacidad.
5. En Vibes, iniciar, cambiar de pieza, programar el apagado y navegar por Today. Probar las interrupciones del sistema y la reanudación. El temporizador web puede retrasarse mientras el sistema suspende el proceso.
6. Exportar desde Journal con una contraseña ficticia larga. Probar restauración con contraseña errónea, luego correcta. Verificar otro dispositivo. Borrar la página y comprobar la agenda.
7. Probar VoiceOver, TalkBack, modo oscuro, movimiento reducido, letra grande y espacio insuficiente. Usar datos sintéticos hasta completar estas pruebas.

## Datos y recomendaciones

- La agenda anterior permanece en localStorage. Su copia JSON sigue siendo independiente del cuaderno. En web, el conector CalDAV manual conserva la credencial solo en memoria si se elige mantener la sesión. La versión móvil oculta el formulario CalDAV.
- El cuaderno usa IndexedDB y Web Crypto. Una llave AES-GCM no exportable se guarda en el mismo origen que los registros cifrados. Las fotos se recodifican en JPEG con lado máximo de 1600 píxeles, separadas del libro. Una revisión evita que dos ventanas se sobrescriban silenciosamente.
- Quien pueda abrir la app puede leer el diario. Falta validar bloqueo adicional y políticas de copia del sistema. Un borrado del almacenamiento puede eliminar el cuaderno. La exportación .sue se cifra con otra llave derivada de la contraseña mediante PBKDF2. Se reconstruye completa en memoria, así que conviene probar el límite de tamaño de las bibliotecas con muchas fotos. Restaurar reemplaza el cuaderno y el taller tras confirmación.
- El primer tiempo sugerido depende de la intención y la llama más reciente de las últimas cuatro horas. La personalización cuenta bloques de duración idéntica que llegaron al 90 % y recibieron «It helped», en las últimas 28 páginas registradas con llama comparable. Tres coincidencias permiten cambiar la sugerencia. Las reuniones por sí solas no rebajan la energía. La persona elige siempre la duración.
- En Workshop, **Local model** admite opcionalmente un archivo GGUF de instrucciones de hasta 384 MiB, elegido por la persona. La integración usa llama.cpp mediante wllama y WebAssembly dentro de la vista web, con una hebra de CPU. La app incluye el runtime, sin pesos ni descargas automáticas. El archivo elegido queda en memoria durante la sesión. Los pesos se cargan para esa consulta y se liberan al terminar. Solo se envían al modelo tres frases fijas, la intención, los minutos y la voz. La respuesta debe elegir un índice válido. Si falla siguen disponibles las reglas locales. No se garantiza compatibilidad con todas las arquitecturas.
- Para repetir la prueba de inferencia con un archivo local de confianza, elegir SmolLM2-135M-Instruct Q4_K_M, intención Create, voz Warm y 15 minutos. Pulsar «Choose an idea» y comprobar que el resultado corresponde a una de las tres frases de `src/lib/studio/voice.ts`. El modelo de prueba queda fuera de Git.
- WHOOP, HealthKit, publicidad, pagos, analítica, sincronización del diario y transferencia de datos a Chiè quedan fuera de esta versión.
