/* ═══════════════════════════════════════════════════════════
   Ein Himmel, viele Welten
   Vanilla JS. Alle Diagramme SVG, per Attribut aktualisiert.
   ═══════════════════════════════════════════════════════════ */
'use strict';

/* ── Physikalische Konstanten (Quellen siehe Fußzeile) ── */
const C_KMS    = 299792.458;   // Lichtgeschwindigkeit, km/s
const R_EARTH  = 6371;         // km
const R_MOON   = 1737.4;       // km
const R_SUN    = 695700;       // km
const A_MOON   = 384400;       // km, mittlerer Bahnradius
const D_SUN    = 149.6e6;      // km, mittlere Entfernung Erde–Sonne
const INC_DEG  = 5.145;        // Neigung der Mondbahn gegen die Ekliptik

/* Abgeleitete Schattengrößen (mittlere Abstände) */
// Halbschatten des Mondes in Erdentfernung
const PEN_AT_EARTH = R_MOON + (R_SUN - R_MOON) * A_MOON / (D_SUN - A_MOON);   // ≈ 3525 km
// Kern- und Halbschatten der Erde in Mondentfernung, 2 % Atmosphärenzuschlag
const UMB_AT_MOON  = 1.02 * (R_EARTH - (R_SUN - R_EARTH) * A_MOON / D_SUN);   // ≈ 4692 km
const PEN_AT_MOON  = 1.02 * (R_EARTH + (R_SUN - R_EARTH) * A_MOON / D_SUN);   // ≈ 8305 km

/* Grenzwerte: Abstand der Schattenachse von der Erdmitte bzw.
   des Mondes von der Schattenachse */
const LIM_SOL_CENTRAL = R_EARTH;                 // 6371 km  – Achse trifft die Erde
const LIM_SOL_PARTIAL = R_EARTH + PEN_AT_EARTH;  // 9896 km  – irgendwo partiell
const LIM_LUN_TOTAL   = UMB_AT_MOON - R_MOON;    // 2955 km
const LIM_LUN_UMBRAL  = UMB_AT_MOON + R_MOON;    // 6429 km
const LIM_LUN_PENUM   = PEN_AT_MOON + R_MOON;    // 10042 km

const SUN_ANG_R  = deg(Math.asin(R_SUN / D_SUN));    // 0,2666°
const MOON_ANG_R = deg(Math.asin(R_MOON / A_MOON));  // 0,2590°

