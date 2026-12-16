// Diagnóstico local. Solo el coordinador puede reservar con local.cjs next.
const fs = require('node:fs');
const path = require('node:path');
const { coordinatorRoot, run, nextTask, dayInMadrid } = require('../../../../tools/agents/local.cjs');

const DAILY_SECONDS = 600;

function researchTime(journal, now, paused) {
  const saved = journal?.budgetUsedSeconds ?? 0;
  if (paused || journal?.status === 'complete' || saved >= DAILY_SECONDS) {
    return { segundosUsados: saved, segundosDisponiblesHoy: 0 };
  }

  if (!journal) return { segundosUsados: 0, segundosDisponiblesHoy: DAILY_SECONDS };

  // Los diarios anteriores solo permiten deducir el inicio del primer tramo.
  // Un checkpoint, una pausa o un corte no demuestran actividad posterior.
  const first = journal.activeSince === undefined && !journal.interruption && !saved && !journal.checkpointAt;
  const since = first ? journal.startedAt : journal.activeSince;
  let elapsed = 0;
  if (first || since != null) {
    const start = new Date(since);
    if (typeof since !== 'string' || !/T.+(?:Z|[+-]\d\d:\d\d)$/.test(since) ||
        !Number.isFinite(start.getTime()) || start > now || dayInMadrid(start) !== journal.date ||
        (journal.checkpointAt && !(start >= new Date(journal.checkpointAt)))) {
      throw new Error('Diario de hoy incoherente. Revisa el inicio del tramo activo.');
    }
    elapsed = Math.ceil((now - start) / 1000);
  }
  const used = Math.min(DAILY_SECONDS, saved + elapsed);
  return { segundosUsados: used, segundosDisponiblesHoy: DAILY_SECONDS - used };
}

function summarize(state, backlog, journal, proposals, now) {
  const day = dayInMadrid(now);
  if (journal !== null && (journal.date !== day ||
      !['in-progress', 'complete'].includes(journal.status) ||
      !Number.isInteger(journal.budgetUsedSeconds) || journal.budgetUsedSeconds < 0)) {
    throw new Error('Diario de hoy incoherente. Conservar y revisar antes de continuar.');
  }
  const ids = proposals.proposals.map(p => p.id);
  if (ids.length > 3 || new Set(ids).size !== ids.length ||
      ids.some(id => typeof id !== 'string' || !/^[a-z][a-z0-9-]{2,60}$/.test(id))) {
    throw new Error('Revisar las propuestas antes de continuar.');
  }
  // nextTask modifica su argumento. No ejecutar el comando next ni persistir la copia.
  const forecast = nextTask(structuredClone(state), backlog, now);
  return {
    fechaMadrid: day,
    pausa: state.paused,
    tareas: Object.fromEntries(['in-progress', 'review', 'blocked', 'merged'].map(status =>
      [status, Object.values(state.tasks).filter(t => t.status === status).length])),
    previsionLocalSinReserva: { accion: forecast.action, id: forecast.task?.id ?? null },
    investigacion: {
      estado: journal?.status ?? 'sin diario de hoy',
      segundosGuardados: journal?.budgetUsedSeconds ?? 0,
      ...researchTime(journal, now, state.paused),
      reanudadoDe: journal?.resumedFrom ?? null,
    },
    propuestasPendientes: ids,
  };
}

function readJson(root, file, fallback) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8').replace(/^\uFEFF/, ''));
    if (data === null) throw new Error('Contenido nulo');
    return data;
  } catch (error) {
    if (error.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw new Error('No se pudo leer ' + file + '. Conserva el archivo y revisa el estado.');
  }
}

function report(now = new Date()) {
  const root = coordinatorRoot();
  const state = run(['status'], root, root);
  const backlog = readJson(root, '.github/agents/backlog.json');
  const journal = readJson(root, `.agent-runtime/research/${dayInMadrid(now)}.json`, null);
  const proposals = readJson(root, '.agent-runtime/proposals.json', { proposals: [] });
  return summarize(state, backlog, journal, proposals, now);
}

if (require.main === module) {
  try {
    console.log(JSON.stringify(report(), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { summarize };
