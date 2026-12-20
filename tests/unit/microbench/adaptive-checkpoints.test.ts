import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runAdaptiveSampling as run } from '../../../open-sse/services/microbench/adaptive.ts';
const config = { initialSamples: 3, maxAdditionalSamples: 7, confidence: .95, stopWidth: .05 };
test('adaptive checkpoints cap observed samples', () => { assert.equal(run('m', [1,0,1,0,1,0,1,0,1,0,1], config).samplesTaken, 10); });
test('adaptive checkpoints consume available observations', () => { assert.equal(run('m', [1,0,1,0,1], config).samplesTaken, 5); });
test('adaptive checkpoints report insufficient evidence', () => { assert.equal(run('m', [1], config).uncertainty, 1); });
test('adaptive checkpoints stop at initial checkpoint', () => { assert.equal(run('m', [1,1,1,0], {...config, stopWidth: 1}).samplesTaken, 3); });
