document.addEventListener('DOMContentLoaded', () => {
  const FD = window.FDLab;
  const navBtns = Array.from(document.querySelectorAll('.nav-btn[data-module]'));
  const views = Array.from(document.querySelectorAll('.module-view'));

  const booleSubmenu = document.getElementById('booleSubmenu');
  const booleSubBtns = Array.from(document.querySelectorAll('.subnav-btn[data-boole-sub]'));

  function switchModule(modId) {
    navBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.module === modId));
    });
    views.forEach(view => {
      view.classList.toggle('active', view.id === modId);
    });
    if (booleSubmenu) {
      booleSubmenu.classList.toggle('open', modId === 'mod-boole');
    }
  }

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => switchModule(btn.dataset.module));
  });

  FD.initModule1();
  FD.initModule2();
  FD.initModule3();

  // Sync sidebar submenu with Module 2 subtabs
  booleSubBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.booleSub;
      switchModule('mod-boole');
      if (typeof FD.switchBooleSub === 'function') {
        FD.switchBooleSub(target);
      }
      booleSubBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.booleSub === target)));
    });
  });

  // QR Modal: open on button click, close on click anywhere
  const openQrBtn = document.getElementById('openQrBtn');
  const qrModal = document.getElementById('qrModal');
  if (openQrBtn && qrModal) {
    openQrBtn.addEventListener('click', () => qrModal.classList.add('open'));
    qrModal.addEventListener('click', () => qrModal.classList.remove('open'));
  }

  // Optional: start on module passed via hash (#mod-boole, #mod-karnaugh, #mod-numbers)
  const hash = window.location.hash.replace('#', '');
  if (['mod-numbers', 'mod-boole', 'mod-karnaugh'].includes(hash)) {
    switchModule(hash);
  }
});
