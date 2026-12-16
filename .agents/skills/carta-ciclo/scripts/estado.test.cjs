const test = require('node:test');
const assert = require('node:assert/strict');
const { summarize } = require('./estado.cjs');

const now = new Date('2026-12-15T23:10:00Z');
const day = '2026-12-16';
const backlog = [{ id: 'primera', priority: 1, dependsOn: [] }];
const pending = { proposals: [{ id: 'idea-local' }] };
const state = () => ({ version: 1, paused: false, starts: [], tasks: {} });
const diary = (seconds, status = 'in-progress') => ({
  date: day, status, budgetUsedSeconds: seconds, resumedFrom: '2026-12-15',
});
const check = (s, journal = null) => summarize(s, backlog, journal, pending, now);

test('prevé sin reservar y usa el día de Madrid', () => {
  const s = state();
  const result = check(s);
  assert.equal(result.fechaMadrid, day);
  assert.deepEqual(result.previsionLocalSinReserva, { accion: 'start', id: 'primera' });
  assert.deepEqual(s, state());
  assert.deepEqual(result.propuestasPendientes, ['idea-local']);
});

test('la pausa y el diario completo impiden abrir otro presupuesto', () => {
  const paused = check({ ...state(), paused: true }, diary(7));
  assert.equal(paused.previsionLocalSinReserva.accion, 'paused');
  assert.equal(paused.investigacion.segundosDisponiblesHoy, 0);
  assert.equal(check(state(), diary(262, 'complete')).investigacion.segundosDisponiblesHoy, 0);
});

test('la reanudación conserva consumo incluso al agotarse el tiempo', () => {
  const result = check(state(), diary(580));
  assert.equal(result.investigacion.segundosDisponiblesHoy, 20);
  assert.equal(result.investigacion.reanudadoDe, '2026-12-15');
  assert.equal(check(state(), diary(600)).investigacion.segundosDisponiblesHoy, 0);
});

test('una tarea interrumpida precede al límite diario', () => {
  const s = state();
  s.starts = [{ day, id: 'otra' }, { day, id: 'primera' }];
  assert.equal(check(s).previsionLocalSinReserva.accion, 'daily-limit');
  s.tasks.primera = { status: 'in-progress', attempts: 1 };
  assert.deepEqual(check(s).previsionLocalSinReserva, { accion: 'resume', id: 'primera' });
  assert.equal(s.starts.length, 2);
});

test('los datos incoherentes no se presentan como saldo nuevo', () => {
  assert.throws(() => check(state(), diary(-1)), /Diario/);
  assert.throws(() => check(state(), { ...diary(1), date: '2026-12-15' }), /Diario/);
  assert.throws(() => summarize(state(), backlog, null,
    { proposals: pending.proposals.concat(pending.proposals) }, now), /propuestas/);
});
