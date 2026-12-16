// Diagnóstico local. Solo el coordinador puede reservar con local.cjs next.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve('D:/Proyectos/La-Carta-Sellada');
const { run, nextTask, dayInMadrid } = require(path.join(root, 'tools/agents/local.cjs'));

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
  const used = journal?.budgetUsedSeconds ?? 0;
  return {
    fechaMadrid: day,
    pausa: state.paused,
    tareas: Object.fromEntries(['in-progress', 'review', 'blocked', 'merged'].map(status =>
      [status, Object.values(state.tasks).filter(t => t.status === status).length])),
    previsionLocalSinReserva: { accion: forecast.action, id: forecast.task?.id ?? null },
    investigacion: {
      estado: journal?.status ?? 'sin diario de hoy',
      segundosUsados: used,
      segundosDisponiblesHoy: state.paused || journal?.status === 'complete' ? 0 : Math.max(0, 600 - used),
      reanudadoDe: journal?.resumedFrom ?? null,
    },
    propuestasPendientes: ids,
  };
}

function readJson(file, fallback) {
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
  const configured = process.env.CARTA_AGENT_STATE_ROOT;
  if (configured && path.relative(root, path.resolve(configured)) !== '') {
    throw new Error('CARTA_AGENT_STATE_ROOT apunta a otra copia. Usa el coordinador.');
  }
  if (!fs.existsSync(path.join(root, '.agent-runtime/local-state.json'))) {
    throw new Error('Falta el estado del coordinador. No se creará una cola nueva.');
  }
  const state = run(['status'], root, root);
  const backlog = readJson('.github/agents/backlog.json');
  const journal = readJson(`.agent-runtime/research/${dayInMadrid(now)}.json`, null);
  const proposals = readJson('.agent-runtime/proposals.json', { proposals: [] });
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
