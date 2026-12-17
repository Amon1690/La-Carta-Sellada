# Cómo trabaja el equipo de La Carta Sellada

La tarea horaria de la app invoca [carta-ciclo](../.agents/skills/carta-ciclo/SKILL.md)
en este chat. Un único coordinador conserva el avance. Solo activa los perfiles
que necesita en cada etapa. El ordenador y la app deben estar en marcha.

| Cuándo | Responsable | Entrega |
| --- | --- | --- |
| Primer ciclo disponible del día | [Investigación](../.codex/agents/investigacion_vtt.toml) | Comparación con el VTT real, fuentes y propuesta si procede |
| Hay una tarea autorizada o interrumpida | [Desarrollo](../.codex/agents/desarrollo.toml) | Cambio acotado y prueba de regresión |
| Termina el cambio | [Verificación](../.codex/agents/verificacion.toml) | Resultado reproducible de cada prueba y comprobación visual cuando corresponda |
| Se conoce el resultado de las pruebas | [Revisión independiente](../.codex/agents/revision.toml) | Aprobación o hallazgos del mismo cambio |
| Hay que priorizar una idea o integrar una rama | Persona responsable del proyecto | Decisión explícita |

Las reglas de [operación](local-agent-runbook.md), [investigación](research-workflow.md)
y [pruebas](../AGENTS.md) siguen vigentes. Las propuestas requieren una decisión humana
y su incorporación a la cola mediante el procedimiento del proyecto. El equipo no genera
tareas para llenar huecos.

## Consultar sin reservar

En la copia que contiene la skill, pide `$carta-ciclo en modo diagnóstico`.
Desde su raíz también puedes consultar la previsión local y probar el diagnóstico.

```powershell
node .agents/skills/carta-ciclo/scripts/estado.cjs
node --test .agents/skills/carta-ciclo/scripts/estado.test.cjs
```

La previsión aplica el selector a una copia en memoria. No comprueba Internet ni concede
autorización. `agents:next` sí puede reservar trabajo. Para pausar, consultar o reanudar,
usa [el script absoluto del coordinador](agents-workflow.md#pausar-y-reanudar) desde cualquier
copia. Evita exportar `CARTA_AGENT_STATE_ROOT` al proceso de pruebas.

El diagnóstico muestra por separado los segundos guardados y el consumo que incluye el
tramo activo. Una pausa o un informe completo dejan el saldo disponible a cero. La suite
`npm run test:workflow` incluye el diagnóstico y comprueba la pausa en un repositorio temporal.

## Dónde vive cada cosa

- Git conserva la skill, los perfiles y el procedimiento. La app conserva el horario y el chat.
- El único estado operativo está en `D:\Proyectos\La-Carta-Sellada\.agent-runtime`.
  Conserva `local-state.json`, `task.json`, diarios, propuestas, borradores, checkpoints y evidencia.
  Un clon recupera las reglas. Para reanudar hace falta el estado privado de la máquina original.
- Los registros históricos archivados tienen un inventario local de recuperación.
  Las nuevas pruebas usan perfiles temporales sintéticos. Guarda solo evidencia relevante en
  `.agent-runtime/evidence/ID/SHA-o-etapa/`. Evita archivos sueltos por cada hora sin cambios.
- La antigua descripción del equipo en `development-team.json` es histórica. Su agenda pendiente
  puede orientar la siguiente comparación si sigue abierta. Los permisos proceden del usuario y
  las instrucciones vigentes. No copies el historial ni los perfiles al repositorio.

## Reproducir la programación

Usa la única tarea **Investigación y mejora local · La Carta Sellada**, con frecuencia horaria
y destino en este chat. Al actualizar la configuración del equipo, revisa y prueba primero el
cambio. Sustituye `REVISION_VALIDADA` en la plantilla por el SHA completo del commit revisado.
Comprueba que el coordinador lee la skill y los cuatro perfiles con `git show`. Conserva la
referencia local mientras la tarea dependa de ella. Vuelve a leer la tarea guardada y comprueba
que las tres referencias de la plantilla usan ese mismo SHA. Esta revisión fija solo las instrucciones
del equipo. La base de desarrollo sigue siendo `origin/main` actualizada y verificada en cada ciclo.

```text
En este chat, ejecuta $carta-ciclo en modo ciclo para La Carta Sellada. Confirma primero con la herramienta de uso la suscripción y la cuota incluida de la app. Sin confirmación, cuota o con pausa, conserva el estado y espera. No uses claves, pagos, créditos extra ni reinicios de cuota. No cambies la autenticación ni automatices el inicio de sesión.

Usa el coordinador D:\Proyectos\La-Carta-Sellada y la revisión local REVISION_VALIDADA. Lee desde ese directorio la skill con git show REVISION_VALIDADA:.agents/skills/carta-ciclo/SKILL.md y cada perfil necesario con git show REVISION_VALIDADA:.codex/agents/NOMBRE.toml. Aplica solo esa revisión del equipo. Si no está disponible, conserva el trabajo y comunica el bloqueo nuevo. Mantén el único estado y el script local.cjs del coordinador, incluso desde otras copias.

Respeta las autorizaciones y condiciones de GitHub del runbook y de la fase daily-research-v1. Comparte 600 segundos diarios de Madrid entre investigación y coordinación del estudio. Reanuda antes de iniciar, máximo una tarea por ejecución y dos nuevas al día. Exige pruebas y revisión independiente antes de entregar. No amplíes la cola, permisos, dependencias o infraestructura, no habilites jugadores, no escribas en main, no fusiones ni publiques versiones.
```

Antes de activar el horario en una máquina recuperada, restaura el estado del coordinador y
comprueba el diagnóstico. Si la revisión deja de estar disponible, pausa y recupera la referencia
revisada. Para volver a una configuración previa conserva el mismo horario y selecciona su revisión.
Consulta la documentación de [skills](https://developers.openai.com/codex/skills/),
[perfiles de proyecto](https://developers.openai.com/codex/subagents/) y
[tareas programadas](https://developers.openai.com/codex/app/automations/).
