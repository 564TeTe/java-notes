window.WorkspaceTimer = (() => {
    const storageKey = 'workspace-study-timer-v1';
    const minute = 60000;
    const actionLabels = {idle: '开始', running: '暂停', paused: '继续', done: '重新开始'};
    const statusLabels = {idle: '准备开始', running: '计时中', paused: '已暂停', done: '计时结束'};
    let timer = idle(25);
    let storageAvailable = true;
    let interval = null;
    let finishing = false;
    let ui;

    function idle(minutes) {
        return {state: 'idle', minutes, remainingMs: minutes * minute, endAt: 0};
    }

    function validMinutes(value) {
        return Number.isInteger(value) && value >= 1 && value <= 180;
    }

    function readStored() {
        if (!storageAvailable) return timer;
        let raw;
        try {
            raw = window.localStorage.getItem(storageKey);
        } catch {
            storageAvailable = false;
            return timer;
        }
        try {
            const saved = JSON.parse(raw);
            if (!saved || !validMinutes(saved.minutes)) return idle(25);
            const preset = idle(saved.minutes);
            if (saved.state === 'idle') return preset;
            if (saved.state === 'done') return {...preset, state: 'done', remainingMs: 0};
            if (saved.state === 'running' && Number.isSafeInteger(saved.endAt) && saved.endAt > 0 &&
                saved.endAt <= Date.now() + preset.remainingMs + minute) {
                return {...preset, state: 'running', endAt: saved.endAt};
            }
            if (saved.state === 'paused' && Number.isSafeInteger(saved.remainingMs) &&
                saved.remainingMs > 0 && saved.remainingMs <= preset.remainingMs) {
                return {...preset, state: 'paused', remainingMs: saved.remainingMs};
            }
        } catch {
            // Treat a malformed record like a new timer.
        }
        return idle(25);
    }

    function getSnapshot() {
        const remainingMs = timer.state === 'running'
            ? Math.max(0, Math.min(timer.minutes * minute, timer.endAt - Date.now()))
            : timer.remainingMs;
        return {...timer, remainingMs};
    }

    function save(next) {
        timer = next;
        if (storageAvailable) {
            try {
                window.localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                storageAvailable = false;
            }
        }
        render();
    }

    function showTime() {
        const seconds = Math.ceil(getSnapshot().remainingMs / 1000);
        const digits = value => String(value).padStart(2, '0');
        const text = digits(Math.floor(seconds / 60)) + ':' + digits(seconds % 60);
        for (const node of ui.readouts) {
            if (node.textContent !== text) node.textContent = text;
        }
        const label = '设置刷题倒计时，剩余 ' + text;
        for (const button of ui.openers) {
            if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
        }
    }

    function render() {
        showTime();
        const action = actionLabels[timer.state];
        for (const group of ui.controls) group.dataset.state = timer.state;
        for (const node of ui.actionLabels) node.textContent = action;
        for (const button of ui.toggles) {
            button.setAttribute('aria-label', action + '倒计时');
            button.title = action + '倒计时';
        }
        ui.submit.textContent = action;
        ui.status.textContent = statusLabels[timer.state];
        ui.minutes.disabled = timer.state === 'paused' || timer.state === 'running';
        ui.minutes.value = String(timer.minutes);
        updateInterval();
    }

    function updateInterval() {
        const active = timer.state === 'running' && document.visibilityState !== 'hidden';
        if (active && interval === null) interval = window.setInterval(tick, 250);
        if (!active && interval !== null) {
            window.clearInterval(interval);
            interval = null;
        }
    }

    function finish() {
        if (document.visibilityState === 'hidden') return;
        // Another tab may have completed, paused or restarted this run.
        timer = readStored();
        if (timer.state === 'running' && getSnapshot().remainingMs === 0) {
            save({...idle(timer.minutes), state: 'done', remainingMs: 0});
            window.toast?.('倒计时结束');
        } else {
            render();
        }
    }

    function tick() {
        showTime();
        if (timer.state !== 'running' || getSnapshot().remainingMs > 0 || finishing ||
            document.visibilityState === 'hidden') return;
        // Serialize completion across visible tabs where Web Locks are available.
        const locks = window.navigator?.locks;
        if (storageAvailable && locks?.request) {
            finishing = true;
            locks.request(storageKey, finish).catch(finish).finally(() => { finishing = false; });
        } else {
            finish();
        }
    }

    function synchronize() {
        const saved = readStored();
        if (saved.state !== timer.state || saved.minutes !== timer.minutes ||
            saved.endAt !== timer.endAt || (saved.state === 'paused' && saved.remainingMs !== timer.remainingMs)) {
            timer = saved;
            render();
        } else {
            updateInterval();
        }
        tick();
    }

    function selectedMinutes() {
        const value = Number(ui.minutes.value);
        if (validMinutes(value)) return value;
        ui.minutes.reportValidity();
        ui.minutes.focus();
        return null;
    }

    function toggle(fromForm) {
        const wasRunning = timer.state === 'running';
        synchronize();
        if (wasRunning && timer.state === 'done') return;
        if (timer.state === 'running') {
            const {remainingMs} = getSnapshot();
            if (remainingMs > 0) save({...timer, state: 'paused', endAt: 0, remainingMs});
            return;
        }
        const minutes = fromForm && timer.state !== 'paused' ? selectedMinutes() : timer.minutes;
        if (minutes === null) return;
        const remainingMs = timer.state === 'paused' ? timer.remainingMs : minutes * minute;
        save({state: 'running', minutes, remainingMs, endAt: Date.now() + remainingMs});
    }

    function init() {
        if (ui) return;
        const dialog = document.getElementById('studyTimerDialog');
        if (!dialog) return;
        ui = {
            minutes: document.getElementById('studyTimerMinutes'),
            submit: document.getElementById('studyTimerSubmit'),
            status: dialog.querySelector('[data-timer-status]'),
            controls: document.querySelectorAll('[data-timer-controls]'),
            readouts: [...document.querySelectorAll('[data-timer-readout]'), dialog.querySelector('[data-timer-dialog-time]')],
            actionLabels: document.querySelectorAll('[data-timer-action-label]'),
            toggles: document.querySelectorAll('[data-timer-toggle]'),
            openers: document.querySelectorAll('[data-timer-open]'),
        };
        for (const button of ui.openers) {
            button.addEventListener('click', () => {
                synchronize();
                if (!dialog.open) {
                    dialog.showModal();
                    (ui.minutes.disabled ? ui.submit : ui.minutes).focus();
                }
            });
        }
        for (const button of ui.toggles) button.addEventListener('click', () => toggle(false));
        document.getElementById('studyTimerForm').addEventListener('submit', event => {
            event.preventDefault();
            toggle(true);
        });
        ui.minutes.addEventListener('change', () => {
            if (ui.minutes.disabled) return;
            const minutes = Number(ui.minutes.value);
            if (validMinutes(minutes) && minutes !== timer.minutes) save(idle(minutes));
        });
        dialog.querySelector('[data-timer-reset]').addEventListener('click', () => {
            synchronize();
            save(idle(timer.minutes));
        });
        dialog.querySelector('[data-timer-close]').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => { ui.minutes.value = String(timer.minutes); });
        window.addEventListener('storage', event => {
            if (event.key === storageKey || event.key === null) synchronize();
        });
        window.addEventListener('pageshow', synchronize);
        document.addEventListener('visibilitychange', synchronize);
        timer = readStored();
        render();
        tick();
    }

    return {init, getSnapshot};
})();