/* ── kleine Helfer ── */
const NS = 'http://www.w3.org/2000/svg';
function rad(d){ return d * Math.PI / 180; }
function deg(r){ return r * 180 / Math.PI; }
function clamp(v,a,b){ return v < a ? a : v > b ? b : v; }
function norm360(a){ return ((a % 360) + 360) % 360; }
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs, parent){
  const n = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function txt(parent, x, y, s, cls, anchor){
  const n = el('text', {x:x, y:y}, parent);
  if (cls) n.setAttribute('class', cls);
  if (anchor) n.setAttribute('text-anchor', anchor);
  n.textContent = s;
  return n;
}
function num(v, dec){
  return v.toLocaleString('de-DE', {minimumFractionDigits:dec||0, maximumFractionDigits:dec||0});
}

/* Zahl mit sinnvoller Genauigkeit, ohne unechte Nachkommastellen */
function sig(v){
  let t = v.toFixed(v >= 10 ? 1 : 2);
  if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
  return t.replace('.', ',');
}
/* Lichtlaufzeit als Spanne, Einheit nur einmal nennen */
function fmtLightRange(a, b){
  const fa = fmtLight(a).split(' '), fb = fmtLight(b).split(' ');
  const ua = fa.slice(1).join(' '), ub = fb.slice(1).join(' ');
  return ua === ub ? fa[0] + ' bis ' + fb[0] + ' ' + ua
                   : fmtLight(a) + ' bis ' + fmtLight(b);
}
/* Entfernung in km → lesbare Angabe */
function fmtDist(km){
  if (km < 1)      return num(km, 2) + ' km';
  if (km < 1000)   return num(km, km < 10 ? 1 : 0) + ' km';
  if (km < 1e6)    return num(km, 0) + ' km';
  if (km < 1e9)    return sig(km/1e6) + ' Mio. km';
  if (km < 1e12)   return sig(km/1e9) + ' Mrd. km';
  return sig(km/1e12) + ' Bio. km';
}
/* Lichtlaufzeit für eine Strecke in km */
function fmtLight(km){
  const t = km / C_KMS;                       // Sekunden
  if (t < 0.001)  return num(t*1000, 3) + ' Millisekunden';
  if (t < 1)      return num(t*1000, t*1000 < 10 ? 2 : 1) + ' Millisekunden';
  if (t < 90)     return num(t, t < 10 ? 2 : 1) + ' Sekunden';
  if (t < 5400){ const m = Math.floor(t/60), s = Math.round(t-60*m);
                 return m + ' min ' + s + ' s'; }
  if (t < 172800){ const h = Math.floor(t/3600), m = Math.round((t-3600*h)/60);
                 return h + ' h ' + m + ' min'; }
  if (t < 3.1557e7) return num(t/86400, 1) + ' Tage';
  const y = t / 3.1557e7;
  const yi = Math.floor(y), mo = Math.round((y - yi) * 12);
  if (mo === 0)  return num(yi,0) + (yi === 1 ? ' Jahr' : ' Jahre');
  if (mo === 12) return num(yi+1,0) + ' Jahre';
  return num(yi,0) + (yi === 1 ? ' Jahr ' : ' Jahre ') + mo + (mo === 1 ? ' Monat' : ' Monate');
}

/* Regler mit brauchbaren Tastaturschritten versehen.
   Die native Schrittweite ist auf flüssiges Ziehen ausgelegt; mit Pfeiltasten
   wären damit Tausende Anschläge nötig, um den Bereich zu durchlaufen. */
function sliderKeys(input, small, big, onChange){
  input.addEventListener('keydown', function(e){
    const min = parseFloat(input.min), max = parseFloat(input.max);
    let v = parseFloat(input.value), d = 0;
    switch (e.key){
      case 'ArrowLeft': case 'ArrowDown':  d = -small; break;
      case 'ArrowRight': case 'ArrowUp':   d =  small; break;
      case 'PageDown':                     d = -big;   break;
      case 'PageUp':                       d =  big;   break;
      case 'Home': v = min; break;
      case 'End':  v = max; break;
      default: return;
    }
    e.preventDefault();
    input.value = String(clamp(v + d, min, max));
    input.dispatchEvent(new Event('input', {bubbles:true}));
    if (onChange) onChange();
  });
}

/* Leuchtmechanismen */
const MECH = {
  fusion : {label:'Kernfusion — selbstleuchtend',            color:'var(--gold)'},
  reflex : {label:'Reflektiertes Sonnenlicht',               color:'var(--silver)'},
  stoss  : {label:'Angeregtes Gas — durch Stoßheizung',      color:'var(--ember)'},
  teilchen:{label:'Angeregtes Gas — durch Teilchenbeschuss', color:'var(--teal)'}
};

/* ═══════════════════════════════════════════════════════════
   I — TIEFENREISE
   ═══════════════════════════════════════════════════════════ */
const J_OBJ = [
  {id:'boden',  logd:1,       d:10,      name:'Erdoberfläche', short:'Boden',
   desc:'Der Ausgangspunkt. Eine logarithmische Skala hat keinen Nullpunkt — die Achse beginnt darum bei zehn Kilometern, etwa der Höhe hoher Wolken.',
   mech:null, ground:true},
  {id:'meteor', logd:2,       d:100,     band:[80,120],  name:'Meteor', short:'Meteor',
   desc:'Ein Meteoroid trifft mit 11 bis 72 Kilometern je Sekunde auf die Luft und bringt sie zum Leuchten. Was aufblitzt, ist die Gasspur — nicht der Körper.',
   mech:'stoss'},
  {id:'aurora', logd:2.301,   d:200,     band:[100,300], name:'Polarlicht', short:'Polarlicht',
   desc:'Geladene Teilchen von der Sonne regen Sauerstoff und Stickstoff an. Grünes Leuchten entsteht meist zwischen 100 und 250 km, rotes darüber — bis in etwa 500 km Höhe.',
   mech:'teilchen'},
  {id:'iss',    logd:2.602,   d:400,     name:'Raumstation ISS', short:'ISS',
   desc:'Noch in den äußersten Resten der Atmosphäre. Sie umrundet die Erde etwa alle anderthalb Stunden.',
   mech:'reflex'},
  {id:'mond',   logd:5.58479, d:384400,  name:'Mond', short:'Mond',
   desc:'Der einzige natürliche Begleiter der Erde. Er erzeugt kein eigenes Licht und reflektiert nur rund ein Zehntel dessen, was ihn trifft.',
   mech:'reflex'},
  {id:'venus',  logd:7.57978, d:38e6,    name:'Venus', short:'Venus',
   desc:'Hier bei größter Erdnähe. Je nach Bahnlage steht sie auch bis zu 261 Millionen Kilometer entfernt.',
   mech:'reflex'},
  {id:'sonne',  logd:8.17493, d:149.6e6, name:'Sonne', short:'Sonne',
   desc:'Ein Stern, und zwar der nächste. In seinem Kern verschmelzen Atomkerne zu schwereren; die frei werdende Energie verlässt die Oberfläche als Strahlung.',
   mech:'fusion'},
  {id:'neptun', logd:9.65321, d:4.5e9,   name:'Neptun', short:'Neptun',
   desc:'Der äußerste Planet, bei größter Erdnähe. Alles, was wir bis hierhin gesehen haben, liegt jetzt praktisch auf der Bodenlinie.',
   mech:'reflex'},
  {id:'alpha',  logd:13.61644,d:4.134e13,name:'Alpha-Centauri-System', short:'Alpha Centauri',
   desc:'Das nächste Sternsystem: drei Sonnen, die einander umkreisen. Ihr Licht war über vier Jahre unterwegs, bevor es dein Auge erreicht.',
   mech:'fusion'}
];

const Journey = (function(){
  const H = 470, TOP = 20, BOT = 450, SPAN_PX = BOT - TOP;
  let slider, scene, gAir, gEarth, gObj, gFrame, axis, stations;
  let elName, elDesc, elDist, elLight, elMech, elNote;
  let logd = 1;

  function yPx(dist, d){
    const bottom = -0.4 * d, span = 2.8 * d;
    return BOT - (dist - bottom) / span * SPAN_PX;
  }
  function niceStep(v){
    const e = Math.pow(10, Math.floor(Math.log10(v)));
    const m = v / e;
    return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e;
  }

  function drawScene(){
    const d = Math.pow(10, logd);
    const span = 2.8 * d;
    const kmPerPx = span / SPAN_PX;
    gAir.textContent = ''; gEarth.textContent = ''; gObj.textContent = ''; gFrame.textContent = '';

    /* Erde — maßstäblich; Radius bei extremer Nähe begrenzt, damit die
       Zahlen handhabbar bleiben (die Krümmung ist dort ohnehin unsichtbar) */
    const surfaceY = yPx(0, d);
    let rE = R_EARTH / kmPerPx;
    const clamped = rE > 40000;
    if (clamped) rE = 40000;
    const cyE = surfaceY + rE;

    const airPx = 130 / kmPerPx;
    if (airPx > 0.6){
      /* Verlauf in Nutzerkoordinaten — sonst greift er bei sehr großen Radien nicht */
      const defs = el('defs', {}, gAir);
      const gr = el('radialGradient', {id:'airLive', gradientUnits:'userSpaceOnUse',
                                       cx:270, cy:cyE, r:(rE + airPx)}, defs);
      const rTot = rE + airPx;
      for (const a of [0, 3, 6, 10, 16, 25, 40, 70, 130]){
        el('stop', {offset:((rE + a/kmPerPx) / rTot).toFixed(5),
                    'stop-color': a < 20 ? '#5C90CC' : '#31548A',
                    'stop-opacity': (0.42 * Math.exp(-a/8.5)).toFixed(4)}, gr);
      }
      el('circle', {cx:270, cy:cyE, r:rE + airPx, fill:'url(#airLive)'}, gAir);
      el('circle', {cx:270, cy:cyE, r:rE + airPx, fill:'none',
                    stroke:'rgba(140,185,235,.25)', 'stroke-width':'.8'}, gAir);
    }
    el('circle', {cx:270, cy:cyE, r:rE, fill:'#1B2740',
                  stroke:'rgba(165,195,235,.65)', 'stroke-width':'1.1'}, gEarth);

    /* Bodenlinie + Beschriftung */
    if (surfaceY > TOP - 20 && surfaceY < BOT + 40){
      /* rechts anschlagen — links stehen die Objektbeschriftungen */
      txt(gEarth, 528, Math.min(surfaceY - 8, BOT - 4), 'Erdoberfläche', 'sv-small', 'end');
    }

    /* Objekte einsortieren, danach eng beieinanderliegende bündeln */
    const bottom = -0.4 * d, top = 2.4 * d;
    const vis = [];
    for (const o of J_OBJ){
      if (o.ground) continue;
      if (o.d < bottom || o.d > top) continue;
      vis.push({o:o, y:yPx(o.d, d)});
    }
    vis.sort(function(a,b){ return a.y - b.y; });

    const groups = [];
    for (const v of vis){
      const g = groups[groups.length-1];
      if (g && Math.abs(g.y - v.y) < 13) { g.items.push(v.o); g.y = (g.y + v.y)/2; }
      else groups.push({y:v.y, items:[v.o]});
    }

    for (const g of groups){
      const single = g.items.length === 1;
      const o = g.items[0];
      /* Höhenband, wenn vorhanden und breit genug */
      if (single && o.band){
        const y1 = yPx(o.band[1], d), y2 = yPx(o.band[0], d);
        if (y2 - y1 > 1.2){
          el('rect', {x:0, y:y1, width:540, height:(y2-y1),
                      fill:MECH[o.mech].color, opacity:'.12'}, gObj);
        }
      }
      el('line', {x1:0, y1:g.y, x2:540, y2:g.y,
                  stroke:'rgba(234,230,220,.20)', 'stroke-width':'.7',
                  'stroke-dasharray':'2 4'}, gObj);
      const col = single && o.mech ? MECH[o.mech].color : 'rgba(234,230,220,.75)';
      el('circle', {cx:64, cy:g.y, r:single ? 4 : 3, fill:col}, gObj);
      const label = single ? o.name : g.items.map(function(i){ return i.short; }).join(' · ');
      txt(gObj, 78, g.y - 5, label, 'sv-name');
      txt(gObj, 78, g.y + 9, single ? fmtDist(o.d) : 'von hier aus praktisch am Boden', 'sv-num');
    }

    /* Bildmitte = aktuelle Entfernung */
    el('line', {x1:0, y1:235, x2:540, y2:235, stroke:'var(--gold)',
                'stroke-width':'.9', opacity:'.55'}, gFrame);
    el('circle', {cx:64, cy:235, r:3.2, fill:'none', stroke:'var(--gold)', 'stroke-width':'1.2'}, gFrame);

    /* Maßstabsbalken: macht die lineare Skala des Ausschnitts explizit */
    const stepKm = niceStep(span / 4);
    const stepPx = stepKm / kmPerPx;
    const bx = 505, by = 400;
    el('path', {d:'M'+(bx-5)+','+by+' H'+(bx+5)+' M'+bx+','+by+' V'+(by-stepPx)+
                   ' M'+(bx-5)+','+(by-stepPx)+' H'+(bx+5),
                stroke:'rgba(234,230,220,.55)', 'stroke-width':'1', fill:'none'}, gFrame);
    txt(gFrame, bx - 10, by - stepPx/2 + 3, fmtDist(stepKm), 'sv-tick', 'end');

    document.getElementById('j-scalenote').textContent =
      'Ausschnitt: ' + fmtDist(span) + ' Höhe. Innerhalb des Bildes sind die Abstände maßstäblich, ' +
      'die Erde ebenso' + (clamped ? ' (ihre Krümmung ist bei dieser Nähe unmerklich)' : '') +
      '. Die Objekte selbst sind als Marken eingezeichnet, nicht in ihrer Größe.';
  }

  function nearest(){
    let best = null, bd = 1e9;
    for (const o of J_OBJ){
      const dd = Math.abs(o.logd - logd);
      if (dd < bd){ bd = dd; best = o; }
    }
    return bd < 0.055 ? best : null;
  }

  function drawPanel(){
    const d = Math.pow(10, logd);
    const o = nearest();
    if (o){
      elName.textContent = o.name;
      elDesc.textContent = o.desc;
      elDist.innerHTML = o.ground ? '0 km <span class="sub">— Ausgangspunkt</span>'
                       : o.band ? fmtDist(o.band[0]) + ' bis ' + fmtDist(o.band[1])
                       : fmtDist(o.d);
      elLight.textContent = o.ground ? '—'
                          : o.band ? fmtLightRange(o.band[0], o.band[1])
                          : fmtLight(o.d);
      if (o.mech){
        elMech.textContent = MECH[o.mech].label;
        elMech.style.color = MECH[o.mech].color;
      } else { elMech.textContent = '—'; elMech.style.color = ''; }
    } else {
      let below = null, above = null;
      for (const q of J_OBJ){
        if (q.logd < logd && (!below || q.logd > below.logd)) below = q;
        if (q.logd > logd && (!above || q.logd < above.logd)) above = q;
      }
      elName.textContent = 'Unterwegs';
      elDesc.textContent = below && above
        ? 'Zwischen ' + below.name + ' und ' + above.name + '. Hier ist nichts, was mit bloßem Auge zu sehen wäre.'
        : 'Jenseits der letzten Station.';
      elDist.textContent = fmtDist(d);
      elLight.textContent = fmtLight(d);
      elMech.textContent = '—'; elMech.style.color = '';
    }
    for (const b of stations) b.setAttribute('aria-current', String(o && b.dataset.id === o.id));
    drawAxisMark();
  }

  function ax(l){ return 22 + (l - 1) / 13 * 956; }

  function buildAxis(){
    axis.textContent = '';
    const g = el('g', {}, axis);
    el('line', {x1:22, y1:22, x2:978, y2:22, stroke:'rgba(234,230,220,.34)', 'stroke-width':'1'}, g);
    for (let l = 1; l <= 14; l++){
      const major = (l % 2 === 0);
      el('line', {x1:ax(l), y1:22, x2:ax(l), y2:major ? 29 : 26,
                  stroke:'rgba(234,230,220,.3)', 'stroke-width':'.8'}, g);
    }
    const narrow = window.innerWidth < 780;
    const labs = narrow
      ? [[2,'100 km'],[6,'1 Mio. km'],[10,'10 Mrd. km'],[13,'10 Bio. km']]
      : [[2,'100 km'],[4,'10.000 km'],[6,'1 Mio. km'],[8,'100 Mio. km'],
         [10,'10 Mrd. km'],[12,'1 Bio. km']];
    for (const p of labs) txt(g, ax(p[0]), 42, p[1], 'sv-tick', 'middle');
    for (const o of J_OBJ){
      if (o.ground) continue;
      el('circle', {cx:ax(o.logd), cy:22, r:2.6,
                    fill:o.mech ? MECH[o.mech].color : 'var(--paper)'}, g);
    }
    Journey.mark = el('path', {d:'M0,0', fill:'var(--gold)'}, axis);
  }
  function drawAxisMark(){
    const x = ax(logd);
    Journey.mark.setAttribute('d', 'M'+x+',14 l5,-8 h-10 Z');
  }

  function set(v, fromSlider){
    logd = clamp(v, 1, 14);
    if (!fromSlider) slider.value = String(logd);
    slider.setAttribute('aria-valuetext', fmtDist(Math.pow(10, logd)));
    drawScene(); drawPanel();
  }

  function init(){
    slider  = document.getElementById('j-slider');
    scene   = document.getElementById('j-scene');
    gAir    = document.getElementById('j-air');
    gEarth  = document.getElementById('j-earth');
    gObj    = document.getElementById('j-objects');
    gFrame  = document.getElementById('j-frame');
    axis    = document.getElementById('j-axis');
    elName  = document.getElementById('j-name');
    elDesc  = document.getElementById('j-desc');
    elDist  = document.getElementById('j-dist');
    elLight = document.getElementById('j-light');
    elMech  = document.getElementById('j-mech');

    const box = document.getElementById('j-stations');
    stations = J_OBJ.map(function(o){
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = o.short; b.dataset.id = o.id;
      b.addEventListener('click', function(){ set(o.logd); });
      box.appendChild(b);
      return b;
    });

    slider.addEventListener('input', function(){ set(parseFloat(slider.value), true); });
    sliderKeys(slider, 0.25, 1);   // Pfeil: Vierteldekade, Bild auf/ab: Zehnerpotenz
    buildAxis();
    set(1);
    let rt;
    window.addEventListener('resize', function(){
      clearTimeout(rt);
      rt = setTimeout(function(){ buildAxis(); drawAxisMark(); drawSizeScale(); }, 180);
    });
  }
  return {init:init, mark:null};
})();

/* ═══════════════════════════════════════════════════════════
   II — WARUM LEUCHTET DAS?
   ═══════════════════════════════════════════════════════════ */
const G_OBJ = [
  {id:'sonne', name:'Sonne', cat:'Selbstleuchtend', mech:'fusion',
   nodes:[['Wasserstoff-','kerne'],['Kernfusion'],['Strahlung','verlässt die Oberfläche'],['Auge']],
   text:'Ein Stern erzeugt sein Licht selbst. In seinem Kern verschmelzen Atomkerne zu schwereren; die dabei frei werdende Energie verlässt die Oberfläche als Strahlung.',
   deep:'Die Energie braucht von der Kernzone bis zur Oberfläche der Sonne sehr lange — sie wird auf dem Weg unzählige Male absorbiert und wieder abgestrahlt. Erst die letzten 150 Millionen Kilometer bis zur Erde legt das Licht in gut acht Minuten zurück.'},
  {id:'mond', name:'Mond', cat:'Reflektiert', mech:'reflex',
   nodes:[['Sonnenlicht'],['Mondoberfläche','wirft rund ein Zehntel zurück'],['Auge']],
   text:'Der Mond leuchtet nicht, er wirft Sonnenlicht zurück. Dabei ist er eine dunkle Welt: Nur etwa ein Zehntel des auftreffenden Lichts wird reflektiert.',
   deep:'Dass er uns trotzdem hell erscheint, liegt allein an seiner Nähe. Welchen Anteil der beleuchteten Seite wir sehen, hängt von seiner Stellung zur Sonne ab — das sind die Mondphasen.'},
  {id:'planet', name:'Planet', cat:'Reflektiert', mech:'reflex',
   nodes:[['Sonnenlicht'],['Wolken oder','Oberfläche'],['Auge']],
   text:'Für Planeten gilt dasselbe wie für den Mond. Bei Venus und Jupiter reflektieren dichte Wolkenschichten, bei Mars die Oberfläche.',
   deep:'Planeten sind daran zu erkennen, dass sie ruhig leuchten statt zu funkeln: Sie erscheinen als winzige Scheibchen, deren Licht die Luftunruhe weniger stark durcheinanderbringt als das eines punktförmigen Sterns.'},
  {id:'meteor', name:'Meteor', cat:'Angeregtes Gas', mech:'stoss',
   nodes:[['Meteoroid','11–72 km/s'],['Stoßheizung','und Ablation, 80–120 km'],['glühendes Gas'],['Auge']],
   text:'Der Körper reibt sich nicht heiß. Er staucht die Luft vor sich zusammen, bis sie glüht, und verdampft dabei von der Oberfläche her. Sichtbar ist die leuchtende Gasspur.',
   deep:'Die verdampften Atome stoßen mit Luftmolekülen zusammen, geben Energie ab und leuchten. Deshalb ist die Spur breiter als der Körper und überlebt ihn oft um Sekundenbruchteile. Erreicht ein Rest den Boden, heißt er Meteorit.'},
  {id:'aurora', name:'Polarlicht', cat:'Angeregtes Gas', mech:'teilchen',
   nodes:[['Sonnenwind'],['Erdmagnetfeld','lenkt zu den Polen'],['Sauerstoff,','Stickstoff'],['Anregung','→ Emission'],['Auge']],
   text:'Geladene Teilchen treffen in großer Höhe auf Sauerstoff und Stickstoff und heben deren Elektronen auf höhere Energiestufen. Beim Zurückfallen geben die Atome die Energie als Licht ab.',
   deep:'Die Farbe verrät die Höhe und das Gas: Grün entsteht an Sauerstoff meist zwischen 100 und 250 Kilometern, Rot an Sauerstoff darüber — bis in etwa 500 Kilometer. Stickstoff steuert Blau und Violett bei.'}
];

const Glow = (function(){
  let svg, picker, catbar, elCat, elText, elDeep;
  let cur = 0;

  function draw(i){
    const o = G_OBJ[i];
    svg.textContent = '';
    const defs = el('defs', {}, svg);
    const t = el('title', {}, svg); t.textContent = 'Wirkkette: ' + o.name;
    const col = MECH[o.mech].color;
    const n = o.nodes.length;
    /* Feste Schrittweite statt gestreckter Kette: So wird die Länge der Kette
       selbst zur Aussage — Reflexion braucht zwei Schritte, das Polarlicht vier. */
    const W = 700, step = 152;
    const x0 = (W - (n - 1) * step) / 2;
    const y = 58;

    for (let k = 0; k < n - 1; k++){
      const a = x0 + k*step, b = x0 + (k+1)*step;
      el('line', {x1:a+21, y1:y, x2:b-21, y2:y, stroke:'rgba(234,230,220,.28)',
                  'stroke-width':'1'}, svg);
      el('path', {d:'M'+(b-27)+','+(y-3.5)+' L'+(b-21)+','+y+' L'+(b-27)+','+(y+3.5),
                  fill:'none', stroke:'rgba(234,230,220,.45)', 'stroke-width':'1'}, svg);
    }
    for (let k = 0; k < n; k++){
      const x = x0 + k*step;
      const last = (k === n - 1);
      if (last){
        el('path', {d:'M'+(x-14)+','+y+' q14,-11 28,0 q-14,11 -28,0 Z', fill:'none',
                    stroke:'var(--paper)', 'stroke-width':'1.2'}, svg);
        el('circle', {cx:x, cy:y, r:3.4, fill:'var(--paper)'}, svg);
      } else {
        el('circle', {cx:x, cy:y, r:15, fill:'rgba(234,230,220,.05)',
                      stroke:col, 'stroke-width':'1.1'}, svg);
        el('circle', {cx:x, cy:y, r:4.5, fill:col, opacity: k===0 ? '.45' : '.9'}, svg);
      }
      const lines = o.nodes[k];
      for (let m = 0; m < lines.length; m++){
        txt(svg, x, y + 34 + m*13, lines[m], m === 0 ? 'sv-name' : 'sv-small', 'middle');
      }
    }

  }

  function select(i){
    cur = i;
    const o = G_OBJ[i];
    picker.forEach(function(b, k){ b.setAttribute('aria-pressed', String(k === i)); });
    elCat.textContent = o.cat;
    elCat.style.color = MECH[o.mech].color;
    elText.textContent = o.text;
    elDeep.textContent = o.deep;
    for (const li of catbar) li.classList.toggle('on', li.dataset.cat === o.cat);
    draw(i);
  }

  function init(){
    svg = document.getElementById('g-chain');
    elCat = document.getElementById('g-cat');
    elText = document.getElementById('g-text');
    elDeep = document.getElementById('g-deep');

    const pb = document.getElementById('g-picker');
    picker = G_OBJ.map(function(o, i){
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = o.name; b.setAttribute('aria-pressed','false');
      b.addEventListener('click', function(){ select(i); });
      pb.appendChild(b); return b;
    });

    const cats = [];
    for (const o of G_OBJ) if (cats.indexOf(o.cat) < 0) cats.push(o.cat);
    const cb = document.getElementById('g-catbar');
    catbar = cats.map(function(c){
      const li = document.createElement('li');
      li.dataset.cat = c;
      const cnt = G_OBJ.filter(function(o){ return o.cat === c; }).length;
      li.innerHTML = c + ' <span class="cnt">' + cnt + ' von 5</span>';
      cb.appendChild(li); return li;
    });

    select(0);
  }
  return {init:init};
})();

/* ═══════════════════════════════════════════════════════════
   III — GRÖSSENVERGLEICH (statisch)
   ═══════════════════════════════════════════════════════════ */
function drawSizeScale(){
  const svg = document.getElementById('s-scale');
  if (!svg) return;
  svg.textContent = '';
  const L0 = -3.5, L1 = 9.5, X0 = 56, X1 = 856, Y = 138;
  function x(l){ return X0 + (l - L0) / (L1 - L0) * (X1 - X0); }

  el('line', {x1:X0, y1:Y, x2:X1, y2:Y, stroke:'rgba(234,230,220,.34)', 'stroke-width':'1'}, svg);
  for (let l = -3; l <= 9; l++){
    const major = (l % 3 === 0);
    el('line', {x1:x(l), y1:Y, x2:x(l), y2:Y + (major ? 7 : 4),
                stroke:'rgba(234,230,220,.3)', 'stroke-width':'.8'}, svg);
  }
  const labs = [[-3,'1 mm'],[0,'1 m'],[3,'1 km'],[6,'1.000 km'],[9,'1 Mio. km']];
  for (const p of labs) txt(svg, x(p[0]), Y + 22, p[1], 'sv-tick', 'middle');

  /* Meteoroid als Band, weil es eine Spanne ist */
  el('line', {x1:x(-3), y1:Y-14, x2:x(-1), y2:Y-14, stroke:'var(--ember)',
              'stroke-width':'3', 'stroke-linecap':'round'}, svg);
  el('line', {x1:x(-3), y1:Y-18, x2:x(-3), y2:Y-10, stroke:'var(--ember)', 'stroke-width':'1.2'}, svg);
  el('line', {x1:x(-1), y1:Y-18, x2:x(-1), y2:Y-10, stroke:'var(--ember)', 'stroke-width':'1.2'}, svg);
  txt(svg, x(-3)-4, Y-38, 'Meteoroid', 'sv-name');
  txt(svg, x(-3)-4, Y-25, '1 mm bis etwa 10 cm', 'sv-num');

  const marks = [
    {l:0.23,  r:3,  c:'var(--paper)',  n:'Mensch', s:'1,7 m',        up:50},
    {l:6.541, r:5,  c:'var(--silver)', n:'Mond',   s:'3.475 km',     up:110},
    {l:7.105, r:6,  c:'var(--silver)', n:'Erde',   s:'12.742 km',    up:50},
    {l:9.143, r:11, c:'var(--gold)',   n:'Sonne',  s:'1,39 Mio. km', up:110}
  ];
  for (const m of marks){
    el('line', {x1:x(m.l), y1:Y-4, x2:x(m.l), y2:Y-m.up+8,
                stroke:'rgba(234,230,220,.2)', 'stroke-width':'.7'}, svg);
    el('circle', {cx:x(m.l), cy:Y-m.up-m.r, r:m.r, fill:m.c}, svg);
    txt(svg, x(m.l)+m.r+8, Y-m.up-m.r-2, m.n, 'sv-name');
    txt(svg, x(m.l)+m.r+8, Y-m.up-m.r+11, m.s, 'sv-num');
  }
}

/* ═══════════════════════════════════════════════════════════
   IV — FINSTERNIS-SIMULATION
   ═══════════════════════════════════════════════════════════ */
const ANG_SOL_PARTIAL = deg(Math.asin(LIM_SOL_PARTIAL / A_MOON));   // 1,475°
const ANG_SOL_CENTRAL = deg(Math.asin(LIM_SOL_CENTRAL / A_MOON));   // 0,951°
const ANG_UMB         = deg(Math.asin(UMB_AT_MOON   / A_MOON));     // 0,699°
const ANG_PEN         = deg(Math.asin(PEN_AT_MOON   / A_MOON));     // 1,238°

/* Radius des Erdkernschattens in der Entfernung s hinter der Erde */
function umbraAt(s){ return R_EARTH - (R_SUN - R_EARTH) * s / D_SUN; }

/* Mondscheibe, wie sie von der Erde aus erscheint. xp = −1 Neumond … +1 Vollmond
   bestimmt die Breite der Sichel, waxing die Seite: zunehmend rechts, abnehmend
   links (Anblick von der Nordhalbkugel). Ohne diese Unterscheidung sähen
   zunehmende und abnehmende Sichel gleicher Breite identisch aus. */
function moonPhasePath(cx, cy, r, xp, waxing){
  const rx = r * Math.abs(xp);
  const arc1 = waxing ? 1 : 0;                      // beleuchteter Halbkreis
  const arc2 = ((xp > 0) === !!waxing) ? 1 : 0;     // Lichtgrenze
  return 'M' + cx + ',' + (cy - r) +
         ' A' + r + ',' + r + ' 0 0,' + arc1 + ' ' + cx + ',' + (cy + r) +
         ' A' + rx.toFixed(2) + ',' + r + ' 0 0,' + arc2 + ' ' + cx + ',' + (cy - r) + ' Z';
}

const Eclipse = (function(){
  let orbit, sky, seasonbar, sliderU, sliderS, outU, outS, phaseDisc;
  let elPhase, elVerdict, elLab1, elVal1, elVal2, elScale, elSkyCap, elHyp;
  let btnTop, btnSide, btnReal, btnZero;
  let u = 90, lamS = 90, view = 'top', inc = INC_DEG;
  let dragging = false;

  /* ── Geometrie ─────────────────────────────────────────────
     Aufsteigender Knoten fest bei ekliptikaler Länge 0.
     u    = Bahnwinkel des Mondes ab dem aufsteigenden Knoten
     lamS = ekliptikale Länge der Sonne (Jahreslauf)
     Zeichenbasis: Sonne links, also Xd = −ŝ.
     xp > 0 bedeutet sonnenabgewandt (Vollmondseite).
     ──────────────────────────────────────────────────────── */
  function state(uDeg, lamDeg, iDeg){
    const ur = rad(uDeg), lr = rad(lamDeg), ir = rad(iDeg);
    const mx = Math.cos(ur), my = Math.sin(ur)*Math.cos(ir), mz = Math.sin(ur)*Math.sin(ir);
    const cl = Math.cos(lr), sl = Math.sin(lr);
    const xp = -(mx*cl + my*sl);
    const yp =  (mx*sl - my*cl);
    const zp =  mz;
    return {
      xp:xp, yp:yp, zp:zp,
      sigma: deg(Math.acos(clamp(-xp, -1, 1))),        // Winkelabstand zur Sonne
      miss : A_MOON * Math.hypot(yp, zp),              // Abstand zur Schattenachse, km
      beta : deg(Math.asin(clamp(zp, -1, 1))),         // ekliptikale Breite
      elong: norm360(deg(Math.atan2(my, mx)) - lamDeg) // östliche Elongation
    };
  }

  /* Ort des Mondes am Himmel, bezogen auf die Sonne (solar)
     bzw. auf den Gegenpunkt der Sonne (Vollmond) — in Grad */
  function skyOffset(uDeg, solar){
    const s = state(uDeg, lamS, inc);
    const lamM = deg(Math.atan2(Math.sin(rad(uDeg))*Math.cos(rad(inc)), Math.cos(rad(uDeg))));
    let dl = norm360(lamM - lamS - (solar ? 0 : 180));
    if (dl > 180) dl -= 360;
    return {dx: dl * Math.cos(rad(s.beta)), dy: s.beta, st: s};
  }

  function verdict(st){
    if (st.xp < 0){
      if (st.miss < LIM_SOL_CENTRAL)
        return {k:'hit', t:'Sonnenfinsternis',
                s:'Die Schattenachse trifft die Erde — dort steht die Sonne total oder ringförmig verdeckt.'};
      if (st.miss < LIM_SOL_PARTIAL)
        return {k:'hit', t:'Partielle Sonnenfinsternis',
                s:'Der Kernschatten geht an der Erde vorbei, der Halbschatten streift sie.'};
    } else {
      if (st.miss < LIM_LUN_TOTAL)
        return {k:'hit-l', t:'Totale Mondfinsternis',
                s:'Der Mond steht vollständig im Kernschatten der Erde.'};
      if (st.miss < LIM_LUN_UMBRAL)
        return {k:'hit-l', t:'Partielle Mondfinsternis',
                s:'Ein Teil des Mondes taucht in den Kernschatten ein.'};
      if (st.miss < LIM_LUN_PENUM)
        return {k:'', t:'Halbschattenfinsternis',
                s:'Der Mond läuft durch den Halbschatten — mit bloßem Auge kaum wahrnehmbar.'};
    }
    return {k:'', t:'Keine Finsternis', s:''};
  }

  function phaseName(st){
    const e = st.elong;
    if (st.sigma < 7)   return 'Neumond';
    if (st.sigma > 173) return 'Vollmond';
    if (e < 83)  return 'Zunehmende Sichel';
    if (e < 97)  return 'Erstes Viertel';
    if (e < 173) return 'Zunehmender Mond';
    if (e < 187) return 'Vollmond';
    if (e < 263) return 'Abnehmender Mond';
    if (e < 277) return 'Letztes Viertel';
    return 'Abnehmende Sichel';
  }

  /* Bildgeometrie je Ansicht — die Seitenansicht braucht ein flaches Format,
     weil eine Neigung von 5,1° nun einmal wenig Höhe belegt */
  function geom(){
    return view === 'top'
      ? {cx:430, cy:240, R:186, vbW:700, vbH:490}
      : {cx:400, cy:130, R:280, vbW:700, vbH:240};
  }

  /* ── Bahnansicht ── */
  function drawOrbit(){
    orbit.textContent = '';
    const ttl = el('title', {}, orbit); ttl.textContent = 'Mondbahn um die Erde';
    const dsc = el('desc', {}, orbit);
    const st = state(u, lamS, inc);
    const top = (view === 'top');
    const G = geom(), cx = G.cx, cy = G.cy, R = G.R;
    const rE = R * R_EARTH / A_MOON;
    orbit.setAttribute('viewBox', '0 0 ' + G.vbW + ' ' + G.vbH);

    function P(uu){
      const s = state(uu, lamS, inc);
      return [cx + s.xp*R, cy - (top ? s.yp : s.zp)*R];
    }

    /* Die Sonne wird bewusst nicht gezeichnet: Im Maßstab dieser Bahn läge ihr
       Rand rund 71.000 Pixel links außerhalb des Bildes. Eine trotzdem
       eingezeichnete Sonnenscheibe wäre 53-mal zu groß und stünde im Widerspruch
       zu dem Schattenkegel, der aus den wirklichen Werten gerechnet ist.
       Gezeichnet wird darum nur, was stimmt: praktisch paralleles Sonnenlicht. */
    function sunlight(xa, xb, offs){
      for (const dy of offs){
        el('line', {x1:xa, y1:cy+dy, x2:xb-7, y2:cy+dy, stroke:'var(--gold)',
                    'stroke-width':'.8', opacity:'.34'}, orbit);
        el('path', {d:'M'+(xb-11)+','+(cy+dy-3)+' L'+xb+','+(cy+dy)+' L'+(xb-11)+','+(cy+dy+3),
                    fill:'none', stroke:'var(--gold)', 'stroke-width':'.8', opacity:'.55'}, orbit);
      }
    }
    if (top){
      sunlight(20, 232, [-132, -66, 0, 66, 132]);
      txt(orbit, 20, cy + 170, 'Sonnenlicht', 'sv-small');
      txt(orbit, 20, cy + 184, 'Die Sonne steht 390-mal weiter entfernt als der Mond', 'sv-small');
      txt(orbit, 20, cy + 197, 'und liegt weit außerhalb des Bildes.', 'sv-small');
      txt(orbit, 100, 28, 'Aufsicht auf die Erdbahnebene — die Neigung ist hier unsichtbar', 'sv-small');
    } else {
      sunlight(16, 100, [-70, 0, 70]);
      txt(orbit, 16, cy + 86, 'Sonnenlicht — die Sonne liegt weit', 'sv-small');
      txt(orbit, 16, cy + 99, 'links außerhalb des Bildes', 'sv-small');
      el('line', {x1:100, y1:cy, x2:692, y2:cy, stroke:'rgba(234,230,220,.28)',
                  'stroke-width':'.8', 'stroke-dasharray':'5 4'}, orbit);
      txt(orbit, 692, cy + 34, 'Ebene der Erdbahn', 'sv-small', 'end');
      txt(orbit, 100, 28, inc > 0 ? 'Seitenansicht — Bahnneigung 5,1°, maßstäblich'
                                  : 'Seitenansicht — Bahnneigung 0°, hypothetisch', 'sv-small');
    }

    /* Bahn */
    let d = '';
    for (let k = 0; k <= 180; k++){
      const p = P(k*2);
      d += (k ? 'L' : 'M') + p[0].toFixed(2) + ',' + p[1].toFixed(2);
    }
    el('path', {d:d + 'Z', fill:'none', stroke:'var(--silver)', 'stroke-width':'1.1',
                opacity:'.7'}, orbit);

    /* Knotenlinie */
    const n1 = P(0), n2 = P(180);
    el('line', {x1:n1[0], y1:n1[1], x2:n2[0], y2:n2[1], stroke:'rgba(234,230,220,.30)',
                'stroke-width':'.9', 'stroke-dasharray':'3 3'}, orbit);
    for (const p of [n1, n2]){
      el('circle', {cx:p[0], cy:p[1], r:3.6, fill:'#0B111C',
                    stroke:'var(--paper)', 'stroke-width':'1.1'}, orbit);
      txt(orbit, p[0], p[1] + (top ? -11 : 16), 'Knoten', 'sv-small', 'middle');
    }

    /* Kernschatten der Erde, maßstäblich (er ist wirklich so dünn) */
    const sEnd = Math.min(R * 1.55, 688 - cx);
    const wEnd = umbraAt(sEnd / R * A_MOON) / A_MOON * R;
    el('path', {d:'M'+cx+','+(cy-rE)+' L'+(cx+sEnd)+','+(cy-wEnd)+
                   ' L'+(cx+sEnd)+','+(cy+wEnd)+' L'+cx+','+(cy+rE)+' Z',
                fill:'#04060B', stroke:'rgba(227,134,99,.55)', 'stroke-width':'.8'}, orbit);
    txt(orbit, Math.min(cx + sEnd, 690), cy + 17, 'Kernschatten der Erde', 'sv-small', 'end');

    /* Schattenachse des Mondes */
    const mp = P(u);
    el('line', {x1:mp[0], y1:mp[1], x2:mp[0] + R*1.05, y2:mp[1],
                stroke:'var(--gold)', 'stroke-width':'.9', 'stroke-dasharray':'4 3',
                opacity:'.75'}, orbit);
    txt(orbit, mp[0] + 20, mp[1] - 9, 'Schattenachse des Mondes', 'sv-small');

    /* Erde — maßstäblich zur Bahn */
    el('circle', {cx:cx, cy:cy, r:11, fill:'none', stroke:'rgba(234,230,220,.3)',
                  'stroke-width':'.7'}, orbit);
    el('circle', {cx:cx, cy:cy, r:Math.max(rE, 1.5), fill:'#5B7BA8',
                  stroke:'#A9C0DE', 'stroke-width':'.6'}, orbit);
    txt(orbit, cx, cy - 15, 'Erde', 'sv-small', 'middle');

    /* Mond: im Bahnbild ist stets die sonnenzugewandte Hälfte beleuchtet */
    el('circle', {cx:mp[0], cy:mp[1], r:6.5, fill:'#0D111C',
                  stroke:'#8A94AA', 'stroke-width':'.8'}, orbit);
    el('path', {d:'M'+mp[0]+','+(mp[1]-6.5)+' A6.5,6.5 0 0,0 '+mp[0]+','+(mp[1]+6.5)+' Z',
                fill:'#D9E2EE', opacity:'.95'}, orbit);
    el('circle', {cx:mp[0], cy:mp[1], r:13, fill:'none', stroke:'var(--gold)',
                  'stroke-width':'1', opacity: dragging ? '.95' : '.45'}, orbit);
    txt(orbit, mp[0], mp[1] - 23, 'Mond', 'sv-small', 'middle');
    Eclipse.handle = el('circle', {cx:mp[0], cy:mp[1], r:22, fill:'transparent',
                                   style:'cursor:grab;touch-action:none'}, orbit);

    /* Abweichung von der Ekliptik in Erdradien */
    if (!top){
      const off = Math.abs(st.zp) * R;
      if (off > 4){
        const yEnd = cy - st.zp * R, dir = Math.sign(cy - yEnd) || 1;
        el('line', {x1:cx - 40, y1:cy, x2:cx - 40, y2:yEnd,
                    stroke:'rgba(234,230,220,.38)', 'stroke-width':'.8'}, orbit);
        el('path', {d:'M'+(cx-43)+','+(yEnd + dir*4)+' L'+(cx-40)+','+yEnd+
                       ' L'+(cx-37)+','+(yEnd + dir*4),
                    fill:'none', stroke:'rgba(234,230,220,.38)', 'stroke-width':'.8'}, orbit);
        txt(orbit, cx - 40, yEnd + (st.zp > 0 ? -8 : 15),
            num(st.miss/R_EARTH, 1) + ' Erdradien', 'sv-small', 'middle');
      }
    }

    elScale.textContent =
      'Erde und ihr Kernschatten sind maßstäblich zur Mondbahn gezeichnet '
      + '(Erdradius 6.371 km bei 384.400 km Bahnradius). Der Mond ist als Marke vergrößert. '
      + 'Die Sonne ist nicht gezeichnet: Sie läge in diesem Maßstab weit außerhalb des Bildes, '
      + 'ihr Licht trifft praktisch parallel ein. Kreisförmige Bahnen, mittlere Abstände.';
    dsc.textContent = 'Mond bei ' + Math.round(u) + ' Grad Bahnwinkel. '
      + phaseName(st) + '. ' + verdict(st).t + '.';
  }

  /* ── Winkelgetreues Himmelsbild ── */
  function drawSky(){
    sky.textContent = '';
    const ttl = el('title', {}, sky); ttl.textContent = 'Winkelgetreue Ansicht';
    const dsc = el('desc', {}, sky);
    const st = state(u, lamS, inc);
    const solar = st.xp < 0;
    const CX = 120, CY = 118, PPD = 18.8;     // Bildfeld ±6,3°: der Mond passt auch bei 5,15° hinein

    el('rect', {x:0, y:0, width:240, height:240, fill:'#05070C'}, sky);
    el('line', {x1:0, y1:CY, x2:240, y2:CY, stroke:'rgba(234,230,220,.16)', 'stroke-width':'.7'}, sky);

    /* Bahnspur des Mondes relativ zur Sonne bzw. zum Gegenpunkt */
    const segs = []; let cur = [];
    for (let k = -140; k <= 140; k++){
      const uu = u + k*0.7;
      const o = skyOffset(uu, solar);
      const px = CX + o.dx*PPD, py = CY - o.dy*PPD;
      const ok = ((o.st.xp < 0) === solar) && px > -30 && px < 270 && py > -30 && py < 270;
      if (!ok){ if (cur.length > 1) segs.push(cur); cur = []; continue; }
      cur.push(px.toFixed(1) + ',' + py.toFixed(1));
    }
    if (cur.length > 1) segs.push(cur);
    for (const sg of segs)
      el('path', {d:'M' + sg.join('L'), fill:'none', stroke:'var(--silver)',
                  'stroke-width':'.9', 'stroke-dasharray':'3 2.5', opacity:'.65'}, sky);

    if (solar){
      el('circle', {cx:CX, cy:CY, r:ANG_SOL_PARTIAL*PPD, fill:'none', stroke:'var(--gold)',
                    'stroke-width':'.9', 'stroke-dasharray':'3 3', opacity:'.6'}, sky);
      el('circle', {cx:CX, cy:CY, r:ANG_SOL_CENTRAL*PPD, fill:'none', stroke:'var(--gold)',
                    'stroke-width':'.7', opacity:'.28'}, sky);
      el('circle', {cx:CX, cy:CY, r:SUN_ANG_R*PPD*3, fill:'var(--gold)', opacity:'.12'}, sky);
      el('circle', {cx:CX, cy:CY, r:SUN_ANG_R*PPD, fill:'#F3CE86'}, sky);
    } else {
      el('circle', {cx:CX, cy:CY, r:ANG_PEN*PPD, fill:'#0E141F',
                    stroke:'rgba(234,230,220,.2)', 'stroke-width':'.7'}, sky);
      el('circle', {cx:CX, cy:CY, r:ANG_UMB*PPD, fill:'#04060B',
                    stroke:'rgba(227,134,99,.55)', 'stroke-width':'.9'}, sky);
    }
    /* Maßstabsbalken: 1 Grad */
    el('line', {x1:224 - PPD, y1:226, x2:224, y2:226, stroke:'var(--paper)',
                'stroke-width':'1.1', opacity:'.6'}, sky);
    txt(sky, 224, 219, '1°', 'sv-small', 'end');

    const o = skyOffset(u, solar);
    const mx = CX + o.dx*PPD, my = CY - o.dy*PPD;
    if (mx > -12 && mx < 252 && my > -12 && my < 252){
      el('circle', {cx:mx, cy:my, r:MOON_ANG_R*PPD + 5, fill:'none',
                    stroke:'var(--paper)', 'stroke-width':'.7', opacity:'.5'}, sky);
      el('circle', {cx:mx, cy:my, r:MOON_ANG_R*PPD, fill:'#D9E2EE'}, sky);
    } else {
      const ex = mx < 0 ? 12 : 228;
      el('path', {d:'M'+ex+','+clamp(my,14,226)+' l'+(mx<0?11:-11)+',-5.5 v11 Z',
                  fill:'var(--paper)', opacity:'.55'}, sky);
    }

    elSkyCap.textContent = (solar ? 'Sonne und Mond am Himmel. ' : 'Erdschatten und Mond. ') + (solar
      ? 'Sonnenscheibe (0,53°) und Mondscheibe (0,52°) in wahrer Winkelgröße und wahrem '
        + 'Winkelabstand. Innerhalb des gestrichelten Kreises ist irgendwo auf der Erde eine '
        + 'Sonnenfinsternis zu sehen. Gepunktet: die Bahn des Mondes am Himmel.'
      : 'Kernschatten der Erde in Mondentfernung (Radius 0,70°), außen der Halbschatten, dazu '
        + 'die Mondscheibe (0,52°) in wahrer Winkelgröße. Gepunktet: die Bahn des Mondes.');
    dsc.textContent = 'Winkelabstand ' + num(solar ? st.sigma : 180 - st.sigma, 2) + ' Grad.';
  }

  /* ── Mondphase im Panel ── */
  function drawPhase(st){
    phaseDisc.textContent = '';
    const tp = el('title', {}, phaseDisc);
    tp.textContent = phaseName(st) + ', von der Nordhalbkugel gesehen';
    el('circle', {cx:22, cy:22, r:16, fill:'#0D111C',
                  stroke:'rgba(234,230,220,.28)', 'stroke-width':'.9'}, phaseDisc);
    el('path', {d:moonPhasePath(22, 22, 16, st.xp, st.elong < 180), fill:'#E4E9F1'}, phaseDisc);
  }

  /* ── Saisonband ── */
  function drawSeasons(){
    seasonbar.textContent = '';
    const W = 400;
    el('rect', {x:0, y:5, width:W, height:9, fill:'rgba(234,230,220,.08)'}, seasonbar);
    let run = null;
    for (let l = 0; l <= 360; l++){
      let best = 1e9;
      for (let uu = 0; uu < 360; uu += 1){
        const s = state(uu, l, inc);
        if (s.xp < 0 && s.miss < best) best = s.miss;
      }
      const on = best < LIM_SOL_PARTIAL;
      if (on && run === null) run = l;
      if ((!on || l === 360) && run !== null){
        el('rect', {x:run/360*W, y:5, width:Math.max((l-run)/360*W, 1.5), height:9,
                    fill:'var(--gold)', opacity:'.7'}, seasonbar);
        run = null;
      }
    }
    Eclipse.seasonMark = el('path', {d:'M0,0', fill:'var(--paper)', stroke:'var(--paper)',
                                     'stroke-width':'1.1'}, seasonbar);
    updateSeasonMark();
  }
  function updateSeasonMark(){
    if (!Eclipse.seasonMark) return;
    const x = lamS/360*400;
    Eclipse.seasonMark.setAttribute('d', 'M'+x+',3 l4,-3 h-8 Z M'+x+',3 V16');
  }

  function update(){
    const st = state(u, lamS, inc);
    const v = verdict(st);
    elPhase.textContent = phaseName(st);
    elVerdict.textContent = v.t + (v.s ? ' — ' + v.s : '');
    elVerdict.className = 'verdict ' + v.k;
    elLab1.textContent = st.xp < 0
      ? 'Schattenachse verfehlt die Erdmitte um'
      : 'Mond neben der Schattenachse der Erde';
    elVal1.innerHTML = num(st.miss, 0) + ' km <span class="sub">= '
      + num(st.miss/R_EARTH, 1) + ' Erdradien</span>';
    elVal2.innerHTML = num(Math.abs(st.beta), 2) + '° <span class="sub">'
      + (Math.abs(st.beta) < 0.005 ? 'in der Ebene' : (st.beta > 0 ? 'nördlich' : 'südlich'))
      + '</span>';
    outU.textContent = Math.round(u) + '°';
    outS.textContent = Math.round(lamS) + '°';
    sliderU.setAttribute('aria-valuetext', Math.round(u) + ' Grad — ' + phaseName(st) + ', ' + v.t);
    sliderS.setAttribute('aria-valuetext', Math.round(lamS) + ' Grad im Jahreslauf');
    drawOrbit(); drawSky(); drawPhase(st); updateSeasonMark();
  }

  function setView(v){
    view = v;
    btnTop.setAttribute('aria-pressed', String(v === 'top'));
    btnSide.setAttribute('aria-pressed', String(v === 'side'));
    update();
  }
  function setTilt(t){
    inc = t;
    btnReal.setAttribute('aria-pressed', String(t > 0));
    btnZero.setAttribute('aria-pressed', String(t === 0));
    elHyp.hidden = (t > 0);
    drawSeasons(); update();
  }

  function initDrag(){
    orbit.addEventListener('pointerdown', function(e){
      if (e.target !== Eclipse.handle) return;
      dragging = true;
      try { orbit.setPointerCapture(e.pointerId); } catch(x){}
      e.preventDefault();
      update();
    });
    orbit.addEventListener('pointermove', function(e){
      if (!dragging) return;
      const r = orbit.getBoundingClientRect();
      const top = (view === 'top');
      const gg = geom();
      const vx = (e.clientX - r.left) / r.width * gg.vbW;
      const vy = (e.clientY - r.top) / r.height * gg.vbH;
      const G = geom(), cx = G.cx, cy = G.cy, R = G.R;
      let best = u, bd = Infinity;
      for (let k = 0; k < 720; k++){
        const uu = k * 0.5;
        const s = state(uu, lamS, inc);
        const px = cx + s.xp*R, py = cy - (top ? s.yp : s.zp)*R;
        const dd = (px-vx)*(px-vx) + (py-vy)*(py-vy);
        if (dd < bd){ bd = dd; best = uu; }
      }
      u = best; sliderU.value = String(u); update();
    });
    function stop(e){
      if (!dragging) return;
      dragging = false;
      try { orbit.releasePointerCapture(e.pointerId); } catch(x){}
      update();
    }
    orbit.addEventListener('pointerup', stop);
    orbit.addEventListener('pointercancel', stop);
  }

  function init(){
    orbit = document.getElementById('e-orbit');
    sky = document.getElementById('e-sky');
    seasonbar = document.getElementById('e-seasonbar');
    sliderU = document.getElementById('e-u');
    sliderS = document.getElementById('e-s');
    outU = document.getElementById('e-u-val');
    outS = document.getElementById('e-s-val');
    phaseDisc = document.getElementById('e-phasedisc');
    elPhase = document.getElementById('e-phase');
    elVerdict = document.getElementById('e-verdict');
    elLab1 = document.getElementById('e-lab1');
    elVal1 = document.getElementById('e-val1');
    elVal2 = document.getElementById('e-val2');
    elScale = document.getElementById('e-scalenote');
    elSkyCap = document.getElementById('e-skycap');
    elHyp = document.getElementById('e-hyp');
    btnTop = document.getElementById('e-view-top');
    btnSide = document.getElementById('e-view-side');
    btnReal = document.getElementById('e-tilt-real');
    btnZero = document.getElementById('e-tilt-zero');

    sliderU.addEventListener('input', function(){ u = parseFloat(sliderU.value); update(); });
    sliderS.addEventListener('input', function(){ lamS = parseFloat(sliderS.value); update(); });
    sliderKeys(sliderU, 2, 15);
    sliderKeys(sliderS, 2, 15);
    btnTop.addEventListener('click', function(){ setView('top'); });
    btnSide.addEventListener('click', function(){ setView('side'); });
    btnReal.addEventListener('click', function(){ setTilt(INC_DEG); });
    btnZero.addEventListener('click', function(){ setTilt(0); });

    initDrag();
    drawSeasons();
    update();
  }
  return {init:init, handle:null, seasonMark:null, state:state, verdict:verdict,
          limits:{solC:LIM_SOL_CENTRAL, solP:LIM_SOL_PARTIAL,
                  lunT:LIM_LUN_TOTAL, lunU:LIM_LUN_UMBRAL}};
})();

/* ═══════════════════════════════════════════════════════════
   V — DER 400-FACHE ZUFALL
   ═══════════════════════════════════════════════════════════ */
const Angular = (function(){
  let svg, bTrue, bSky, slider, outDist, elHead, elSun, elMoon, elVerdict, elNote;
  let mode = 'true', dist = A_MOON;

  function angDia(r, d){ return 2 * deg(Math.atan(r / d)); }

  function draw(){
    svg.textContent = '';
    const ttl = el('title', {}, svg); ttl.textContent = 'Größenvergleich Sonne und Mond';
    const dsc = el('desc', {}, svg);
    const defs = el('defs', {}, svg);
    const grd = el('radialGradient', {id:'aSun', cx:'58%', cy:'42%'}, defs);
    el('stop', {offset:'0', 'stop-color':'#F8DFA8'}, grd);
    el('stop', {offset:'1', 'stop-color':'#C2872E'}, grd);

    const sunAng = angDia(R_SUN, D_SUN);
    const moonAng = angDia(R_MOON, dist);

    if (mode === 'true'){
      /* Wahre Größe: Verhältnis 400 : 1 im selben Längenmaßstab */
      const rs = 150, rm = rs * R_MOON / R_SUN;      // exakt 1/400 des Sonnenradius
      el('circle', {cx:230, cy:190, r:rs, fill:'url(#aSun)'}, svg);
      txt(svg, 230, 190 + rs + 26, 'Sonne — 1,39 Mio. km Durchmesser', 'sv-num', 'middle');
      el('circle', {cx:470, cy:190, r:rm, fill:'#D9E2EE'}, svg);
      el('circle', {cx:470, cy:190, r:26, fill:'none', stroke:'rgba(234,230,220,.4)',
                    'stroke-width':'.8'}, svg);
      el('line', {x1:470, y1:216, x2:470, y2:246, stroke:'rgba(234,230,220,.4)',
                  'stroke-width':'.8'}, svg);
      txt(svg, 470, 262, 'Mond — 3.475 km', 'sv-num', 'middle');
      txt(svg, 470, 276, 'ein Vierhundertstel des Sonnendurchmessers', 'sv-small', 'middle');
      /* Lupe */
      el('circle', {cx:560, cy:96, r:34, fill:'#0B111C', stroke:'rgba(234,230,220,.3)',
                    'stroke-width':'.8'}, svg);
      el('circle', {cx:560, cy:96, r:rm*40, fill:'#D9E2EE'}, svg);
      el('line', {x1:497, y1:172, x2:534, y2:122, stroke:'rgba(234,230,220,.25)',
                  'stroke-width':'.7'}, svg);
      txt(svg, 560, 146, '40-fach vergrößert', 'sv-small', 'middle');
      txt(svg, 24, 34, 'Wahre Größe — beide im selben Längenmaßstab', 'sv-small');
      dsc.textContent = 'Die Sonne hat den 400-fachen Durchmesser des Mondes.';
    } else {
      /* Scheinbare Größe: EIN Winkelmaßstab für alles im Bild.
         Beide Scheiben übereinander — das ist zugleich das Bild der Finsternis. */
      const PPD = 400;                                // Pixel je Grad, für das ganze Bild
      const CX = 300, CY = 186;
      const rs = sunAng/2 * PPD, rm = moonAng/2 * PPD;
      el('circle', {cx:CX, cy:CY, r:rs*1.3, fill:'var(--gold)', opacity:'.09'}, svg);
      el('circle', {cx:CX, cy:CY, r:rs, fill:'url(#aSun)'}, svg);
      el('circle', {cx:CX, cy:CY, r:rm, fill:'#0D111C', stroke:'#8A94AA', 'stroke-width':'.7'}, svg);
      /* Beschriftung mit Führungslinien, damit nichts über den Scheiben klebt */
      el('line', {x1:CX + rs*0.71, y1:CY - rs*0.71, x2:474, y2:70,
                  stroke:'rgba(234,230,220,.3)', 'stroke-width':'.7'}, svg);
      txt(svg, 480, 68, 'Sonne — ' + num(sunAng,3) + '°', 'sv-num');
      el('line', {x1:CX - rm*0.71, y1:CY + rm*0.71, x2:150, y2:318,
                  stroke:'rgba(234,230,220,.3)', 'stroke-width':'.7'}, svg);
      txt(svg, 144, 322, 'Mond — ' + num(moonAng,3) + '°', 'sv-num', 'end');
      /* Maßstabsbalken, im selben Maßstab wie die Scheiben */
      el('line', {x1:474, y1:318, x2:474 + 0.5*PPD/2, y2:318, stroke:'var(--paper)',
                  'stroke-width':'1.1', opacity:'.55'}, svg);
      txt(svg, 474, 310, '0,25°', 'sv-small');
      txt(svg, 24, 34, 'Scheinbare Größe am Himmel — winkelgetreu', 'sv-small');
      dsc.textContent = moonAng >= sunAng
        ? 'Die Mondscheibe deckt die Sonnenscheibe vollständig ab.'
        : 'Um die Mondscheibe bleibt ein schmaler Ring der Sonne stehen.';
    }
    elNote.textContent = mode === 'true'
      ? 'Beide Scheiben im selben Längenmaßstab. Die Entfernungen sind hier nicht dargestellt.'
      : 'Alles in diesem Bild im selben Winkelmaßstab: 400 Pixel je Grad. Die Scheiben stehen '
        + 'übereinander — genau so verdeckt der Mond die Sonne.';
  }

  function update(){
    const sunAng = angDia(R_SUN, D_SUN);
    const moonAng = angDia(R_MOON, dist);
    outDist.textContent = num(dist, 0) + ' km';
    slider.setAttribute('aria-valuetext', num(dist, 0) + ' km, scheinbarer Durchmesser '
      + num(moonAng, 3) + ' Grad');
    elSun.textContent = num(sunAng, 3) + '°';
    elMoon.textContent = num(moonAng, 3) + '°';
    elHead.textContent = moonAng >= sunAng ? 'Der Mond deckt die Sonne ganz ab'
                                           : 'Der Mond bleibt etwas zu klein';
    elVerdict.textContent = moonAng >= sunAng
      ? 'Bei diesem Abstand ist eine totale Sonnenfinsternis möglich: Die Mondscheibe ist groß genug, '
        + 'um die Sonne vollständig zu verdecken.'
      : 'Bei diesem Abstand bliebe ein Ring der Sonne stehen — eine ringförmige Finsternis. '
        + 'Beim mittleren Abstand von 384.400 km ist der Mond geringfügig zu klein; deshalb sind '
        + 'ringförmige Finsternisse etwas häufiger als totale.';
    draw();
  }
  function setMode(m){
    mode = m;
    bTrue.setAttribute('aria-pressed', String(m === 'true'));
    bSky.setAttribute('aria-pressed', String(m === 'sky'));
    draw();
  }
  function init(){
    svg = document.getElementById('a-view');
    bTrue = document.getElementById('a-mode-true');
    bSky = document.getElementById('a-mode-sky');
    slider = document.getElementById('a-dist');
    outDist = document.getElementById('a-dist-val');
    elHead = document.getElementById('a-head');
    elSun = document.getElementById('a-sun');
    elMoon = document.getElementById('a-moon');
    elVerdict = document.getElementById('a-verdict');
    elNote = document.getElementById('a-scalenote');
    bTrue.addEventListener('click', function(){ setMode('true'); });
    bSky.addEventListener('click', function(){ setMode('sky'); });
    sliderKeys(slider, 1000, 10000);
    slider.addEventListener('input', function(){
      dist = parseFloat(slider.value);
      if (mode === 'true') setMode('sky');
      update();
    });
    update();
  }
  return {init:init};
})();

/* ── Start ── */
document.addEventListener('DOMContentLoaded', function(){
  Journey.init();
  Glow.init();
  drawSizeScale();
  Eclipse.init();
  Angular.init();
});
