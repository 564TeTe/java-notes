const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../workspace-timer.js'), 'utf8');
const storageKey = 'workspace-study-timer-v1';
const initialTime = 1_800_000_000_000;

function createClock(startTime) {
    let now = startTime;
    let nextId = 0;
    const timers = new Map();
    function schedule(callback, delay, repeats) {
        const id = ++nextId;
        timers.set(id, { callback, delay, deadline: now + delay, repeats });
        return id;
    }
    return {
        now: () => now,
        setTimeout: (callback, delay) => schedule(callback, delay, false),
        setInterval: (callback, delay) => schedule(callback, delay, true),
        clear: id => timers.delete(id),
        advance(ms) {
            now += ms;
            // A background tab can miss several ticks before one callback runs.
            for (const [id, timer] of [...timers]) {
                if (!timers.has(id) || timer.deadline > now) continue;
                if (timer.repeats) timer.deadline = now + timer.delay;
                else timers.delete(id);
                timer.callback();
            }
        }
    };
}

function setup({ store = new Map(), now = initialTime } = {}) {
    const clock = createClock(now);
    const notices = [];

    function eventTarget() {
        const listeners = new Map();
        return {
            addEventListener(name, listener) {
                const callbacks = listeners.get(name) || [];
                callbacks.push(listener);
                listeners.set(name, callbacks);
            },
            dispatch(name, fields) {
                const event = {
                    target: this,
                    defaultPrevented: false,
                    preventDefault() { this.defaultPrevented = true; },
                    ...fields
                };
                for (const listener of listeners.get(name) || []) listener(event);
                return event;
            }
        };
    }

    function element(children = {}) {
        const attributes = new Map();
        return {
            ...eventTarget(),
            dataset: {},
            textContent: '',
            value: '',
            disabled: false,
            querySelector: selector => children[selector] || null,
            setAttribute: (name, value) => attributes.set(name, String(value)),
            getAttribute: name => attributes.get(name) ?? null,
            focus() {},
            reportValidity() {}
        };
    }

    const toolbars = Array.from({ length: 2 }, () => ({
        '[data-timer-controls]': element(),
        '[data-timer-open]': element(),
        '[data-timer-readout]': element(),
        '[data-timer-toggle]': element(),
        '[data-timer-action-label]': element()
    }));
    const minutes = element();
    const submit = element();
    const form = element();
    const reset = element();
    const dialogTime = element();
    const dialog = Object.assign(element({
        '[data-timer-reset]': reset,
        '[data-timer-close]': element(),
        '[data-timer-dialog-time]': dialogTime,
        '[data-timer-status]': element()
    }), {
        open: false,
        showModal() { this.open = true; },
        close() { this.open = false; this.dispatch('close'); }
    });
    const ids = { studyTimerDialog: dialog, studyTimerForm: form, studyTimerMinutes: minutes, studyTimerSubmit: submit };
    const document = {
        ...eventTarget(),
        visibilityState: 'visible',
        getElementById: id => ids[id] || null,
        querySelectorAll: selector => toolbars.map(toolbar => toolbar[selector]).filter(Boolean)
    };
    const context = {
        ...eventTarget(),
        document,
        Date: class extends Date { static now() { return clock.now(); } },
        setTimeout: clock.setTimeout,
        clearTimeout: clock.clear,
        setInterval: clock.setInterval,
        clearInterval: clock.clear,
        toast: message => notices.push(message),
        localStorage: {
            getItem: key => store.get(key) ?? null,
            setItem: (key, value) => store.set(key, String(value)),
            removeItem: key => store.delete(key)
        }
    };
    context.window = context;
    vm.runInNewContext(script, context);
    context.WorkspaceTimer.init();

    return {
        store,
        clock,
        notices,
        open: () => toolbars[0]['[data-timer-open]'].dispatch('click'),
        submit(value) {
            minutes.value = value;
            assert.ok(form.dispatch('submit').defaultPrevented);
        },
        toggle: (index = 0) => toolbars[index]['[data-timer-toggle]'].dispatch('click'),
        reset: () => reset.dispatch('click'),
        changeVisibility(state) {
            document.visibilityState = state;
            document.dispatch('visibilitychange');
        },
        receiveStorage: () => context.dispatch('storage', { key: storageKey }),
        states: () => toolbars.map(toolbar => toolbar['[data-timer-controls]'].dataset.state),
        openerLabels: () => toolbars.map(toolbar => toolbar['[data-timer-open]'].getAttribute('aria-label')),
        readouts: () => [...toolbars.map(toolbar => toolbar['[data-timer-readout]'].textContent), dialogTime.textContent]
    };
}

