/* Admin console: stay where you were.
 * Clicking a link to the same page, saving, deleting, sorting... reloads the page, and the browser would start at the
 * top. This remembers the scroll position when a page is left and puts it back if the next page is the same address
 * (within 20 seconds). Back/forward and reload are left to the browser. When a save leaves a message at the top that
 * would now be out of sight, the message is also shown as a small note at the top of the window. */
(function () {
    var KEY = 'sw-admin-scroll', MAX_AGE = 20000;
    function store(v) { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch (e) {} }
    function fetchRec() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }

    window.addEventListener('pagehide', function () {
        store({ p: location.pathname, y: window.pageYOffset || document.documentElement.scrollTop || 0, t: Date.now() });
    });

    var rec = fetchRec();
    store(null);
    if (!rec || rec.p !== location.pathname || Date.now() - rec.t > MAX_AGE || !(rec.y > 0)) return;
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') return;                                  // the browser puts those back itself
    if (document.querySelector('.errors, .a-flash.error')) return;                  // something went wrong: show it, at the top

    var moved = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
        window.addEventListener(ev, function () { moved = true; }, { once: true, passive: true, capture: true });
    });
    function put() { if (!moved) window.scrollTo(0, rec.y); }
    put();
    requestAnimationFrame(put);
    window.addEventListener('load', function () { put(); setTimeout(put, 120); });    // images and fonts can change the height

    var flashes = document.querySelectorAll('.a-wrap > .a-flash');
    if (flashes.length) {
        var box = document.createElement('div');
        box.className = 'a-notes'; box.setAttribute('role', 'status');
        Array.prototype.forEach.call(flashes, function (f) {
            var n = f.cloneNode(true);
            n.classList.add('a-note'); n.title = 'click to dismiss';
            n.addEventListener('click', function () { n.remove(); });
            if (!/\berror\b/.test(f.className)) setTimeout(function () { n.remove(); }, 6000);
            box.appendChild(n);
        });
        document.body.appendChild(box);
    }
})();
