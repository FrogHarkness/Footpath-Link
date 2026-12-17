# Footpath Link

Esta integración no oficial de la comunidad **no está afiliada a Stryd ni cuenta con su aval o soporte**.

**Solo para un pod. Aún no se ha probado con Stryd Duo.**

[English](../README.md) · [日本語](ja.md) · [한국어](ko.md) · [Español](es.md) · [Français](fr.md) · [繁體中文](zh-Hant.md) · [简体中文](zh-Hans.md)

[Descargar para macOS](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) · [Compilar desde el código fuente](../README.md#build-from-source)

Footpath Link es una aplicación independiente para Mac que permite reproducir el movimiento del pie en 3D después de correr. El análisis local funciona sin cuenta.

**1.2** · [Contacto, fatiga y modelos de zapatillas](contact.md) · [14 modelos y 19 ajustes](shoes.md)

La versión 1.1 superpone nueve ciclos anónimos de élite. Los datos de cuatro atletas identificados se presentan en otra tabla. [Fuentes y método](comparison.md).

## Primeros pasos

1. Necesitas macOS 13 o posterior en un Mac con chip de Apple o Intel. Descomprime el ZIP y mueve la aplicación a Aplicaciones. Esta versión lleva una firma ad hoc y carece de notarización de Apple. Si macOS bloquea la apertura, puedes compilar el código fuente.
2. Elige Español en el menú superior derecho y pulsa **Probar ejemplo** para explorar la interfaz con datos simulados.
3. Después de la carrera, desconecta las demás conexiones Bluetooth y mueve tu pod cerca del Mac para activarlo. Introduce su ID ANT+ y pulsa **Leer historial**. Autoriza el acceso a Bluetooth. La aplicación identifica el pod por el número ANT+ y transfiere los datos por Bluetooth Low Energy. Solo puede recuperar las muestras que queden en el pod. No envía comandos de borrado.
4. Para leer una copia guardada, pulsa **Abrir .footdata**. **Archivos** abre la carpeta de originales. Los archivos `.partial` de transferencias interrumpidas no se pueden abrir.
5. Elige una franja horaria, arrastra la trayectoria para girarla o pulsa un punto de la gráfica de potencia para ver ese ciclo. Puedes exportar archivos CSV. **Guardar informe** crea un HTML interactivo con las muestras seleccionadas, las horas y los consejos generados. Revisa el contenido antes de compartirlo.

**Vincular CSV** requiere una sola carrera, con las columnas `UTC` (ISO 8601 con zona horaria) y `power_W` a intervalos de un segundo. Si la última fila incluye la distancia acumulada `distance_m`, se exige un mínimo de 1 km. La aplicación busca diferencias de reloj de hasta cinco minutos en ambos sentidos. La trayectoria estimada de un solo pod no permite comparar ambos pies.

## Consejos de técnica

Necesitas suficientes muestras a velocidades similares al principio y al final. Esta función está desactivada en el ejemplo. Elige una opción, pulsa **Ver estadísticas** y después **Generar consejos**. Confirma el envío.

- **[Codex CLI](https://developers.openai.com/codex/noninteractive/)** utiliza la sesión de ChatGPT que ya tienes en el Mac. Compruébala con `codex login status`.
- **[OpenAI API](https://developers.openai.com/api/docs/quickstart)** permite elegir un modelo disponible en tu cuenta. Introduce tu clave en el campo seguro de macOS en cada solicitud. La aplicación no guarda la clave.

El servicio elegido recibe instrucciones fijas y un resumen numérico sin trayectorias originales, fechas ni identificadores. Pueden aplicarse cargos o límites de uso. Los consejos son orientativos y se generan después de correr.

![Footpath Link · Demo](preview.png)
