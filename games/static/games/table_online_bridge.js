/**
 * CoffeDZ Online Table Room Bridge (Chess / Billiards / Ping-Pong)
 * Connects to ws/table/<room_id>/ and /games/api/table/<room_id>/action/
 * when window.TABLE_ROOM_CONFIG is present.
 */
(function () {
    const cfg = window.TABLE_ROOM_CONFIG;
    if (!cfg) return;

    const lang = (document.documentElement.lang || 'ar').slice(0, 2);
    const T = {
        ar: { room: 'غرفة', yourTurn: '🎯 دورك الآن', waitTurn: '⏳ دور الخصم', finished: '🏆 انتهت المباراة', vs: 'ضد' },
        fr: { room: 'Salon', yourTurn: '🎯 À vous', waitTurn: '⏳ Tour adverse', finished: '🏆 Terminé', vs: 'vs' },
        en: { room: 'Room', yourTurn: '🎯 Your Turn', waitTurn: '⏳ Opponent Turn', finished: '🏆 Finished', vs: 'vs' },
    }[lang] || { room: 'Room', yourTurn: '🎯 Your Turn', waitTurn: '⏳ Opponent Turn', finished: '🏆 Finished', vs: 'vs' };

    const pill = document.createElement('div');
    pill.id = 'tableOnlinePill';
    pill.style.cssText = [
        'position:fixed', 'top:70px', 'left:50%', 'transform:translateX(-50%)',
        'z-index:999', 'display:inline-flex', 'align-items:center', 'gap:10px',
        'padding:6px 14px', 'border-radius:999px',
        'background:rgba(10,14,24,0.9)', 'border:1.5px solid rgba(251,191,36,0.5)',
        'color:#f8fafc', 'font-family:Cairo,Outfit,sans-serif', 'font-size:0.82rem',
        'font-weight:800', 'box-shadow:0 8px 24px rgba(0,0,0,0.45)', 'backdrop-filter:blur(8px)',
    ].join(';');
    document.body.appendChild(pill);

    const stateListeners = [];
    const relayListeners = [];
    let currentState = cfg.initialState || {};
    let ws = null;

    function updatePill(st) {
        if (!st || !Array.isArray(st.players)) return;
        const p0 = st.players[0]?.name || 'P1';
        const p1 = st.players[1]?.name || 'P2';
        const isYourTurn = st.current_turn === st.your_index;
        const turnBadge = st.phase === 'finished'
            ? T.finished
            : (isYourTurn ? T.yourTurn : T.waitTurn);
        pill.innerHTML = `<span style="color:#4ade80;">● ${T.room} #${cfg.roomId}</span><span>${p0} ${T.vs} ${p1}</span><span style="color:#fde047;">${turnBadge}</span>`;
    }

    function dispatchState(st) {
        currentState = st;
        updatePill(st);
        for (const fn of stateListeners) {
            try { fn(st); } catch (_) {}
        }
    }

    async function sendAction(action, payload = {}) {
        try {
            const res = await fetch(cfg.actionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': cfg.csrfToken,
                },
                body: JSON.stringify({ action, ...payload }),
            });
            const data = await res.json();
            if (data.status === 'ok' && data.state) dispatchState(data.state);
            return data;
        } catch (err) {
            return { status: 'error', message: String(err) };
        }
    }

    function sendRelay(payload) {
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'relay', payload }));
        }
    }

    window.tableOnlineBridge = {
        config: cfg,
        getState: () => currentState,
        sendAction,
        sendRelay,
        onState: (fn) => stateListeners.push(fn),
        onRelay: (fn) => relayListeners.push(fn),
    };

    dispatchState(currentState);

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    try {
        ws = new WebSocket(`${proto}//${location.host}${cfg.wsPath}`);
        ws.onmessage = (ev) => {
            try {
                const msg = JSON.parse(ev.data);
                if (msg.type === 'table_update' && msg.state) dispatchState(msg.state);
                else if (msg.type === 'table_relay') {
                    for (const fn of relayListeners) fn(msg.payload, msg.sender_index);
                }
            } catch (_) {}
        };
    } catch (_) {}

    setInterval(async () => {
        try {
            const r = await fetch(cfg.stateUrl);
            const d = await r.json();
            if (d.status === 'ok' && d.state) dispatchState(d.state);
        } catch (_) {}
    }, 3000);
})();
