/**
 * 身体轻语 - 全新应用逻辑
 * 聊天式交互 + 统计 + 成就系统
 */

// ===== 数据存储 =====
const store = {
  prefix: 'bw_',

  get(key) {
    try {
      const data = localStorage.getItem(this.prefix + key);
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  },

  set(key, value) {
    localStorage.setItem(this.prefix + key, JSON.stringify(value));
  },

  // 记录
  getRecords() { return this.get('records') || []; },
  saveRecord(record) {
    const records = this.getRecords();
    records.unshift({
      id: Date.now(),
      date: new Date().toISOString(),
      type: record.type,
      duration: record.duration || 0,
      ...record
    });
    this.set('records', records);
    return records[0];
  },

  // 设置
  getSettings() {
    return this.get('settings') || {
      reminder: false,
      music: true,
      voice: true
    };
  },
  saveSettings(s) { this.set('settings', s); },

  // 统计
  getStats() {
    const records = this.getRecords();
    const today = new Date().toDateString();
    const todayRecords = records.filter(r => new Date(r.date).toDateString() === today);

    // 计算连续天数
    let streak = 0;
    let checkDate = new Date();
    while (true) {
      const dateStr = checkDate.toDateString();
      const hasRecord = records.some(r => new Date(r.date).toDateString() === dateStr);
      if (hasRecord) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      streak,
      totalMinutes: Math.floor(records.reduce((sum, r) => sum + r.duration, 0) / 60),
      totalSessions: records.length,
      todaySessions: todayRecords.length
    };
  },

  // 成就
  getAchievements() { return this.get('achievements') || []; },
  unlockAchievement(id) {
    const achievements = this.getAchievements();
    if (!achievements.includes(id)) {
      achievements.push(id);
      this.set('achievements', achievements);
      return true;
    }
    return false;
  },

  clear() {
    Object.keys(localStorage)
      .filter(k => k.startsWith(this.prefix))
      .forEach(k => localStorage.removeItem(k));
  }
};

// ===== 成就定义 =====
const ACHIEVEMENTS = [
  { id: 'first', name: '初识身体', desc: '完成第一次觉察', icon: '🌱', condition: s => s.totalSessions >= 1 },
  { id: 'beginner', name: '初心者', desc: '完成5次觉察', icon: '🌿', condition: s => s.totalSessions >= 5 },
  { id: 'practitioner', name: '练习者', desc: '完成10次觉察', icon: '🌳', condition: s => s.totalSessions >= 10 },
  { id: 'master', name: '觉察达人', desc: '完成30次觉察', icon: '🏆', condition: s => s.totalSessions >= 30 },
  { id: 'streak3', name: '坚持三天', desc: '连续3天觉察', icon: '🔥', condition: s => s.streak >= 3 },
  { id: 'streak7', name: '一周达人', desc: '连续7天觉察', icon: '⭐', condition: s => s.streak >= 7 },
  { id: 'streak30', name: '月度冠军', desc: '连续30天觉察', icon: '👑', condition: s => s.streak >= 30 },
  { id: 'hour1', name: '一小时', desc: '累计觉察60分钟', icon: '⏱️', condition: s => s.totalMinutes >= 60 },
  { id: 'hour10', name: '十小时', desc: '累计觉察600分钟', icon: '🎯', condition: s => s.totalMinutes >= 600 }
];

// ===== 路由 =====
const router = {
  currentPage: 'home',

  go(pageId) {
    const prev = document.getElementById('page-' + this.currentPage);
    const next = document.getElementById('page-' + pageId);

    if (!next) return;

    if (prev) prev.classList.remove('active');
    next.classList.add('active');
    this.currentPage = pageId;

    // 更新导航
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === pageId);
    });

    // 页面回调
    this.onPageChange(pageId);
  },

  onPageChange(pageId) {
    if (pageId === 'home') updateHome();
    if (pageId === 'stats') updateStats();
    if (pageId === 'scan') scanModule.reset();
    if (pageId === 'breathe') breatheModule.reset();
    if (pageId === 'stretch') stretchModule.reset();
  }
};

