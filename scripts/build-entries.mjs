import {writeFileSync} from 'node:fs';
const shell=`
  <div class="page-shell" SHELL_HIDDEN>
    <script type="module" src="auth-localization.js"></script>
    <header class="topbar">
      <div class="brand"><img class="brand-icon" src="edcloud-app-icon.png" width="58" height="58" alt="Edcloud"><div><h1 data-i18n="title">Pengembaraan Sistem Pencernaan</h1><p data-i18n="subtitle">Sains Tahun 3 · Manusia</p></div></div>
      <div class="top-actions">
        <button id="fullscreenToggle" class="fullscreen-button" type="button" aria-pressed="false"><span aria-hidden="true">⛶</span><span class="button-label" data-i18n="fullscreen">Skrin penuh</span></button>
        <button id="soundToggle" class="sound-button" type="button" aria-pressed="true"><img id="soundIcon" class="sound-icon" src="assets/ui-icons/sound-on.png" alt="" width="28" height="28"><span class="button-label" id="soundLabel">Bunyi</span></button>
        <div class="language-switch" id="languageSwitch" role="group" data-label="languages"><button type="button" class="active" data-lang="ms" aria-pressed="true">BM</button><button type="button" data-lang="zh" aria-pressed="false">中文</button><button type="button" data-lang="en" aria-pressed="false">EN</button></div>
      </div>
    </header>
    <nav class="activity-tabs" id="activityTabs" role="tablist" data-label="activities">
      <button id="journeyTab" type="button" role="tab" data-tab="journey" aria-controls="workspace" aria-selected="true" tabindex="0" class="active" data-i18n="journeyTab">Perjalanan Makanan</button>
      <button id="eatingTab" type="button" role="tab" data-tab="eating" aria-controls="eatingPanel" aria-selected="false" tabindex="-1" data-i18n="eatingTab">Simulasi Cara Makan</button>
    </nav>
    <main id="scienceWorkspace">
    <section class="activity-card" id="workspace" role="tabpanel" aria-labelledby="journeyTab">
      <h2 class="sr-only" data-i18n="journey">Perjalanan Makanan</h2>
      <div class="experiment-toolbar">
        <div id="routeStrip" class="route-strip" role="group" data-label="route"></div>
        <div class="heading-actions"><button type="button" id="guideButton" class="teacher-button compact" data-i18n="guide">Cara bermain</button><button type="button" id="teacherButton" class="teacher-button compact" data-i18n="teacher">Panduan guru</button></div>
      </div>
      <div id="foodBar" class="food-bar"><strong class="food-title" data-i18n="chooseFood">Pilih makanan</strong><div class="food-choices" id="foodChoices"></div><button class="primary-button" id="feedButton" type="button" data-i18n="feed">Masukkan ke mulut</button></div>
      <div class="experiment-grid">
        <section class="anatomy-panel" id="anatomyPanel"><div class="panel-topline"><span data-i18n="overview">Peta badan</span><button id="labelsToggle" class="text-button" type="button" aria-pressed="true"></button></div><div class="body-map" id="bodyMap"></div><p class="map-caption" id="mapCaption"></p></section>
        <section class="detail-panel" aria-labelledby="organName"><div class="detail-heading"><h3 id="organName"></h3><span class="detail-kicker" id="viewStatus"></span></div><div class="detail-visual"><div class="detail-stage" id="detailStage"></div><div class="sim-inset" id="absorptionInset" hidden></div></div><p class="organ-fact" id="organFact"></p></section>
      </div>
      <div class="operation-zone">
      <div id="interactionArea" class="interaction-area"><div><p class="stage-instruction" id="instruction"></p><p class="small-note" id="chewNote" data-i18n="stepsNote"></p></div><div class="context-actions"><span class="form-status sr-only" id="foodForm"></span><button class="primary-button" id="actionButton" type="button"></button><button class="hold-alternative" id="holdAlternative" type="button" data-i18n="holdAlternative">Atau klik untuk mula / henti</button></div><div class="stage-meter"><label class="sr-only" for="stageProgress" data-i18n="progress">Kemajuan simulasi</label><progress id="stageProgress" max="1" value="0"></progress><output id="progressOutput" for="stageProgress">0%</output></div></div>
      <div class="transport" id="transport"><div class="playback-switch" role="group" data-label="progress"><button id="manualButton" type="button" class="active" aria-pressed="true" data-i18n="manual">Manual</button><button id="autoButton" type="button" aria-pressed="false" data-i18n="auto">Auto</button></div><button class="secondary-button" id="previousButton" type="button" data-i18n="previous">Sebelumnya</button><button class="primary-button" id="pauseButton" type="button" data-i18n="pause">Jeda</button><button class="secondary-button" id="nextButton" type="button" data-i18n="next">Seterusnya</button><button class="secondary-button" id="resetButton" type="button" data-i18n="reset">Mula semula</button></div>
      </div>
      <div class="complete-route" id="completeRoute" hidden></div>
      <p class="simulation-note" data-i18n="simulation">Simulasi dipercepat. Organ dalaman bekerja sendiri; butang hanya mengawal simulasi.</p>
      <div id="feedback" class="feedback" role="status" aria-live="polite"></div>
    </section>
    <section class="activity-card eating-panel" id="eatingPanel" role="tabpanel" aria-labelledby="eatingTab" hidden>
      <div class="eating-heading"><h2 data-i18n="eatingTab">Simulasi Cara Makan</h2><div class="heading-actions"><button id="eatingGuideButton" class="teacher-button compact" type="button" data-i18n="guide">Cara bermain</button><button id="eatingTeacherButton" class="teacher-button compact" type="button" data-i18n="teacher">Panduan guru</button></div></div>
      <div class="eating-scene-shell"><div id="eatingStage" class="eating-stage"></div><strong id="eatingName" class="eating-scene-name"></strong><div id="eatingStatus" class="eating-status" role="status" aria-live="polite"></div></div>
      <div id="eatingChoices" class="eating-choices" role="group" data-label="eatingTab"></div>
      <div class="eating-actions"><button id="eatStart" class="primary-button" type="button" data-i18n="eatStart">Mula makan</button><button id="eatReset" class="secondary-button" type="button" data-i18n="reset">Mula semula</button></div>
      <p class="eating-note" data-i18n="eatNote"></p>
    </section>
    </main>
    <footer class="footer">Edcloud · <span data-i18n="subtitle">Sains Tahun 3 · Manusia</span></footer>
  </div>
  <dialog id="guideDialog" aria-labelledby="guideTitle"><button class="dialog-close" type="button" data-close="guideDialog" data-label="close">×</button><h2 id="guideTitle" data-i18n="guide">Cara bermain</h2><ol id="guideSteps" class="guide-list"></ol><div class="dialog-actions"><button type="button" class="primary-button" data-close="guideDialog" data-i18n="close">Tutup</button></div></dialog>
  <dialog id="teacherDialog" aria-labelledby="teacherTitle"><button class="dialog-close" type="button" data-close="teacherDialog" data-label="close">×</button><h2 id="teacherTitle" data-i18n="teacher">Panduan guru</h2><div id="teacherContent"></div><div class="dialog-actions"><button type="button" class="primary-button" data-close="teacherDialog" data-i18n="close">Tutup</button></div></dialog>
  <dialog id="successDialog" class="success-dialog" aria-labelledby="successTitle"><button class="dialog-close" type="button" data-close="successDialog" data-label="close">×</button><div class="success-emblem" aria-hidden="true">✓</div><h2 id="successTitle" data-i18n="congratulations">Tahniah!</h2><p data-i18n="success"></p><div class="dialog-actions"><button class="primary-button" type="button" id="replayButton" data-i18n="replay">Cuba semula</button><button class="secondary-button" type="button" data-close="successDialog" data-i18n="finish">Lihat hasil</button></div></dialog>
  <dialog id="eatingFeedbackDialog" class="eating-risk-dialog" aria-labelledby="eatingRiskTitle"><button class="dialog-close" type="button" data-close="eatingFeedbackDialog" data-label="close">×</button><div class="eyebrow" id="eatingRiskBehaviour"></div><h2 id="eatingRiskTitle" data-i18n="eatRiskTitle"></h2><p id="eatingRiskText"></p><h3 data-i18n="eatImprove"></h3><p id="eatingImproveText"></p><div class="dialog-actions"><button id="eatRetry" type="button" class="secondary-button" data-i18n="eatRetry"></button><button id="eatCorrect" type="button" class="primary-button" data-i18n="eatCorrect"></button></div></dialog>
  <div class="confetti" id="confetti" aria-hidden="true" hidden></div>`;
