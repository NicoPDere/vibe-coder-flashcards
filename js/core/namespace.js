// VCF — Vibe Coder Flashcards. Global namespace + shared utilities.
(function(){
window.VCF = window.VCF || {};
VCF.decks = VCF.decks || {};
VCF.screens = {};
VCF.games = {};
VCF.VERSION = '2.0.0';

// "Support this app" link (Buy Me a Coffee — Stripe-backed). Empty string
// would hide every support button in the app.
VCF.SUPPORT_URL = 'https://buymeacoffee.com/nicopdev';
VCF.MORE_APPS_URL = 'https://www.evergreencontent.app';
VCF.FEEDBACK_EMAIL = 'contact@evergreencontent.app';

// Store listings of the native builds. The web app is free and complete; the
// apps add reminders, haptics and streak alerts. Links are hidden inside the
// apps themselves (VCF.NATIVE) — a store link inside a store build is noise.
VCF.STORE_URLS = {
  ios: 'https://apps.apple.com/app/id6794836223',
  android: 'https://play.google.com/store/apps/details?id=app.evergreencontent.cards'
};
// 'ios' | 'android' | 'desktop'. iPadOS reports itself as a Mac, hence the
// touch-point check.
VCF.platform = function(){
  var ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return 'desktop';
};

// Native (Capacitor) store builds: external donation links violate store
// payment rules (Apple 3.1.1 / Play equivalents), so blank SUPPORT_URL —
// which hides every support button — and tag the DOM for CSS tweaks.
// The Capacitor bridge script is injected before our deferred scripts run.
VCF.NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform &&
                window.Capacitor.isNativePlatform());
if (VCF.NATIVE){
  VCF.SUPPORT_URL = '';
  document.documentElement.classList.add('native-app');
}

// Preferred display order of decks on the home screen.
VCF.DECK_ORDER = ['start','vibe','prompt','llm','tools','pitfalls','js','terminal','setup','swiftui','sql','python','css','react'];
VCF.deckList = function(){
  var out = [];
  VCF.DECK_ORDER.forEach(function(id){ if (VCF.decks[id]) out.push(VCF.decks[id]); });
  Object.keys(VCF.decks).forEach(function(id){
    if (VCF.DECK_ORDER.indexOf(id) === -1) out.push(VCF.decks[id]);
  });
  return out;
};

// A card's plain-English title. `n` stays the stable key: progress and
// pictures are stored under it, so it is never renamed. `t`, when present,
// is what people see; `e` is the expert term shown underneath it.
VCF.cardTitle = function(card){ return card.t || card.n; };
// Code decks teach real code, so their quiz answers stay as code and the
// code name shows as "In code:" under the plain title.
VCF.CODE_DECKS = ['js','terminal','setup','swiftui','sql','python','css','react'];
VCF.isCodeDeck = function(deck){ return !!deck && VCF.CODE_DECKS.indexOf(deck.id) > -1; };
VCF.cardTerm = function(card, deck){
  if (card.e) return card.e;
  return VCF.isCodeDeck(deck) && card.t && card.t !== card.n ? card.n : '';
};
VCF.termLabel = function(deck){ return VCF.isCodeDeck(deck) ? 'In code:' : 'Experts call it:'; };
// The question each quiz asks, so nobody has to guess what to do.
var QUIZ_ASK = { js: 'Which JavaScript does this?', python: 'Which Python does this?',
  sql: 'Which SQL does this?', css: 'Which CSS does this?', react: 'Which React piece does this?',
  swiftui: 'Which SwiftUI piece does this?', terminal: 'Which command does this?' };
VCF.quizAsk = function(deck){ return QUIZ_ASK[deck.id] || 'Which one is this describing?'; };

// Starter vs Builder. Cards tagged lv:'b' are for people building their own
// AI products or working in a terminal. Beginners don't see them until they
// switch on "Builder cards" in Settings. deck.allCards keeps the full list;
// deck.cards is the visible set, so every game, stat and path just works.
VCF.showBuilder = function(){
  var s = VCF.store && VCF.store.state;
  return !s || s.settings.builder !== false;
};
VCF.applyLevel = function(){
  var on = VCF.showBuilder();
  Object.keys(VCF.decks).forEach(function(id){
    var d = VCF.decks[id];
    if (!d.allCards) d.allCards = d.cards;
    d.cards = on ? d.allCards : d.allCards.filter(function(c){ return c.lv !== 'b'; });
    if (!d.cards.length) d.cards = d.allCards;
    if (!d.allCats) d.allCats = d.cats;
    d.cats = d.allCats.filter(function(cat){
      return d.cards.some(function(c){ return c.c === cat.id; });
    });
  });
};
VCF.builderCount = function(deck){
  return (deck.allCards || deck.cards).filter(function(c){ return c.lv === 'b'; }).length;
};

// --- tiny event bus ---
var listeners = {};
VCF.bus = {
  on: function(ev, fn){ (listeners[ev] = listeners[ev] || []).push(fn); },
  emit: function(ev, payload){
    (listeners[ev] || []).forEach(function(fn){
      try { fn(payload); } catch(e){ console.error('[bus:' + ev + ']', e); }
    });
  }
};

// --- utilities ---
VCF.util = {
  $: function(sel, root){ return (root || document).querySelector(sel); },
  $$: function(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); },

  el: function(tag, cls, html){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  },

  esc: function(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  },

  shuffle: function(arr, rng){
    var a = arr.slice(), r = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--){
      var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  },

  pick: function(arr, rng){ return arr[Math.floor((rng || Math.random)() * arr.length)]; },

  clamp: function(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); },

  // Deterministic PRNG for the daily challenge.
  mulberry32: function(seed){
    var a = seed >>> 0;
    return function(){
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  hashStr: function(s){
    var h = 2166136261;
    for (var i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  },

  // Local calendar date as YYYY-MM-DD (never UTC — avoids off-by-one at midnight).
  todayStr: function(d){
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  },

  yesterdayStr: function(d){
    var y = new Date((d || new Date()).getTime());
    y.setDate(y.getDate() - 1);
    return VCF.util.todayStr(y);
  },

  fmtMs: function(ms){
    var s = Math.floor(ms / 1000), m = Math.floor(s / 60);
    s = s % 60;
    return (m ? m + ':' : '0:') + (s < 10 ? '0' : '') + s;
  },

  // Copy with file://-safe fallback (navigator.clipboard needs a secure context).
  copyText: function(text){
    if (navigator.clipboard && window.isSecureContext){
      return navigator.clipboard.writeText(text).then(function(){ return true; }, function(){ return VCF.util._copyFallback(text); });
    }
    return Promise.resolve(VCF.util._copyFallback(text));
  },
  _copyFallback: function(text){
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-999px;left:-999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch(e){}
    ta.remove();
    return ok;
  }
};
})();
