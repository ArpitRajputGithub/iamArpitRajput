'use client';

import { useSyncExternalStore } from 'react';
import { pages } from './site';
import { readJSON, writeJSON } from './storage';

// The hidden things a visitor can find. Each game calls unlock('<id>'); nothing else needs to change
// to add a new easter egg. Progress is kept in this browser only (localStorage) and never sent anywhere.
export const SECRETS = [
    { id: 'caught', label: 'Caught me', hint: 'The photo up top is quicker than it looks.' },
    { id: 'stack', label: 'Stack whisperer', hint: 'Install the right packages in the skills tree.' },
    { id: 'terminal', label: 'Root access', hint: 'Type > in the search.' },
    { id: 'sudo', label: 'sudo', hint: 'Ask the terminal nicely. Or not nicely.' },
    { id: 'oncall', label: 'On-call hero', hint: 'The status in the footer is clickable.' },
    { id: 'bookworm', label: 'Bookworm', hint: 'Pull every book off the shelf.' },
    { id: 'explorer', label: 'Explorer', hint: 'Open every page in the Explore list.' },
];

const FOUND_KEY = 'secrets';
const VISITED_KEY = 'visited';
const PAGE_PATHS = pages.map((p) => p.href);
const EMPTY = [];
const listeners = new Set();
const unlockListeners = new Set();
let found = EMPTY;
let loaded = false;
const visitedThisVisit = new Set(); // so Explorer still works when storage is blocked

function load() {
    if (loaded || typeof window === 'undefined') return;
    loaded = true;
    found = readJSON(FOUND_KEY, []).filter((id) => SECRETS.some((s) => s.id === id));
}

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

// The found secret ids, read once (e.g. by a terminal command)
export function getFound() {
    load();
    return found;
}

// The found secret ids; re-renders when one is unlocked
export function useSecrets() {
    return useSyncExternalStore(subscribe, getFound, () => EMPTY);
}

export function unlock(id) {
    load();
    if (found.includes(id) || !SECRETS.some((s) => s.id === id)) return;
    found = [...found, id];
    writeJSON(FOUND_KEY, found);
    listeners.forEach((listener) => listener());
    unlockListeners.forEach((listener) => listener(id, found.length));
}

// Called with (secret id, how many are found now) whenever a new one is found (used for the toasts)
export function onUnlock(listener) {
    unlockListeners.add(listener);
    return () => unlockListeners.delete(listener);
}

export const PAGE_COUNT = PAGE_PATHS.length;

// Explorer: unlocked once every sub-page has been opened at least once. Returns how many have been opened.
export function recordVisit(path) {
    if (PAGE_PATHS.includes(path)) visitedThisVisit.add(path);
    const visited = [...new Set([...readJSON(VISITED_KEY, []), ...visitedThisVisit])].filter((p) => PAGE_PATHS.includes(p));
    writeJSON(VISITED_KEY, visited);
    if (visited.length === PAGE_COUNT) unlock('explorer');
    return visited.length;
}