// ===== 身体扫描模块（聊天式） =====
const scanModule = {
  parts: [
    { name: '头顶', guide: '感受你的头顶...有没有紧绷的感觉？', icon: '🧠' },
    { name: '额头', guide: '注意你的额头...皱眉了吗？让它舒展开', icon: '😌' },
    { name: '眼睛', guide: '感受眼睛周围...轻轻闭上，让它们休息', icon: '👁️' },
    { name: '脸颊和下巴', guide: '放松你的下巴...让嘴巴微微张开', icon: '😊' },
    { name: '脖子', guide: '感受脖子...是不是有点僵硬？', icon: '🗣️' },
    { name: '肩膀', guide: '注意你的肩膀...让它们自然放下', icon: '💪' },
    { name: '手臂', guide: '感受手臂和手指...放松每一根手指', icon: '🤲' },
    { name: '胸口', guide: '感受胸口...呼吸是否顺畅？', icon: '🫁' },
    { name: '腹部', guide: '注意你的肚子...让它放松下来', icon: '🫄' },
    { name: '后背', guide: '感受后背...久坐累了吗？', icon: '🧘' },
    { name: '大腿', guide: '感受大腿的重量...', icon: '🦵' },
    { name: '小腿', guide: '注意小腿和脚踝...', icon: '🦶' },
    { name: '双脚', guide: '感受双脚与地面的接触...脚踏实地', icon: '🌏' }
  ],

  currentIndex: 0,
  isRunning: false,
  isPaused: false,
  timer: null,
  startTime: null,
  durations: [5000, 4000, 4000, 4000, 5000, 5000, 4000, 4000, 4000, 5000, 4000, 4000, 5000],

  reset() {
    this.stop();
    this.currentIndex = 0;
    this.isRunning = false;
    document.getElementById('scan-progress-bar').style.display = 'none';
    document.getElementById('body-highlight').style.display = 'none';
    document.getElementById('scan-controls').style.display = 'flex';
    document.getElementById('scan-active-controls').style.display = 'none';
    document.getElementById('scan-status').textContent = '准备开始';

    // 重置聊天
    const msgs = document.getElementById('chat-messages');
    msgs.innerHTML = `
      <div class="chat-bubble bot"><div class="bubble-text">你好呀！今天想花几分钟，好好感受一下身体吗？</div></div>
      <div class="chat-bubble bot"><div class="bubble-text">找个舒服的姿势，坐着或躺着都可以。准备好了就点开始吧~</div></div>
    `;
  },

  start() {
    this.isRunning = true;
    this.startTime = Date.now();
    this.currentIndex = 0;

    document.getElementById('scan-controls').style.display = 'none';
    document.getElementById('scan-active-controls').style.display = 'flex';
    document.getElementById('scan-progress-bar').style.display = 'block';
    document.getElementById('body-highlight').style.display = 'block';
    document.getElementById('scan-status').textContent = '进行中...';

    // 添加开始消息
    this.addMessage('bot', '好的，让我们开始吧！先感受一下头顶...');

    this.showPart();
    this.runTimer();
  },

  addMessage(type, text) {
    const msgs = document.getElementById('chat-messages');
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + type;
    bubble.innerHTML = `<div class="bubble-text">${text}</div>`;
    msgs.appendChild(bubble);
    msgs.scrollTop = msgs.scrollHeight;
  },

  showPart() {
    const part = this.parts[this.currentIndex];
    document.getElementById('part-name').textContent = part.name;
    document.getElementById('part-guide').textContent = part.guide;

    // 更新进度
    const progress = ((this.currentIndex + 1) / this.parts.length) * 100;
    document.getElementById('scan-progress-fill').style.width = progress + '%';

    // 添加引导消息
    this.addMessage('bot', part.guide);
  },

  runTimer() {
    const duration = this.durations[this.currentIndex];
    let countdown = Math.floor(duration / 1000);
    document.getElementById('part-timer').textContent = countdown;

    this.timer = setInterval(() => {
      countdown--;
      document.getElementById('part-timer').textContent = countdown;

      if (countdown <= 0) {
        clearInterval(this.timer);
        this.nextPart();
      }
    }, 1000);
  },

  nextPart() {
    if (this.isPaused) return;

    this.currentIndex++;
    if (this.currentIndex >= this.parts.length) {
      this.complete();
    } else {
      this.showPart();
      this.runTimer();
    }
  },

  pause() {
    this.isPaused = true;
    clearInterval(this.timer);
    document.getElementById('btn-pause-scan').textContent = '继续';
    document.getElementById('scan-status').textContent = '已暂停';
  },

  resume() {
    this.isPaused = false;
    this.runTimer();
    document.getElementById('btn-pause-scan').textContent = '暂停';
    document.getElementById('scan-status').textContent = '进行中...';
  },

  stop() {
    this.isRunning = false;
    this.isPaused = false;
    if (this.timer) clearInterval(this.timer);
  },

  complete() {
    this.stop();
    const duration = Math.floor((Date.now() - this.startTime) / 1000);

    // 保存记录
    store.saveRecord({ type: 'scan', duration, parts: this.parts.length });

    // 检查成就
    const stats = store.getStats();
    let newAchievement = null;
    for (const a of ACHIEVEMENTS) {
      if (a.condition(stats) && store.unlockAchievement(a.id)) {
        newAchievement = a;
        break;
      }
    }

    // 显示完成页面
    document.getElementById('complete-duration').textContent = Math.floor(duration / 60);
    document.getElementById('complete-parts').textContent = this.parts.length;

    if (newAchievement) {
      document.getElementById('achievement-unlock').style.display = 'flex';
      document.getElementById('unlock-desc').textContent = `「${newAchievement.name}」- ${newAchievement.desc}`;
    } else {
      document.getElementById('achievement-unlock').style.display = 'none';
    }

    router.go('complete');
  }
};

