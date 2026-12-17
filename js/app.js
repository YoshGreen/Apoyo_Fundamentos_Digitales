document.addEventListener('DOMContentLoaded', () => {
  const FD = window.FDLab;
  const navBtns = Array.from(document.querySelectorAll('.nav-btn[data-module]'));
  const views = Array.from(document.querySelectorAll('.module-view'));

  function switchModule(modId) {
    navBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.module === modId));
    });
    views.forEach(view => {
      view.classList.toggle('active', view.id === modId);
    });
  }

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => switchModule(btn.dataset.module));
  });

  FD.initModule1();
  FD.initModule2();
  FD.initModule3();

  // Optional: start on module passed via hash (#mod-boole, #mod-karnaugh, #mod-numbers)
  const hash = window.location.hash.replace('#', '');
  if (['mod-numbers', 'mod-boole', 'mod-karnaugh'].includes(hash)) {
    switchModule(hash);
  }
});
