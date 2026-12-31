// Prayer times, Umm al-Qura method (Fajr 18.5°, Isha 90 min after Maghrib, 120 in Ramadan, Asr Shafi'i).
// Based on the PrayTimes.org astronomical formulas. Returns hours in local time (UTC+tz).
(function (root) {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d)), tan = d => Math.tan(rad(d));
  const asin = x => deg(Math.asin(x)), acos = x => deg(Math.acos(x)), atan2 = (y, x) => deg(Math.atan2(y, x));
  const acot = x => deg(Math.atan(1 / x));
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sun(jd) {
    const D = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    const e = 23.439 - 0.00000036 * D;
    const RA = atan2(cos(e) * sin(L), cos(L)) / 15;
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - fix(RA, 24) };
  }

  function times(y, m, d, lat, lng, tz, ramadan) {
    const jd = julian(y, m, d) - lng / (15 * 24);
    const mid = t => fix(12 - sun(jd + t).eqt, 24);
    const angleTime = (a, t, ccw) => {
      const decl = sun(jd + t).decl, noon = mid(t);
      const T = acos((-sin(a) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat))) / 15;
      return noon + (ccw ? -T : T);
    };
    const asr = t => {
      const decl = sun(jd + t).decl;
      return angleTime(-acot(1 + tan(Math.abs(lat - decl))), t);
    };
    // two passes for accuracy
    let p = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18 };
    for (let i = 0; i < 2; i++) {
      const f = k => p[k] / 24;
      p = {
        fajr: angleTime(18.5, f('fajr'), true),
        sunrise: angleTime(0.833, f('sunrise'), true),
        dhuhr: mid(f('dhuhr')),
        asr: asr(f('asr')),
        maghrib: angleTime(0.833, f('maghrib'))
      };
    }
    const adj = tz - lng / 15;
    for (const k in p) p[k] += adj;
    p.isha = p.maghrib + (ramadan ? 120 : 90) / 60;
    return p;
  }
  root.prayerTimes = times;
  if (typeof module !== 'undefined') module.exports = times;
})(typeof window !== 'undefined' ? window : globalThis);
