/**
 * 身体轻语 - 音乐/音频模块
 * 使用 Web Audio API 生成环境音（白噪音、粉噪音等）
 */

class MusicModule {
  constructor() {
    // 音乐类型配置
    this.musicTypes = {
      ocean: { name: '海浪声', icon: '🌊', type: 'pink' },
      rain: { name: '雨声', icon: '🌧️', type: 'white' },
      forest: { name: '森林鸟鸣', icon: '🌲', type: 'nature' },
      night: { name: '夜晚轻音乐', icon: '🌙', type: 'ambient' }
    };

    this.currentMusic = 'ocean';
    this.isPlaying = false;
    this.audioContext = null;
    this.noiseNode = null;
    this.gainNode = null;
    this.lfoNode = null;
    this.filterNode = null;
  }

  /**
   * 重置状态
   */
  reset() {
    this.updateUI();
  }

  /**
   * 初始化 AudioContext
   */
  initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    // 如果 AudioContext 处于 suspended 状态，需要恢复
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * 更新UI显示
   */
  updateUI() {
    const iconEl = document.getElementById('music-icon');
    const nameEl = document.getElementById('music-name');
    const btnEl = document.getElementById('btn-play-music');
    const playerIconEl = document.getElementById('music-icon');

    const music = this.musicTypes[this.currentMusic];

    if (iconEl) iconEl.textContent = music.icon;
    if (nameEl) nameEl.textContent = music.name;
    if (btnEl) btnEl.textContent = this.isPlaying ? '暂停' : '播放';
    if (playerIconEl) {
      if (this.isPlaying) {
        playerIconEl.classList.add('playing');
      } else {
        playerIconEl.classList.remove('playing');
      }
    }

    // 更新选项激活状态
    document.querySelectorAll('.music-option').forEach(el => {
      el.classList.toggle('active', el.dataset.music === this.currentMusic);
    });
  }

  /**
   * 选择音乐类型
   */
  selectMusic(musicId) {
    if (!this.musicTypes[musicId]) return;

    // 如果正在播放，先停止再切换
    if (this.isPlaying) {
      this.stop();
    }

    this.currentMusic = musicId;
    this.updateUI();

    // 如果之前在播放，自动开始新音乐
    if (this.isPlaying) {
      this.play();
    }
  }

  /**
   * 播放/暂停切换
   */
  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * 播放
   */
  play() {
    this.initAudioContext();

    const music = this.musicTypes[this.currentMusic];

    // 根据类型生成不同的声音
    switch (music.type) {
      case 'pink':
        this.playPinkNoise(); // 海浪声（粉噪音 + 振幅调制）
        break;
      case 'white':
        this.playWhiteNoise(); // 雨声（白噪音 + 高通滤波）
        break;
      case 'nature':
        this.playNatureSound(); // 森林（暂用粉噪音）
        break;
      case 'ambient':
        this.playAmbientSound(); // 夜晚（暂用低频噪音）
        break;
    }

    this.isPlaying = true;
    this.updateUI();
  }

  /**
   * 播放粉噪音（海浪声）
   */
  playPinkNoise() {
    const bufferSize = 2 * this.audioContext.sampleRate;
    const noiseBuffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // 粉噪音算法
    let b0, b1, b2, b3, b4, b5, b6;
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    this.noiseNode = this.audioContext.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    // 创建振幅调制（模拟海浪节奏）
    this.lfoNode = this.audioContext.createOscillator();
    this.lfoGainNode = this.audioContext.createGain();
    this.lfoNode.frequency.value = 0.08; // 海浪节奏（约12秒一个周期）
    this.lfoGainNode.gain.value = 0.3;

    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.value = 0.5;

    // 连接节点
    this.lfoNode.connect(this.lfoGainNode);
    this.lfoGainNode.connect(this.gainNode.gain);
    this.noiseNode.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);

    this.noiseNode.start();
    this.lfoNode.start();
  }

  /**
   * 播放白噪音（雨声）
   */
  playWhiteNoise() {
    const bufferSize = 2 * this.audioContext.sampleRate;
    const noiseBuffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // 纯白噪音
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    this.noiseNode = this.audioContext.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    // 高通滤波器（让声音更像雨声）
    this.filterNode = this.audioContext.createBiquadFilter();
    this.filterNode.type = 'highpass';
    this.filterNode.frequency.value = 800;
    this.filterNode.Q.value = 1;

    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.value = 0.35;

    // 连接节点
    this.noiseNode.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);

    this.noiseNode.start();
  }

  /**
   * 播放自然音（森林 - 暂用粉噪音）
   */
  playNatureSound() {
    // 暂时用粉噪音模拟
    this.playPinkNoise();

    // 降低音量
    if (this.gainNode) {
      this.gainNode.gain.value = 0.3;
    }
  }

  /**
   * 播放氛围音（夜晚）
   */
  playAmbientSound() {
    const bufferSize = 2 * this.audioContext.sampleRate;
    const noiseBuffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // 低频噪音
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    this.noiseNode = this.audioContext.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    // 低通滤波器
    this.filterNode = this.audioContext.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = 200;
    this.filterNode.Q.value = 1;

    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.value = 0.25;

    // 连接节点
    this.noiseNode.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);

    this.noiseNode.start();
  }

  /**
   * 暂停
   */
  pause() {
    this.stop();
    this.isPlaying = false;
    this.updateUI();
  }

  /**
   * 停止所有音频
   */
  stop() {
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
      } catch (e) {}
      this.noiseNode = null;
    }

    if (this.lfoNode) {
      try {
        this.lfoNode.stop();
      } catch (e) {}
      this.lfoNode = null;
    }

    this.gainNode = null;
    this.filterNode = null;
    this.lfoGainNode = null;
  }

  /**
   * 设置音量
   */
  setVolume(value) {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(1, value));
    }
  }
}

// 创建全局实例
const musicModule = new MusicModule();