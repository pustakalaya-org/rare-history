/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "baf56596c46d";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/agriculture.html", "subjects/algebra-geometry.html", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/biography.html", "subjects/chemistry.html", "subjects/childrens-books.html", "subjects/crafts.html", "subjects/earth-environment.html", "subjects/economics.html", "subjects/education.html", "subjects/engineering.html", "subjects/epics.html", "subjects/geography.html", "subjects/history-of-education.html", "subjects/history-of-science.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-mind.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks-yoga.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/indian-languages.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/mathematics.html", "subjects/medicine.html", "subjects/metallurgy.html", "subjects/military-history.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/poetry.html", "subjects/psychology.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/trade.html", "subjects/traditional-medicine.html", "subjects/visual-arts.html", "subjects/yoga.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-history/lib-public-gdcmassbookdig-ancientindiafrom01raps-ancientindiafrom01rap-text", "rare-history/lib-fatawa-alamgiri-english-translation-compress-text", "rare-history/lib-rbanms-25208-heroesofindianhi0000jcal-text", "rare-history/lib-pts-tridentcrescentc-3720-1104-text", "rare-history/lib-india-history-resource-112347-text", "rare-history/lib-india-history-resource-112348-text", "rare-history/lib-india-history-resource-112388-text", "rare-history/lib-bmshri-historyofindia0000hgke-text", "rare-history/lib-economichistoryo0000unse-y2z3-text", "rare-history/lib-india-history-resource-112359-text", "rare-history/lib-india-history-resource-112361-text", "rare-history/lib-cambridgehistory0001unse-c4g0-text", "rare-history/lib-earlyhistoryofin0000vinc-p6r3-text", "rare-history/lib-damh-cambridgehistory0005hhdo-text", "rare-history/lib-india-history-resource-112365-text", "rare-history/lib-oxfordhistoryofi0000vinc-c3y0-text", "rare-history/lib-india-history-resource-112360-text", "rare-history/lib-india-history-resource-112386-text", "rare-history/lib-india-history-resource-112391-text", "rare-history/lib-bmshri-indianhistory0000lpra-text", "rare-history/lib-akbargreatmogul100smituoft-text", "rare-history/lib-akbarriseofmugha00mallrich-text", "rare-history/lib-governmenti00mooklocalrich-text", "rare-history/lib-historyofindiafr02keenuoft-text", "rare-history/lib-historyofindianp00srinrich-text", "rare-history/lib-indianrailwaypol00molerich-text", "rare-history/lib-internationallaw00bandrich-text", "rare-history/lib-lecturesoneconom00samauoft-text", "rare-history/lib-mughaladministra00sarkuoft-text", "rare-history/lib-p1selectionsfrom01forruoft-text", "rare-history/lib-p2selectionsfrom01forruoft-text", "rare-history/lib-parsisofancienti00hodiiala-text", "rare-history/lib-peepintoearlyhis00bhanrich-text", "rare-history/lib-psalmsofmarathas00macniala-text", "rare-history/lib-psalmsofmarathas00macnrich-text", "rare-history/lib-sivachhatrapatib00krshrich-text", "rare-history/lib-sivachhatrapatib00sensuoft-text", "rare-history/lib-strangerswithing00festrich-text", "rare-history/lib-thetridentthecre00vauguoft-text", "rare-history/lib-catalogueofcoins01lahouoft-text", "rare-history/lib-notesonindianhis00marxuoft-text", "rare-history/lib-empirebuilderofs00willrich-text", "rare-history/lib-footfallsofindia00niverich-text", "rare-history/lib-historyofindiafr03marsuoft-text", "rare-history/lib-indiaslovelyrics00hoperich-text", "rare-history/lib-riseofbritishpow00elphuoft-text", "rare-history/lib-shorthistoryofin00wheeuoft-text", "rare-history/lib-textbookofindian00popeuoft-text", "rare-history/lib-afh5566-0001-001-umich-edu-text", "rare-history/lib-atpointofbayonet00hentuoft-text", "rare-history/lib-fiftyyearsofthei00temprich-text", "rare-history/lib-historicalsketch00fauliala-text", "rare-history/lib-historyofindiafr01marsiala-text", "rare-history/lib-journalofenglish00nortrich-text", "rare-history/lib-lastofpeshwastal00macmiala-text", "rare-history/lib-agrariansystemin035228mbp-text", "rare-history/lib-ahandbookfighti00bonagoog-text", "rare-history/lib-amemoircentrali05malcgoog-text", "rare-history/lib-annualreportsoft031168mbp-text", "rare-history/lib-rulersofindiaakb009177mbp-text", "rare-history/lib-acomprehensiveh02bevegoog-text", "rare-history/lib-acomprehensiveh05bevegoog-text", "rare-history/lib-ahistorymahratt04duffgoog-text", "rare-history/lib-ahistorymahratt05duffgoog-text", "rare-history/lib-amemoircentrali01malcgoog-text", "rare-history/lib-amemoircentrali06malcgoog-text", "rare-history/lib-historyindiafro03marsgoog-text", "rare-history/lib-lettersfromamara025327mbp-text", "rare-history/lib-aselectionfromd00owengoog-text", "rare-history/lib-culturalhistoryo025464mbp-text", "rare-history/lib-historyindiafro00marsgoog-text", "rare-history/lib-mughalempireinin031134mbp-text", "rare-history/lib-acomprehensiveh03bevegoog-text", "rare-history/lib-annualreportofth030750mbp-text", "rare-history/lib-ashortaccountev00setogoog-text", "rare-history/lib-historyindiaast04elligoog-text", "rare-history/lib-historymahratta01duffgoog-text", "rare-history/lib-journalofindianh014918mbp-text", "rare-history/lib-ahandbookfortra30firgoog-text", "rare-history/lib-historyofindia00hoeruoft-text", "rare-history/lib-historyofindia01keeniala-text", "rare-history/lib-lifeworkofwillia0000unse-text", "rare-history/lib-notesrelativetol00well-0-text", "rare-history/lib-translationofs03gholuoft-text", "rare-history/lib-buddhismbuddhist00saun-0-text", "rare-history/lib-translationofs04gholuoft-text", "rare-history/lib-historyofindia00delarich-text", "rare-history/lib-historyofindia02elphiala-text", "rare-history/lib-historyofindiafr01keen-0-text", "rare-history/lib-historyofmahratt0001duff-text", "rare-history/lib-noblequeenchandb0000mead-text", "rare-history/lib-rajputanadistri00agegoog-text", "rare-history/lib-rajputanagazett00agegoog-text", "rare-history/lib-studiesinmughali01sark-0-text", "rare-history/lib-translationofs01gholuoft-text", "rare-history/lib-translationofs02gholuoft-text", "rare-history/lib-englishforeignin00soth-1-text", "rare-history/lib-archaeologicalsu10arch-text", "rare-history/lib-beginningsofvija00hera-text", "rare-history/lib-collegehistoryof00whee-text", "rare-history/lib-historyofindiaas01elli-text", "rare-history/lib-historyofindiafr00mars-text", "rare-history/lib-historyofindiafr01keen-text", "rare-history/lib-indianhistorical00rawl-text", "rare-history/lib-maincurrentsofma00sard-text", "rare-history/lib-notesrelativetol00well-text", "rare-history/lib-oxfordstudentshi00smit-text", "rare-history/lib-photographsofarc00murr-text", "rare-history/lib-ancientindiacoll00skri-text", "rare-history/lib-annalsantiquitie01todj-text", "rare-history/lib-archaeologicalsu01arch-text", "rare-history/lib-archaeologicalsu02arch-text", "rare-history/lib-archaeologicalsu04arch-text", "rare-history/lib-archaeologicalsu09arch-text", "rare-history/lib-aurangzibdecayof00lane-text", "rare-history/lib-cambridgehistory03wols-text", "rare-history/lib-invasionofindiab00mccr-text", "rare-history/lib-notesonindianhis00marx-text", "rare-history/lib-wakiatijahangiri00jaha-text", "rare-history/lib-catalogueofbooks00cock-text", "rare-history/lib-constitutionalhi00berr-text", "rare-history/lib-historyofindiaas03elli-text", "rare-history/lib-documentsextract01calc-text", "rare-history/lib-economichistoryo00dutt-text", "rare-history/lib-episodesofangloi00adam-text", "rare-history/lib-historyofmaratha02kinc-text", "rare-history/lib-jonesof64thtaleo00brer-text", "rare-history/lib-medivalindiaunde00lane-text", "rare-history/lib-pli-kerala-rare-162501-text", "rare-history/lib-romanceofeastern00brad-text", "rare-history/lib-empireofgreatmog00laet-text", "rare-history/lib-indianhistoryofo00muke-text", "rare-history/lib-indiancraftsman00coom-text", "rare-history/lib-marquessofhasti00ross-text", "rare-history/lib-pli-kerala-rare-11888-text", "rare-history/lib-pli-kerala-rare-12160-text", "rare-history/lib-pli-kerala-rare-12146-text", "rare-history/lib-pli-kerala-rare-12165-text", "rare-history/lib-historyofindia03jack-text", "rare-history/lib-indiandust00rothiala-text", "rare-history/lib-historyofindia01elph-text", "rare-history/lib-medivalindiaun00lane-text", "rare-history/lib-historyofindia08jack-text", "rare-history/lib-historyofindia02jack-text", "rare-history/lib-bub-gb-9ctx4pwlrioc-text", "rare-history/lib-bub-gb-wi3m1sl2csec-text", "rare-history/lib-rajputpainting1coom-text", "rare-history/lib-dli-gkvi40-01-1841-text", "rare-history/lib-dli-gkvi40-03-1843-text", "rare-history/lib-dli-gkvi40-04-1844-text", "rare-history/lib-dli-gkvi40-06-1846-text", "rare-history/lib-gri-33125010769012-text", "rare-history/lib-aurangzb00poolgoog-text", "rare-history/lib-dli-gkvi40-02-1842-text", "rare-history/lib-dli-gkvi40-05-1845-text", "rare-history/lib-in-gov-ignca-21874-text", "rare-history/lib-in-gov-ignca-21891-text", "rare-history/lib-in-gov-ignca-21919-text", "rare-history/lib-in-gov-ignca-21922-text", "rare-history/lib-in-gov-ignca-21977-text", "rare-history/lib-in-gov-ignca-22046-text", "rare-history/lib-in-gov-ignca-22076-text", "rare-history/lib-in-gov-ignca-22283-text", "rare-history/lib-in-gov-ignca-22398-text", "rare-history/lib-in-gov-ignca-22400-text", "rare-history/lib-in-gov-ignca-22762-text", "rare-history/lib-in-gov-ignca-22882-text", "rare-history/lib-in-gov-ignca-6676-text", "rare-history/lib-bwb-p9-efn-338-6-text", "rare-history/lib-cu31924005633130-text", "rare-history/lib-cu31924009517479-text", "rare-history/lib-cu31924022905834-text", "rare-history/lib-cu31924022949212-text", "rare-history/lib-cu31924023493384-text", "rare-history/lib-cu31924023945110-text", "rare-history/lib-cu31924024051108-text", "rare-history/lib-cu31924024066460-text", "rare-history/lib-shivjmartt00rawl-text", "rare-history/lib-cu31924022949220-text", "rare-history/lib-cu31924023975687-text", "rare-history/lib-cu31924024061453-text", "rare-history/lib-cu31924073036737-text", "rare-history/lib-cu31924073056693-text", "rare-history/lib-cu31924073056719-text", "rare-history/lib-bwb-c0-ali-642-text", "rare-history/lib-31761123498701-text", "rare-history/lib-b29330154-0002-text", "rare-history/lib-b29351686-0001-text", "rare-history/lib-b29352630-0001-text", "rare-history/lib-biostor-150603-text", "rare-history/lib-biostor-281178-text", "rare-history/lib-biostor-281475-text", "rare-history/lib-biostor-281538-text", "rare-history/lib-jstor-25207601-text", "rare-history/lib-shippingindia-text", "rare-history/lib-jstor-4169664-text", "rare-history/lib-jstor-2139978-text", "rare-history/lib-jstor-2142032-text", "rare-history/lib-jstor-4169702-text", "rare-history/lib-jstor-593638-text", "rare-history/lib-jstor-592764-text", "rare-history/lib-modernindia-text", "rare-history/lib-ic-2723340-text", "rare-history/lib-ic-2565029-text", "rare-history/lib-ic-2565090-text", "rare-history/lib-ic-2565127-text", "rare-history/lib-ic-2565399-text", "rare-history/lib-ic-2565481-text", "rare-history/lib-ic-2669192-text", "rare-history/lib-ic-3015247-text", "rare-history/lib-b24916535-text", "rare-history/lib-b29351777-text", "rare-history/lib-ic-241530-text", "rare-history/lib-ic-243507-text", "rare-history/lib-b22440288-text", "rare-history/lib-ic-244049-text", "rare-history/lib-ic-241597-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
