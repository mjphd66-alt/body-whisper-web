const sessions = {
  after: {
    heading: 'Let the day go.',
    length: 180,
    prompts: [
      [0, 'Settle into your chair. Let your hands rest.'],
      [15, 'Notice the weight of your feet on the floor.'],
      [36, 'If it feels comfortable, let your shoulders drop a little.'],
      [57, 'Give your jaw a little room. Let your tongue rest.'],
      [80, 'Listen for the soft rise and fall of the water.'],
      [104, 'If a task comes to mind, you can come back to it later.'],
      [128, 'For now, just listen.'],
      [164, 'Notice the room around you. Take your time coming back.']
    ]
  },
  night: {
    heading: 'Ease into rest.',
    length: 480,
    prompts: [
      [0, 'Find a comfortable place to rest. You can close your eyes.'],
      [23, 'Feel the surface beneath you. Let it hold your weight.'],
      [50, 'Notice the space around your eyes. Let your face soften.'],
      [85, 'Let your hands settle wherever they feel comfortable.'],
      [117, 'Listen to the water. There is no rhythm you need to follow.'],
      [162, 'If your thoughts drift, you can let them drift.'],
      [220, 'There is nothing else to do. The sound will fade on its own.']
    ]
  }
};
const get = selector => document.querySelector(selector);
const audio = get('audio');
const progress = get('[type=range]');
const voice = get('#voice');
const speech = window.speechSynthesis;
const statusText = get('#status');
let current;
let lastPrompt;
let localVoice;
function refreshVoice() {
  localVoice = speech?.getVoices().find(v => v.localService && /^en(-|_|$)/i.test(v.lang));
  voice.disabled = !localVoice;
  if (!localVoice) voice.checked = false;
}
speech?.addEventListener('voiceschanged', refreshVoice);
refreshVoice();
const format = time => Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2,'0');


let sessionKey;
let guideButtons = [];
const formatTime = time => format(Math.max(0, Math.floor(time)));

function update() {
  const time = Math.min(audio.currentTime, current.length);
  progress.value = Math.floor(time);
  get('#elapsed').textContent = formatTime(time);
  progress.setAttribute('aria-valuetext', formatTime(time));
  const prompt = current.prompts.filter(([start]) => start <= time).at(-1);
  if (!prompt || prompt === lastPrompt) return;
  lastPrompt = prompt;
  get('#cue').textContent = prompt[1];
  guideButtons.forEach((button, index) => {
    button.setAttribute('aria-current', String(current.prompts[index] === prompt));
  });
  if (!voice.checked || audio.paused || audio.seeking || time > prompt[0] + 5) return;
  const words = new SpeechSynthesisUtterance(prompt[1]);
  if (!localVoice) return;
  words.voice = localVoice;
  words.lang = localVoice.lang;
  words.rate = 0.82;
  words.volume = 0.65;
  words.onerror = event => {
    if (!['canceled','interrupted'].includes(event.error) && lastPrompt === prompt) {
      statusText.textContent = 'Voice unavailable. You can follow the text instead.';
      voice.checked = false;
    }
  };
  speech.cancel();
  speech.speak(words);
}

function seek(seconds) {
  if (!Number.isFinite(audio.duration)) return;
  speech?.cancel();
  audio.currentTime = Math.max(0, Math.min(seconds, current.length));
  update();
}

function renderGuide() {
  const list = get('ol');
  list.replaceChildren();
  guideButtons = current.prompts.map(([time,text]) => {
    const line = document.createElement('li');
    const button = document.createElement('button');
    const timestamp = document.createElement('time');
    timestamp.textContent = formatTime(time);
    button.append(timestamp,text);
    button.onclick = () => {
      seek(time);
      if (audio.paused) startPlaying();
    };
    line.append(button);
    list.append(line);
    return button;
  });
}

function selectSession(key) {
  if (sessionKey === key) return;
  audio.pause();
  speech?.cancel();
  sessionKey = key;
  current = sessions[key];
  document.body.classList.toggle('night', key === 'night');
  for (const name of Object.keys(sessions)) {
    get('#session-' + name).setAttribute('aria-pressed', String(name === key));
  }
  get('h1').textContent = current.heading;
  get('#total').textContent = formatTime(current.length);
  progress.max = current.length;
  progress.disabled = true;
  renderGuide();
  statusText.textContent = '';
  get('#shareNote').textContent = '';
  audio.src = current.source || key + '.mp3';
  get('#download').href = audio.src;
  get('#download').download = 'Body-Whisper-' + key + '.mp3';
  lastPrompt = null;
  renderPlayer();
  update();
}

function renderPlayer() {
  get('#play').classList.toggle('playing', !audio.paused);
  get('#play').setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
  if (audio.paused) speech?.cancel();
}

async function startPlaying() {
  const session = current;
  statusText.textContent = '';
  if (audio.error) audio.load();
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== 'AbortError' && session === current) {
      statusText.textContent = 'Playback failed. Tap play to try again.';
    }
  }
}

get('#play').onclick = () => audio.paused ? startPlaying() : audio.pause();
audio.onloadedmetadata = () => { progress.disabled = false; };
audio.onwaiting = () => { if (!audio.paused) statusText.textContent = 'Loading audio…'; };
audio.onerror = () => {
  statusText.textContent = 'Audio unavailable. Check your connection and tap play.';
  renderPlayer();
};
audio.onplaying = () => {
  statusText.textContent = '';
  if (audio.currentTime < 1) lastPrompt = null;
  renderPlayer();
  update();
};
audio.onpause = () => {
  if (!audio.error) statusText.textContent = '';
  renderPlayer();
};
audio.ontimeupdate = update;
audio.onseeked = () => {
  lastPrompt = null;
  update();
};
audio.onended = () => {
  audio.currentTime = 0;
  renderPlayer();
};
progress.oninput = () => seek(Number(progress.value));
get('#back').onclick = () => seek(audio.currentTime - 15);
get('#forward').onclick = () => seek(audio.currentTime + 15);
voice.onchange = () => {
  speech.cancel();
  lastPrompt = null;
  update();
};
get('#dim').onclick = () => {
  const dim = document.body.classList.toggle('dim');
  get('#dim').textContent = dim ? 'Restore light' : 'Dim screen';
  get('#dim').setAttribute('aria-pressed',String(dim));
};
get('#share').onclick = async () => {
  const url = new URL(location.protocol === 'file:' ?
    'https://mjphd66-alt.github.io/body-whisper-web/unwind/' : location.href);
  url.hash = sessionKey;
  const note = get('#shareNote');
  try {
    if (navigator.share) {
      await navigator.share({title: current.heading, url: url.href});
    } else {
      await navigator.clipboard.writeText(url.href);
      note.textContent = 'Session link copied.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') note.textContent = url.href;
  }
};
for (const key of Object.keys(sessions)) {
  get('#session-' + key).onclick = () => {
    if (sessionKey === key) return;
    location.hash = key;
    selectSession(key);
  };
}
function followLink() {
  selectSession(location.hash === '#night' ? 'night' : 'after');
}
window.addEventListener('hashchange',followLink);
window.addEventListener('pagehide', () => {
  audio.pause();
  speech?.cancel();
});
followLink();
