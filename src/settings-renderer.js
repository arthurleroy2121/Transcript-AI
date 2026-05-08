const selectLang = document.getElementById('select-lang');
const inputApiKey = document.getElementById('input-api-key');
const btnToggleKey = document.getElementById('btn-toggle-key');
const iconEye = document.getElementById('icon-eye');
const iconEyeOff = document.getElementById('icon-eye-off');
const selectShortcut = document.getElementById('select-shortcut');
const toggleFormatting = document.getElementById('toggle-formatting');
const formattingStatus = document.getElementById('formatting-status');
const btnSave = document.getElementById('btn-save');
const btnCancel = document.getElementById('btn-cancel');
const btnClose = document.getElementById('btn-close');

// ---- Custom Select logic ----

function initCustomSelect(selectEl) {
  const trigger = selectEl.querySelector('.custom-select-trigger');
  const textEl = selectEl.querySelector('.custom-select-text');
  const options = selectEl.querySelectorAll('.custom-select-option');

  // Mark initial selected option
  const initialValue = selectEl.dataset.value;
  options.forEach(opt => {
    opt.classList.toggle('selected', opt.dataset.value === initialValue);
  });

  trigger.addEventListener('click', () => {
    // Close all other selects first
    document.querySelectorAll('.custom-select.open').forEach(el => {
      if (el !== selectEl) el.classList.remove('open');
    });
    selectEl.classList.toggle('open');
  });

  options.forEach(option => {
    option.addEventListener('click', () => {
      const value = option.dataset.value;
      selectEl.dataset.value = value;
      textEl.textContent = option.textContent;

      // Update selected state
      options.forEach(opt => opt.classList.remove('selected'));
      option.classList.add('selected');

      selectEl.classList.remove('open');
    });
  });
}

// Close dropdowns when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('.custom-select')) {
    document.querySelectorAll('.custom-select.open').forEach(el => {
      el.classList.remove('open');
    });
  }
});

initCustomSelect(selectLang);
initCustomSelect(selectShortcut);

// ---- Helper to get/set custom select value ----

function setCustomSelectValue(selectEl, value) {
  const options = selectEl.querySelectorAll('.custom-select-option');
  const textEl = selectEl.querySelector('.custom-select-text');

  for (const opt of options) {
    if (opt.dataset.value === value) {
      selectEl.dataset.value = value;
      textEl.textContent = opt.textContent;
      options.forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      break;
    }
  }
}

// ---- Load config ----

async function loadSettings() {
  const config = await window.settingsAPI.getConfig();

  setCustomSelectValue(selectLang, config.language || 'fr');
  inputApiKey.value = config.apiKey || '';

  if (config.shortcut && config.shortcut.combo) {
    setCustomSelectValue(selectShortcut, config.shortcut.combo);
  }

  toggleFormatting.checked = config.formattingEnabled !== false;
  formattingStatus.textContent = toggleFormatting.checked ? 'Activé' : 'Désactivé';
}

loadSettings();

// ---- Toggle formatting label ----

toggleFormatting.addEventListener('change', () => {
  formattingStatus.textContent = toggleFormatting.checked ? 'Activé' : 'Désactivé';
});

// ---- Toggle API key visibility ----

btnToggleKey.addEventListener('click', () => {
  const isPassword = inputApiKey.type === 'password';
  inputApiKey.type = isPassword ? 'text' : 'password';
  iconEye.style.display = isPassword ? 'none' : 'block';
  iconEyeOff.style.display = isPassword ? 'block' : 'none';
});

// ---- Save ----

btnSave.addEventListener('click', async () => {
  const config = {
    language: selectLang.dataset.value,
    apiKey: inputApiKey.value.trim(),
    shortcut: { combo: selectShortcut.dataset.value },
    formattingEnabled: toggleFormatting.checked,
  };

  await window.settingsAPI.saveConfig(config);
  window.settingsAPI.closeWindow();
});

// ---- Cancel / Close ----

btnCancel.addEventListener('click', () => {
  window.settingsAPI.closeWindow();
});

btnClose.addEventListener('click', () => {
  window.settingsAPI.closeWindow();
});
