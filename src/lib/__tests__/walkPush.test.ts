import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { futureWalkCues } from '@/lib/walkPush';
import type { WalkPart } from '@/store/types';

const part = (minutes: number): WalkPart => ({
  id: `p-${minutes}`,
  minutes,
  incline: 0,
  speedMph: 3,
});

it('sends only the rows that are still ahead', () => {
  const startedAt = 1_000_000;
  const cues = futureWalkCues([part(10), part(5)], startedAt, startedAt);
  expect(cues.map((cue) => cue.tag)).toEqual(['gram-walk-1', 'gram-walk-2']);
  expect(cues[0].at).toBe(startedAt + 10 * 60 * 1000);
  expect(cues[1].body).toContain('stop the treadmill');
});

it('tells the iPhone the banner outright, so a frozen app can still show the next row', () => {
  const message = readFileSync(resolve(__dirname, '../../../netlify/functions/pushMessage.mjs'), 'utf8');
  const send = readFileSync(resolve(__dirname, '../../../netlify/functions/pushSend.mjs'), 'utf8');
  expect(message).toContain('web_push: 8030');
  expect(message).toContain('navigate');
  expect(message).not.toMatch(/tag:/);
  expect(send).not.toMatch(/Topic:/);
  const worker = readFileSync(resolve(__dirname, '../../../public/sw.js'), 'utf8');
  const pushHandler = worker.slice(worker.indexOf("addEventListener('push'"));
  expect(pushHandler).toContain('showNotification');
  expect(pushHandler).not.toContain('if (declarative && apple) return');
});

it('drops a row whose minute has already passed', () => {
  const startedAt = 1_000_000;
  const now = startedAt + 10 * 60 * 1000;
  const cues = futureWalkCues([part(10), part(5)], startedAt, now);
  expect(cues.map((cue) => cue.tag)).toEqual(['gram-walk-2']);
});
