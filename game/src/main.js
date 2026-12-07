// Tidewater Cup entry point: wires the match, input, sound and drawing together.

import { VIEW, PITCH } from './config.js';
import { createMatch, startMatch, updateMatch } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShotScene } from './shots.js';
import { draw } from './render.js';

const canvas = document.getElementById('pitch');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const match = createMatch(params.get('level') || 'pro');
const shotName = params.get('shot');
const frozen = shotName ? applyShotScene(match, shotName) : false;

const input = createInput(canvas);
const audio = createAudio();

const KICKOFF_BUTTON = { x: VIEW.width / 2 - 120, y: 356, w: 240, h: 52 };
const AGAIN_BUTTON = { x: VIEW.width / 2 - 120, y: 492, w: 240, h: 48 };
const LEVEL_BUTTONS = ['amateur', 'pro', 'legend'].map((key, i) => ({
  key,
  x: VIEW.width / 2 - 228 + i * 156,
  y: 424,
  w: 140,
  h: 36,
}));

function inside(point, rect) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function kickOff() {
  audio.unlock();
  startMatch(match);
  audio.whistle();
}

function handleClick(point) {
  if (!point) return;
  if (match.phase === 'title') {
    for (const button of LEVEL_BUTTONS) {
      if (inside(point, button)) {
        match.level = button.key;
        return;
      }
    }
    if (inside(point, KICKOFF_BUTTON)) kickOff();
    return;
  }
  if (match.phase === 'fulltime') {
    if (inside(point, AGAIN_BUTTON)) kickOff();
    return;
  }
  if (match.phase === 'play') {
    if (point.x >= PITCH.left && point.x <= PITCH.right && point.y >= PITCH.top && point.y <= PITCH.bottom) {
      match.runTarget = { x: point.x, y: point.y };
    }
  }
}

function playEvents(events) {
  for (const event of events) {
    if (event === 'pass') audio.kick();
    else if (event === 'shot') audio.shot();
    else if (event === 'tackle') audio.tackle();
    else if (event === 'save') audio.save();
    else if (event === 'goal') {
      const last = match.scorers[match.scorers.length - 1];
      audio.goal(last && last.team === 0);
      audio.whistle();
    } else if (event === 'fulltime') audio.whistle(true);
  }
}

let previous = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  const frameInput = input.consumeFrame();

  if (frameInput.click) handleClick(frameInput.click);
  if (match.phase === 'title' && frameInput.confirmPressed) kickOff();
  if (match.phase === 'fulltime' && (frameInput.restartPressed || frameInput.confirmPressed)) kickOff();
  if (frameInput.pausePressed) {
    if (match.phase === 'play') match.phase = 'paused';
    else if (match.phase === 'paused') match.phase = 'play';
  }

  if (!frozen) {
    const events = updateMatch(match, frameInput, dt);
    playEvents(events);
  }
  draw(ctx, match);
  requestAnimationFrame(frame);
}

draw(ctx, match);
requestAnimationFrame(frame);
