import {
  config,
  defaults,
  optionsKey,
  starts,
  bikes,
  cars,
  climates,
  staticKeys,
} from './settings.js?v=12'
import { $, icon, save } from './ui.js?v=4'

export function tester({ open, close, companies, cameras, key, hasSave, onApply }) {
  let draft, tab
  function summary() {
    $('profile').textContent = bikes[config.bike].name + ' · ' + climates[config.weather]
    $('start').querySelector('span').textContent =
      config.mode === 'tour'
        ? '7. Cadde Turu'
        : config.mode === 'free'
          ? 'Serbest Sürüş'
          : hasSave()
            ? 'Devam Et'
            : 'Kariyere Başla'
  }
  function select(field, title, choices) {
    return (
      '<label class="choice"><span>' +
      title +
      '</span><select data-pref="' +
      field +
      '">' +
      choices
        .map(
          ([v, t]) =>
            '<option value="' +
            v +
            '" ' +
            (draft[field] === v ? 'selected' : '') +
            '>' +
            t +
            '</option>',
        )
        .join('') +
      '</select></label>'
    )
  }
  const list = (field, title, values) =>
    select(
      field,
      title,
      values.map((t, i) => [i, t]),
    )
  const toggle = (k, title) =>
    '<label class="choice"><span>' +
    title +
    '</span><input type="checkbox" data-pref="' +
    k +
    '" ' +
    (draft[k] ? 'checked' : '') +
    '></label>'
  function controls() {
    return (
      select('drive', 'Direksiyon', [
        ['stick', 'Tek çubuk'],
        ['arrows', 'Oklar + pedallar'],
        ['split', 'Çubuk + pedallar'],
      ]) +
      select('steering', 'Dönüş hassasiyeti', [
        [0.72, 'Yumuşak'],
        [1, 'Dengeli'],
        [1.25, 'Hassas'],
      ]) +
      select('look', 'Kamera kaydırma', [
        ['free', 'Parmak yönünde'],
        ['horizontal', 'Yalnız yatay'],
        ['invert', 'Ters yönde'],
        ['locked', 'Kilitli'],
      ]) +
      select('sensitivity', 'Kaydırma hızı', [
        [0.55, 'Yavaş'],
        [1, 'Normal'],
        [1.55, 'Hızlı'],
      ]) +
      toggle('center', 'Sürüşte geri ortala (1,6 sn)') +
      toggle('assist', 'Şerit takibi') +
      toggle('highBeam', 'Gece uzun far')
    )
  }
  function bindFields() {
    $('panel')
      .querySelectorAll('[data-pref]')
      .forEach((el) => {
        el.onchange = () => {
          const k = el.dataset.pref
          draft[k] =
            el.type === 'checkbox'
              ? el.checked
              : typeof defaults[k] === 'number'
                ? Number(el.value)
                : el.value
        }
      })
  }
  function driving(onApply) {
    draft = { ...config }
    open(
      'controls',
      'Sürüş kontrolleri',
      controls() +
        '<p>Pedalla sürerken önce frene basıp dur. Geri gitmek için freni bırakıp yeniden bas. Yürürken hareket çubuğu otomatik açılır.</p><footer><button id="applyControls">Uygula ve devam et</button></footer>',
    )
    bindFields()
    $('applyControls').onclick = () => {
      Object.assign(config, draft)
      save(optionsKey, config)
      close()
      onApply()
    }
  }
  function show() {
    let html =
      '<nav class="tabs">' +
      ['Sürüş', 'Şehir', 'Oyun']
        .map(
          (title, i) =>
            '<button data-tab="' +
            i +
            '" aria-pressed="' +
            (i === tab) +
            '">' +
            title +
            '</button>',
        )
        .join('') +
      '</nav>'
    if (tab === 0) {
      html +=
        '<div class="fleet">' +
        bikes
          .map(
            (b, i) =>
              '<button data-engine="' +
              i +
              '" style="--swatch:#' +
              b.color.toString(16).padStart(6, '0') +
              '" aria-pressed="' +
              (draft.bike === i) +
              '">' +
              icon('bike') +
              '<strong>' +
              b.name +
              '</strong><small>' +
              b.speed +
              ' km/sa</small></button>',
          )
          .join('') +
        '</div>'
      html += list('camera', 'Kamera', cameras)
      html += controls()
    } else if (tab === 1) {
      html += list('quality', 'Grafik kalitesi', ['Düşük', 'Orta', 'Yüksek', 'Ultra'])
      html += select('weather', 'Hava', Object.entries(climates))
      html += select('startHour', 'Serbest sürüş ve tur saati', [
        [6, '06.00 · Şafak'],
        [12, '12.00 · Öğle'],
        [18, '18.00 · Gün batımı'],
        [22, '22.00 · Gece'],
      ])
      html += list('traffic', 'Trafik', ['Kapalı', 'Sakin', 'Canlı', 'Yoğun'])
      html += select('car', 'Otomobiller', [[-1, 'Karışık'], ...cars.map((t, i) => [i, t])])
      html += list('crowd', 'Yayalar', ['Kapalı', 'Az', 'Normal', 'Kalabalık'])
      for (const [k, title] of Object.entries({
        hills: 'Arazi eğimi',
        landmark: 'Anıtkabir',
        trees: 'Ağaçlar ve çarpışma',
        stalls: 'Sokak tezgâhları',
        infill: 'Ek apartmanlar',
      }))
        html += toggle(k, title)
    } else {
      html += select('mode', 'Mod', [
        ['career', 'Kariyer'],
        ['free', 'Serbest sürüş'],
        ['tour', '7. Cadde turu'],
      ])
      html += list(
        'location',
        'Başlangıç',
        starts.map((a) => a[0]),
      )
      html += list(
        'company',
        'Şirket',
        companies.map((a) => a.name),
      )
      html += toggle('gear', 'Tüm ekipmanları dene')
      html += toggle('delay', 'Sipariş bekleme süresi')
      html +=
        '<p>Başlangıç ve şirket yeni kariyerde veya serbest sürüşte uygulanır. Serbest sürüş ve altı duraklı 7. Cadde turu kariyerini etkilemez. Yağmur ve karda siparişler 8–15 saniyede gelir.</p>'
      html += '<button class="danger" id="resetGame">Kariyeri ve ayarları sıfırla</button>'
    }
    html +=
      '<footer><button id="defaultSettings">Varsayılan</button><button id="applySettings">Uygula</button></footer>'
    open('tester', 'Test ayarları', html)
    $('panel')
      .querySelectorAll('[data-tab]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            tab = Number(b.dataset.tab)
            show()
          }),
      )
    $('panel')
      .querySelectorAll('[data-engine]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            draft.bike = Number(b.dataset.engine)
            show()
          }),
      )
    bindFields()
    $('defaultSettings').onclick = () => {
      draft = { ...defaults }
      show()
    }
    $('applySettings').onclick = () => {
      const rebuild = [...staticKeys, 'traffic', 'car'].some((k) => draft[k] !== config[k])
      save(optionsKey, draft)
      Object.assign(config, draft)
      onApply()
      summary()
      close()
      if (rebuild) location.reload()
    }
    if ($('resetGame'))
      $('resetGame').onclick = () => {
        open(
          'tester',
          'Oyunu sıfırla',
          '<p>Kariyer, bakiye, ekipman, aktif teslimat ve test ayarları bu cihazdan silinecek. Bu işlem geri alınamaz.</p><footer><button id="keepGame">Vazgeç</button><button id="confirmReset">Evet, sıfırla</button></footer>',
        )
        $('keepGame').onclick = show
        $('confirmReset').onclick = () => {
          try {
            for (const k of [key, optionsKey, 'kurye-ses']) localStorage.removeItem(k)
          } catch {}
          location.reload()
        }
      }
  }
  $('tester').onclick = () => {
    draft = { ...config }
    tab = 0
    show()
  }
  summary()
  return { summary, driving }
}