// ===== 深呼吸模块 =====
const breatheModule = {
  phases: [
    { name: 'inhale', text: '吸气...', duration: 4 },
    { name: 'hold', text: '屏住...', duration: 2 },
    { name: 'exhale', text: '呼气...', duration: 6 }
  ],
  duration: 3,
  isRunning: false,
  timer: null,
  startTime: null,

  reset() {
    this.stop();
    document.getElementById('breathe-circle').className = 'breathe-circle-inner';
    document.getElementById('breathe-circle').style.transform = 'scale(1)';
    document.getElementById('breathe-phase').textContent = '准备开始';
    document.getElementById('breathe-count').textContent = '--';
  },

  setDuration(d) {
    this.duration = d;
    document.querySelectorAll('.duration-opt').forEach(el => {
      el.classList.toggle('active', parseInt(el.dataset.duration) === d);
    });
  },

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.startTime = Date.now();

    const circle = document.getElementById('breathe-circle');
    circle.textContent = '🧘';

    this.runCycle();
  },

  runCycle() {
    const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
    if (elapsed >= this.duration * 60) {
      this.complete();
      return;
    }

    this.executePhase(0);
  },

  executePhase(index) {
    if (!this.isRunning) return;

    const phase = this.phases[index];
    const circle = document.getElementById('breathe-circle');

    document.getElementById('breathe-phase').textContent = phase.text;

    if (phase.name === 'inhale') {
      circle.style.transform = 'scale(1.5)';
      circle.textContent = '🌬️';
    } else if (phase.name === 'hold') {
      circle.textContent = '💫';
    } else if (phase.name === 'exhale') {
      circle.style.transform = 'scale(1)';
      circle.textContent = '🍃';
    }

    let countdown = phase.duration;
    document.getElementById('breathe-count').textContent = countdown;

    this.timer = setInterval(() => {
      countdown--;
      document.getElementById('breathe-count').textContent = countdown;
      if (countdown <= 0) {
        clearInterval(this.timer);
        const next = index + 1;
        if (next >= this.phases.length) {
          this.runCycle();
        } else {
          this.executePhase(next);
        }
      }
    }, 1000);
  },

  stop() {
    this.isRunning = false;
    if (this.timer) clearInterval(this.timer);
    this.reset();
  },

  complete() {
    const duration = Math.floor((Date.now() - this.startTime) / 1000);
    store.saveRecord({ type: 'breathe', duration });
    this.stop();

    // 检查成就
    const stats = store.getStats();
    for (const a of ACHIEVEMENTS) {
      if (a.condition(stats)) store.unlockAchievement(a.id);
    }

    router.go('home');
    updateHome();
  }
};