function assertRendered(timer, state, text) {
    assert.deepEqual(timer.states(), [state, state]);
    assert.deepEqual(timer.readouts(), [text, text, text]);
    for (const label of timer.openerLabels()) assert.ok(label.includes(text));
}

test('a custom countdown uses elapsed time, pauses across either toolbar, resumes, and resets', () => {
    const timer = setup();
    timer.open();
    timer.submit('2');
    assertRendered(timer, 'running', '02:00');

    timer.clock.advance(12_000);
    assertRendered(timer, 'running', '01:48');
    timer.toggle(1);
    timer.clock.advance(90_000);
    assertRendered(timer, 'paused', '01:48');

    timer.toggle();
    timer.clock.advance(18_000);
    assertRendered(timer, 'running', '01:30');
    timer.open();
    timer.reset();
    timer.clock.advance(300_000);
    assertRendered(timer, 'idle', '02:00');
});

test('a delayed timer callback finishes at zero and stays there', () => {
    const timer = setup();
    timer.open();
    timer.submit('1');
    timer.clock.advance(65_000);
    assertRendered(timer, 'done', '00:00');
    timer.clock.advance(60_000);
    assertRendered(timer, 'done', '00:00');
    assert.deepEqual(timer.notices, ['倒计时结束']);
});

test('a background tab catches up on visibility and receives another window’s completion', () => {
    const foreground = setup();
    const background = setup({ store: foreground.store });
    foreground.open();
    foreground.submit('1');
    background.receiveStorage();
    assertRendered(background, 'running', '01:00');

    background.changeVisibility('hidden');
    foreground.clock.advance(65_000);
    background.clock.advance(65_000);
    assertRendered(foreground, 'done', '00:00');
    assert.deepEqual(background.notices, []);

    background.changeVisibility('visible');
    assertRendered(background, 'done', '00:00');
    assert.deepEqual(background.notices, []);
});

test('fresh windows restore a running deadline, a paused remainder and an elapsed deadline', () => {
    const original = setup();
    original.open();
    original.submit('2');

    const running = setup({ store: original.store, now: initialTime + 20_000 });
    assertRendered(running, 'running', '01:40');
    running.toggle();
    const paused = setup({ store: running.store, now: initialTime + 70_000 });
    assertRendered(paused, 'paused', '01:40');

    paused.toggle();
    const expired = setup({ store: paused.store, now: initialTime + 171_000 });
    assertRendered(expired, 'done', '00:00');
});

test('invalid durations cannot start a timer and valid input still works afterward', () => {
    const timer = setup();
    timer.open();
    for (const value of ['', '-1', '0', '1.5', '181', 'invalid']) {
        timer.submit(value);
        assertRendered(timer, 'idle', '25:00');
    }
    timer.submit('180');
    assertRendered(timer, 'running', '180:00');
});

test('malformed and invalid stored timer data fall back to a usable initial timer', () => {
    const invalidStates = [
        '{not JSON',
        JSON.stringify({ state: 'unknown', minutes: 25, remainingMs: 1_500_000, endAt: 0 }),
        JSON.stringify({ state: 'running', minutes: 0, remainingMs: -1, endAt: initialTime + 3000 })
    ];
    for (const value of invalidStates) {
        const timer = setup({ store: new Map([[storageKey, value]]) });
        assertRendered(timer, 'idle', '25:00');
        timer.open();
        timer.submit('2');
        assertRendered(timer, 'running', '02:00');
    }
});
