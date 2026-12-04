// جسر أندرويد (Capacitor): زر الرجوع الفعلي + الخروج + إخفاء ملء الشاشة (يتولاه التطبيق نفسه)
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const full = document.getElementById('btnFull');
  if (full) full.style.display = 'none';
  const App = C.Plugins && C.Plugins.App;
  if (!App || !App.addListener) return;
  App.addListener('backButton', function () {
    if (typeof UI === 'undefined') return;
    const modal = document.getElementById('modal');
    if (modal && !modal.classList.contains('hidden')) { UI.closeModal(); return; }
    if (UI.screen === 'menu' && !UI.showScore) { try { Game.save(); } catch (e) {} App.exitApp(); return; }
    document.dispatchEvent(new Event('backbutton', { cancelable: true }));
  });
})();