// ===== 拉伸模块 =====
const stretchModule = {
  stretches: {
    neck: [
      { name: '颈部前倾', guide: '慢慢将头向前低下，感受后颈拉伸', duration: 15, icon: '🗣️' },
      { name: '颈部后仰', guide: '慢慢抬头向后，感受前颈拉伸', duration: 15, icon: '🗣️' },
      { name: '左侧拉伸', guide: '右耳靠近右肩，感受左侧拉伸', duration: 15, icon: '🗣️' },
      { name: '右侧拉伸', guide: '左耳靠近左肩，感受右侧拉伸', duration: 15, icon: '🗣️' }
    ],
    shoulders: [
      { name: '耸肩放松', guide: '吸气耸肩，呼气放下', duration: 15, icon: '💪' },
      { name: '肩部绕环', guide: '肩膀向后绕环', duration: 20, icon: '💪' },
      { name: '手臂拉伸', guide: '右手横过胸前，左手轻压', duration: 15, icon: '💪' }
    ],
    back: [
      { name: '腰部扭转', guide: '坐直，向左扭转上半身', duration: 20, icon: '🧘' },
      { name: '侧腰拉伸', guide: '举起右手，向左弯腰', duration: 15, icon: '🧘' }
    ],
    full: [
      { name: '颈部放松', guide: '慢慢转动头部', duration: 15, icon: '✨' },
      { name: '肩部绕环', guide: '肩膀向后绕环', duration: 15, icon: '✨' },
      { name: '全身伸展', guide: '双手向上伸展', duration: 20, icon: '✨' },
      { name: '腿部伸展', guide: '伸展双腿', duration: 15, icon: '✨' }
    ]
  },

  isRunning: false,
  currentPart: null,
  currentIndex: 0,
  timer: null,
  startTime: null,

  reset() {
    this.stop();
    document.getElementById('stretch-select').style.display = 'block';
    document.getElementById('stretch-action').style.display = 'none';
  },

  start(part) {
    this.currentPart = part;
    this.currentIndex = 0;
    this.isRunning = true;
    this.startTime = Date.now();

    document.getElementById('stretch-select').style.display = 'none';
    document.getElementById('stretch-action').style.display = 'block';

    this.showAction();
  },

  showAction() {
    const actions = this.stretches[this.currentPart];
    if (this.currentIndex >= actions.length) {
      this.complete();
      return;
    }

    const action = actions[this.currentIndex];
    document.getElementById('stretch-anim').textContent = action.icon;
    document.getElementById('stretch-name').textContent = action.name;
    document.getElementById('stretch-guide').textContent = action.guide;

    let countdown = action.duration;
    document.getElementById('stretch-count').textContent = countdown;
    document.getElementById('stretch-progress').style.width = '0%';

    this.timer = setInterval(() => {
      countdown--;
      document.getElementById('stretch-count').textContent = countdown;
      const progress = ((action.duration - countdown) / action.duration) * 100;
      document.getElementById('stretch-progress').style.width = progress + '%';

      if (countdown <= 0) {
        clearInterval(this.timer);
        this.currentIndex++;
        this.showAction();
      }
    }, 1000);
  },

  stop() {
    this.isRunning = false;
    if (this.timer) clearInterval(this.timer);
  },

  complete() {
    const duration = Math.floor((Date.now() - this.startTime) / 1000);
    store.saveRecord({ type: 'stretch', duration, part: this.currentPart });
    this.stop();

    const stats = store.getStats();
    for (const a of ACHIEVEMENTS) {
      if (a.condition(stats)) store.unlockAchievement(a.id);
    }

    router.go('home');
    updateHome();
  }
};

