// Home: greeting + mascot, daily challenge, smart review, deck grid.
(function(){
var U = VCF.util;

// One-time "get the app" card for phone browsers. Waits until the visitor has
// actually earned XP here — a store pitch on first load is just a wall.
var NUDGE_KEY = 'vcf-store-nudge';
function nudgeDismissed(){ try { return localStorage.getItem(NUDGE_KEY) === '1'; } catch(e){ return true; } }
function dismissNudge(){ try { localStorage.setItem(NUDGE_KEY, '1'); } catch(e){} }

function greeting(){
  var h = new Date().getHours();
  if (h < 5) return 'Late night vibes';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

VCF.screens.home = {
  mount: function(root){
    var s = VCF.store.state;
    var t = VCF.srs.totals();
    var due = VCF.srs.dueCount(null);
    var dailyDone = s.daily.date === U.todayStr() && s.daily.done;
    var streak = VCF.game.currentStreak();
    var mistakes = VCF.srs.mistakeQueue(15);
    var quests = VCF.game.questsToday();
    var plat = VCF.platform();
    var showNudge = !VCF.NATIVE && plat !== 'desktop' && s.xp > 0 && !nudgeDismissed();
    var storeUrl = showNudge ? VCF.STORE_URLS[plat] : '';
    // Beginners see the AI decks first and the code decks in their own section.
    var beginner = !VCF.showBuilder();

    var el = U.el('div', 'screen home-screen');
    el.innerHTML =
      '<div class="home-hero">' +
        '<div class="home-hero-mascot"></div>' +
        '<div class="home-hero-text">' +
          '<div class="home-greet">' + greeting() + '</div>' +
          '<h1>Vibe Coder<br>Flashcards</h1>' +
          '<div class="home-sub">' + t.known + ' of ' + t.total + ' cards known</div>' +
        '</div>' +
      '</div>' +

      '<div class="action-cards">' +
        '<a class="action-card daily-card' + (dailyDone ? ' done' : '') + '" href="#/daily">' +
          '<div class="action-icn">' + VCF.ui.icons.trophy + '</div>' +
          '<div class="action-text">' +
            '<div class="action-name">Daily Challenge</div>' +
            '<div class="action-sub">' + (dailyDone
              ? 'Done. ' + s.daily.score + '/10 today. Back tomorrow!'
              : '10 mixed cards · +100 XP bonus') + '</div>' +
          '</div>' +
          '<div class="action-go">' + VCF.ui.icons.play + '</div>' +
        '</a>' +
        '<a class="action-card review-card" href="#/review">' +
          '<div class="action-icn">' + VCF.ui.icons.swipe + '</div>' +
          '<div class="action-text">' +
            '<div class="action-name">Smart Review</div>' +
            '<div class="action-sub">' + (due
              ? due + ' card' + (due === 1 ? '' : 's') + ' due. Swipe through them'
              : 'Nothing due. Swipe some new cards?') + '</div>' +
          '</div>' +
          '<div class="action-go">' + VCF.ui.icons.play + '</div>' +
        '</a>' +
        (mistakes.length ?
        '<a class="action-card fix-card" href="#/mistakes">' +
          '<div class="action-icn">' + VCF.ui.icons.undo + '</div>' +
          '<div class="action-text">' +
            '<div class="action-name">Fix your mistakes</div>' +
            '<div class="action-sub">' + mistakes.length + ' card' + (mistakes.length === 1 ? '' : 's') + ' keep tripping you up</div>' +
          '</div>' +
          '<div class="action-go">' + VCF.ui.icons.play + '</div>' +
        '</a>' : '') +
        (showNudge ?
        '<div class="action-card store-card" id="storeNudge" role="link" tabindex="0">' +
          '<div class="action-icn">' + VCF.ui.icons.sparkle + '</div>' +
          '<div class="action-text">' +
            '<div class="action-name">Get the app</div>' +
            '<div class="action-sub">Reminders, haptics and streak alerts, on ' + (plat === 'ios' ? 'the App Store' : 'Google Play') + '</div>' +
          '</div>' +
          '<div class="action-go">' + VCF.ui.icons.play + '</div>' +
          '<button class="nudge-x" id="storeNudgeX" aria-label="Dismiss">&times;</button>' +
        '</div>' : '') +
      '</div>' +

      '<h2 class="section-title">Daily quests <span class="dim" id="questCount"></span></h2>' +
      '<div class="panel quests-panel" id="questsPanel"></div>' +

      '<h2 class="section-title">Decks</h2>' +
      '<div class="deck-grid" id="deckGrid"></div>' +
      (beginner ?
        '<h2 class="section-title">When you\u2019re ready to see code</h2>' +
        '<p class="home-note">These decks teach the code your AI writes. Skip them until you are curious.</p>' +
        '<div class="deck-grid" id="codeGrid"></div>' : '') +

      '<div class="home-footer">Tap a deck to browse, flip to learn, play to remember.</div>';

    var hm = VCF.ui.mascot(streak >= 3 ? 'hype' : 'wave', 116);
    U.$('.home-hero-mascot', el).appendChild(hm);
    setTimeout(function(){ VCF.ui.mascotReact(hm, 'hop'); }, 500);

    var qp = U.$('#questsPanel', el);
    var doneCount = quests.filter(function(q){ return q.done; }).length;
    U.$('#questCount', el).textContent = doneCount + '/' + quests.length;
    qp.innerHTML = quests.map(function(q){
      var def = VCF.game.QUEST_DEFS[q.id];
      var pct = Math.round(Math.min(1, q.progress / def.target) * 100);
      return '<div class="quest-row' + (q.done ? ' done' : '') + '">' +
        '<div class="quest-check">' + (q.done ? VCF.ui.icons.check : VCF.ui.icons.bolt) + '</div>' +
        '<div class="quest-text"><b>' + U.esc(def.label) + '</b>' +
          '<div class="bar"><div class="bar-fill" style="width:' + pct + '%;background:' +
            (q.done ? 'var(--green)' : 'var(--grad-app)') + '"></div></div></div>' +
        '<em>' + (q.done ? '+40 XP' : (def.target > 1 ? q.progress + '/' + def.target : '40 XP')) + '</em>' +
      '</div>';
    }).join('');

    var nudge = U.$('#storeNudge', el);
    if (nudge){
      U.$('#storeNudgeX', el).addEventListener('click', function(e){
        e.stopPropagation(); dismissNudge(); nudge.remove(); VCF.haptics.tap();
      });
      nudge.addEventListener('click', function(){ dismissNudge(); window.open(storeUrl, '_blank', 'noopener'); });
      nudge.addEventListener('keydown', function(e){
        if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); nudge.click(); }
      });
    }

    var grid = U.$('#deckGrid', el), codeGrid = U.$('#codeGrid', el);
    VCF.deckList().forEach(function(deck, i){
      var tile = VCF.ui.deckTile(deck);
      tile.style.animationDelay = (i * 0.06) + 's';
      (codeGrid && VCF.isCodeDeck(deck) ? codeGrid : grid).appendChild(tile);
    });

    root.appendChild(el);
  },
  unmount: function(){}
};

VCF.router.register('#/home', VCF.screens.home);
})();
