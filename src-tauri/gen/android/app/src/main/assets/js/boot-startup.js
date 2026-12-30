(function () {
    try {
        var ov = document.getElementById('fp-startup-overlay');
        if (ov && window.location && window.location.search && window.location.search.indexOf('mini=1') !== -1) {
            ov.classList.add('hidden');
        } else if (ov) {
            setTimeout(function () {
                if (ov && !ov.classList.contains('hidden')) {
                    if (typeof window.finishStartupAnimationAndRoute === 'function') {
                        window.finishStartupAnimationAndRoute();
                    } else {
                        ov.classList.add('hidden');
                    }
                }
            }, 4200);
        }
    } catch (e) {}
})();