// ===== 音乐模块 =====
const musicModule = {
  types: {
    ocean: { name: '海浪声', icon: '🌊' },
    rain: { name: '雨声', icon: '🌧️' },
    forest: { name: '森林', icon: '🌲' },
    night: { name: '夜晚', icon: '🌙' }
  },
  current: 'ocean',
  isPlaying: false,
  audioCtx: null,
  noiseNode: null,
  gainNode: null,

  select(type) {
    this.current = type;
    const t = this.types[type];
    document.getElementById('music-cover').textContent = t.icon;
    document.getElementById('music-name').textContent = t.name;

    document.querySelectorAll('.music-item').forEach(el => {
      el.classList.toggle('active', el.dataset.music === type);
    });

    if (this.isPlaying) {
      this.stop();
      this.play();
    }
  },

  toggle() {
    if (this.isPlaying) {
      this.stop();
      document.getElementById('btn-play-music').textContent = '▶';
      document.getElementById('music-cover').classList.remove('playing');
    } else {
      this.play();
      document.getElementById('btn-play-music').textContent = '⏸';
      document.getElementById('music-cover').classList.add('playing');
    }
  },

  play() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    // 简单的白噪音
    const bufferSize = 2 * this.audioCtx.sampleRate;
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    this.noiseNode = this.audioCtx.createBufferSource();
    this.noiseNode.buffer = buffer;
    this.noiseNode.loop = true;

    // 滤波器
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = this.current === 'rain' ? 'highpass' : 'lowpass';
    filter.frequency.value = this.current === 'rain' ? 800 : 500;

    this.gainNode = this.audioCtx.createGain();
    this.gainNode.gain.value = 0.3;

    this.noiseNode.connect(filter);
    filter.connect(this.gainNode);
    this.gainNode.connect(this.audioCtx.destination);

    this.noiseNode.start();
    this.isPlaying = true;
  },

  stop() {
    if (this.noiseNode) {
      this.noiseNode.stop();
      this.noiseNode = null;
    }
    this.isPlaying = false;
  }
};

// ===== 更新首页 =====
function updateHome() {
  const stats = store.getStats();
  document.getElementById('stat-days').textContent = stats.streak;
  document.getElementById('stat-minutes').textContent = stats.totalMinutes;
  document.getElementById('stat-sessions').textContent = stats.totalSessions;

  // 今日打卡
  const todayDone = stats.todaySessions > 0;
  document.getElementById('today-check').textContent = todayDone ? '✓' : '○';
  document.getElementById('today-check').classList.toggle('pending', !todayDone);
  document.getElementById('today-desc').textContent = todayDone ? `已完成 ${stats.todaySessions} 次觉察` : '还没开始今天的觉察哦';

  // 成就进度
  const nextAchievement = ACHIEVEMENTS.find(a => !store.getAchievements().includes(a.id));
  if (nextAchievement) {
    const stats = store.getStats();
    let progress = 0;
    if (nextAchievement.id.startsWith('streak')) progress = stats.streak;
    else if (nextAchievement.id.startsWith('hour')) progress = Math.floor(stats.totalMinutes / 60);
    else progress = stats.totalSessions;

    const target = nextAchievement.id === 'beginner' ? 5 :
                   nextAchievement.id === 'practitioner' ? 10 :
                   nextAchievement.id === 'master' ? 30 :
                   nextAchievement.id === 'streak3' ? 3 :
                   nextAchievement.id === 'streak7' ? 7 :
                   nextAchievement.id === 'streak30' ? 30 :
                   nextAchievement.id === 'hour1' ? 1 : progress;

    document.getElementById('achievement-progress').textContent = `完成${target}次解锁「${nextAchievement.name}」`;
    document.getElementById('achievement-badge').textContent = `${progress}/${target}`;
  }
}