for(const preview of [false,true]) {
  const gate=preview?'':`<section class="auth-gate" id="authGate" role="status" aria-live="polite" aria-atomic="true" aria-labelledby="authTitle"><div class="auth-card"><img src="edcloud-app-icon.png" alt="Edcloud" width="72" height="72"><span class="auth-indicator" aria-hidden="true"></span><h1 id="authTitle">Connecting to EdCloud…</h1><p id="authMessage">Please wait while your secure tool session is verified.</p></div></section>`;
  writeFileSync(preview?'index-preview.html':'index.html',`<!doctype html>\n<html lang="ms">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width,initial-scale=1">\n  <meta name="theme-color" content="#ffc129">\n  ${preview?'<meta name="robots" content="noindex,nofollow">':''}\n  <meta name="description" content="Edcloud Year 3 interactive digestive system science tool. Bahasa Melayu, 中文, English.">\n  <title>Pengembaraan Sistem Pencernaan · Edcloud</title>\n  <link rel="icon" type="image/png" href="edcloud-app-icon.png">\n  <link rel="apple-touch-icon" href="edcloud-app-icon.png">\n  <link rel="manifest" href="manifest.webmanifest">\n  <link rel="stylesheet" href="css/styles.css">\n  <link rel="stylesheet" href="css/eating.css">\n</head>\n<body>\n${gate}${shell.replace('SHELL_HIDDEN',preview?'':'hidden')}\n  <script src="config.js"></script>\n  <script type="module" src="${preview?'preview-bootstrap.js':'auth-bootstrap.js'}"></script>\n</body>\n</html>\n`);
}
console.log('Generated matching production and developer-only preview entries.');
