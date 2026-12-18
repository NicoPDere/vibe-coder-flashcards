// Settings: toggles, backup export/import, reset, about.
(function(){
var U = VCF.util;

// Web only: point at the store builds. Inside the apps this row is hidden.
function storeButtons(){
  var p = VCF.platform(), u = VCF.STORE_URLS;
  if (p === 'ios') return '<a class="btn primary" href="' + u.ios + '" target="_blank" rel="noopener">App Store</a>';
  if (p === 'android') return '<a class="btn primary" href="' + u.android + '" target="_blank" rel="noopener">Google Play</a>';
  return '<div class="store-btns">' +
    '<a class="btn" href="' + u.ios + '" target="_blank" rel="noopener">App Store</a>' +
    '<a class="btn" href="' + u.android + '" target="_blank" rel="noopener">Google Play</a></div>';
}

function toggleRow(id, label, sub, on){
  return '<div class="set-row">' +
    '<div class="set-text"><div class="set-label">' + label + '</div><div class="set-sub">' + sub + '</div></div>' +
    '<button class="switch' + (on ? ' on' : '') + '" id="' + id + '" role="switch" aria-checked="' + on + '"><span class="knob"></span></button>' +
    '</div>';
}

VCF.screens.settings = {
  mount: function(root){
    var s = VCF.store.state;
    var el = U.el('div', 'screen settings-screen');
    el.innerHTML =
      '<h1 class="screen-title">Settings</h1>' +

      '<div class="panel">' +
        toggleRow('setSound', 'Sound effects', 'Chimes, combos and fanfares', s.settings.sound) +
        toggleRow('setHaptics', 'Haptics', 'Vibration on Android devices', s.settings.haptics) +
        toggleRow('setFx', 'Reduce effects', 'Skip confetti and big animations', s.settings.reducedFx) +
      '</div>' +

      '<h2 class="section-title">Cards</h2>' +
      '<div class="panel">' +
        toggleRow('setBuilder', 'Builder cards', 'Extra cards for when you build your own AI tools or use a terminal. Off keeps things beginner-friendly', s.settings.builder !== false) +
      '</div>' +

      '<h2 class="section-title">Backup</h2>' +
      '<div class="panel">' +
        '<p class="set-sub" style="margin-bottom:12px">Your progress lives on this device. Export a backup before switching phones or clearing the browser.</p>' +
        '<div class="btn-row">' +
          '<button class="btn" id="btnExport">' + VCF.ui.icons.copy + ' Export progress</button>' +
          '<button class="btn" id="btnImport">Import</button>' +
        '</div>' +
        '<textarea id="backupBox" class="backup-box" placeholder="Exported backup appears here. To restore: paste a backup, then tap Import." spellcheck="false"></textarea>' +
      '</div>' +

      '<h2 class="section-title">Spread the vibes</h2>' +
      '<div class="panel">' +
        '<div class="set-row">' +
          '<div class="set-text"><div class="set-label">Share with a friend</div><div class="set-sub">Vibe coders are made, not born</div></div>' +
          '<button class="btn" id="btnShareApp">' + VCF.ui.icons.share + ' Share</button>' +
        '</div>' +
        '<div class="set-row">' +
          '<div class="set-text"><div class="set-label">How it works</div><div class="set-sub">Replay the intro tour anytime</div></div>' +
          '<button class="btn" id="btnReplayIntro">Replay</button>' +
        '</div>' +
        '<div class="set-row">' +
          '<div class="set-text"><div class="set-label">Send feedback</div><div class="set-sub">Bugs, deck ideas, anything. We read it all</div></div>' +
          '<a class="btn" href="mailto:' + VCF.FEEDBACK_EMAIL + '?subject=' + encodeURIComponent('Vibe Coder Flashcards feedback (v' + VCF.VERSION + ')') + '">Email us</a>' +
        '</div>' +
        (VCF.NATIVE ? '' :
        '<div class="set-row store-row">' +
          '<div class="set-text"><div class="set-label">Get the app</div><div class="set-sub">Reminders, haptics and streak alerts, on your home screen</div></div>' +
          storeButtons() +
        '</div>') +
      '</div>' +

      (VCF.SUPPORT_URL ?
        '<h2 class="section-title">Support</h2>' +
        '<div class="panel"><div class="set-row">' +
          (s.supported
            ? '<div class="set-text"><div class="set-label">You supported the app. THANK YOU!</div>' +
              '<div class="set-sub">You keep it free for everyone and help us build <a class="ob-link" href="' + VCF.MORE_APPS_URL + '" target="_blank" rel="noopener">more useful apps</a></div></div>' +
              '<a class="btn" id="btnSupport" href="' + VCF.SUPPORT_URL + '" target="_blank" rel="noopener">' + VCF.ui.icons.sparkle + ' Again?</a>'
            : '<div class="set-text"><div class="set-label">Love the app?</div>' +
              '<div class="set-sub">Pay what you want. It keeps new decks coming and helps us build more useful apps</div></div>' +
              '<a class="btn primary" id="btnSupport" href="' + VCF.SUPPORT_URL + '" target="_blank" rel="noopener">' + VCF.ui.icons.sparkle + ' Support</a>') +
        '</div></div>' : '') +

      '<h2 class="section-title">Danger zone</h2>' +
      '<div class="panel">' +
        '<div class="set-row">' +
          '<div class="set-text"><div class="set-label">Reset everything</div><div class="set-sub">Wipes XP, streaks, badges and card progress</div></div>' +
          '<button class="btn danger" id="btnReset">Reset</button>' +
        '</div>' +
      '</div>' +

      '<div class="about">Vibe Coder Flashcards v' + VCF.VERSION + ' · ' +
        VCF.deckList().reduce(function(n, d){ return n + d.cards.length; }, 0) + ' cards · made with good vibes' +
        '<br>more apps at <a class="ob-link" href="' + VCF.MORE_APPS_URL + '" target="_blank" rel="noopener">evergreencontent.app</a></div>';

    function wireToggle(id, key){
      U.$('#' + id, el).addEventListener('click', function(){
        s.settings[key] = !s.settings[key];
        this.classList.toggle('on', s.settings[key]);
        this.setAttribute('aria-checked', s.settings[key]);
        if (key === 'reducedFx') document.body.classList.toggle('reduced-fx', s.settings.reducedFx);
        if (key === 'builder') VCF.applyLevel();
        VCF.store.save();
        VCF.audio.play(s.settings[key] ? 'toggleOn' : 'toggleOff');
        VCF.haptics.tap();
      });
    }
    wireToggle('setSound', 'sound');
    wireToggle('setHaptics', 'haptics');
    wireToggle('setFx', 'reducedFx');
    wireToggle('setBuilder', 'builder');

    var supBtn = U.$('#btnSupport', el);
    if (supBtn) supBtn.addEventListener('click', function(){ VCF.shell.noteSupportIntent(); });

    U.$('#btnShareApp', el).addEventListener('click', function(){
      VCF.fx.share();
    });
    U.$('#btnReplayIntro', el).addEventListener('click', function(){
      VCF.router.go('/welcome');
    });

    U.$('#btnExport', el).addEventListener('click', function(){
      var json = VCF.store.exportJson();
      U.$('#backupBox', el).value = json;
      U.copyText(json).then(function(ok){
        VCF.fx.toast(ok ? 'Backup copied to clipboard' : 'Backup ready below. Copy it yourself');
      });
    });

    U.$('#btnImport', el).addEventListener('click', function(){
      var raw = U.$('#backupBox', el).value.trim();
      if (!raw){ VCF.fx.toast('Paste a backup into the box first'); return; }
      var saved;
      try {
        saved = VCF.store.importJson(raw);
      } catch(e){
        VCF.fx.toast(e instanceof SyntaxError
          ? 'That backup is cut off or was changed. Copy all of it and paste it again.'
          : 'That is not a backup from this app. Paste the text you got from Export progress.',
          { cls: 'toast-bad', ms: 4200 });
        return;
      }
      // Apply the restored settings and deck order, then redraw from Home so
      // every screen shows the restored progress.
      var st = VCF.store.state;
      document.body.classList.toggle('reduced-fx', !!st.settings.reducedFx);
      VCF.applyLevel();
      if (st.onboarding && st.onboarding.decks && st.onboarding.decks.length) VCF.applyDeckOrder(st.onboarding.decks);
      VCF.shell.refreshHud();
      VCF.fx.toast(saved
        ? 'Progress restored!'
        : 'Progress restored for now, but this browser would not save it. It will be gone when you close the app.',
        saved ? {} : { cls: 'toast-bad', ms: 4200 });
      VCF.router.go('/home');
    });

    var resetArmed = false;
    U.$('#btnReset', el).addEventListener('click', function(){
      if (!resetArmed){
        resetArmed = true;
        this.textContent = 'Tap again to confirm';
        var btn = this;
        setTimeout(function(){ resetArmed = false; btn.textContent = 'Reset'; }, 3500);
        return;
      }
      VCF.store.resetAll();
      VCF.applyLevel();
      VCF.shell.refreshHud();
      VCF.fx.toast('Fresh start. Everything reset.');
      VCF.router.go('/home');
    });

    root.appendChild(el);
  },
  unmount: function(){}
};

VCF.router.register('#/settings', VCF.screens.settings);
})();