// ===== 更新统计页 =====
function updateStats() {
  const stats = store.getStats();
  const records = store.getRecords();

  // 日历
  const calendarDays = document.getElementById('calendar-days');
  calendarDays.innerHTML = '';

  const today = new Date();
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = d.toDateString();
    const hasRecord = records.some(r => new Date(r.date).toDateString() === dateStr);

    const dayEl = document.createElement('div');
    dayEl.className = 'calendar-day' + (hasRecord ? ' done' : '') + (d.toDateString() === today.toDateString() ? ' today' : '');
    dayEl.textContent = d.getDate();
    calendarDays.appendChild(dayEl);
  }

  // 图表
  const chartBars = document.getElementById('chart-bars');
  chartBars.innerHTML = '';

  const weekData = [0, 0, 0, 0, 0, 0, 0];
  records.forEach(r => {
    const d = new Date(r.date);
    const dayIndex = (d.getDay() === 0 ? 6 : d.getDay() - 1);
    if (d >= monday) {
      weekData[dayIndex] += r.duration / 60;
    }
  });

  const maxMinutes = Math.max(...weekData, 10);
  weekData.forEach((mins, i) => {
    const barEl = document.createElement('div');
    barEl.style.cssText = `
      display: flex;
      flex-direction: column;
      align-items: center;
    `;
    const height = Math.max((mins / maxMinutes) * 100, 4);
    barEl.innerHTML = `
      <div class="chart-bar" style="height: ${height}px;"></div>
      <div class="chart-bar-label">${['一','二','三','四','五','六','日'][i]}</div>
    `;
    chartBars.appendChild(barEl);
  });

  // 成就列表
  const achievementList = document.getElementById('achievement-list');
  achievementList.innerHTML = '';

  const unlocked = store.getAchievements();
  ACHIEVEMENTS.forEach(a => {
    const el = document.createElement('div');
    el.className = 'glass-card settings-item';
    el.innerHTML = `
      <div class="settings-item-icon" style="opacity: ${unlocked.includes(a.id) ? 1 : 0.3}">${a.icon}</div>
      <div class="settings-item-content">
        <div class="settings-item-label" style="opacity: ${unlocked.includes(a.id) ? 1 : 0.5}">${a.name}</div>
        <div class="settings-item-desc">${a.desc}</div>
      </div>
      ${unlocked.includes(a.id) ? '<div class="achievement-badge">已解锁</div>' : ''}
    `;
    achievementList.appendChild(el);
  });
}

// ===== 事件绑定 =====
document.addEventListener('DOMContentLoaded', () => {
  // 页面导航
  document.querySelectorAll('[data-page]').forEach(el => {
    el.onclick = () => router.go(el.dataset.page);
  });

  // 扫描
  document.getElementById('btn-start-scan').onclick = () => scanModule.start();
  document.getElementById('btn-pause-scan').onclick = () => {
    if (scanModule.isPaused) scanModule.resume();
    else scanModule.pause();
  };
  document.getElementById('btn-end-scan').onclick = () => {
    scanModule.stop();
    router.go('home');
  };

  // 深呼吸
  document.querySelectorAll('.duration-opt').forEach(el => {
    el.onclick = () => breatheModule.setDuration(parseInt(el.dataset.duration));
  });
  document.getElementById('btn-start-breathe').onclick = () => breatheModule.start();
  document.getElementById('btn-end-breathe').onclick = () => breatheModule.stop();

  // 拉伸
  document.querySelectorAll('[data-part]').forEach(el => {
    el.onclick = () => stretchModule.start(el.dataset.part);
  });
  document.getElementById('btn-end-stretch').onclick = () => {
    stretchModule.stop();
    router.go('home');
  };

  // 音乐
  document.querySelectorAll('[data-music]').forEach(el => {
    el.onclick = () => musicModule.select(el.dataset.music);
  });
  document.getElementById('btn-play-music').onclick = () => musicModule.toggle();

  // 设置
  document.querySelectorAll('.toggle').forEach(el => {
    el.onclick = () => {
      el.classList.toggle('on');
      const settings = store.getSettings();
      settings[el.id.replace('toggle-', '')] = el.classList.contains('on');
      store.saveSettings(settings);
    };
  });

  document.getElementById('btn-clear-data').onclick = () => {
    if (confirm('确定清除所有数据？')) {
      store.clear();
      updateHome();
      alert('数据已清除');
    }
  };

  // 初始化
  updateHome();

  // 加载设置
  const settings = store.getSettings();
  if (settings.reminder) document.getElementById('toggle-reminder').classList.add('on');
  if (settings.music) document.getElementById('toggle-music').classList.add('on');
  if (settings.voice) document.getElementById('toggle-voice').classList.add('on');
});