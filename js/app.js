/**
 * 身体轻语 - 应用入口
 * 初始化和事件绑定
 */

const app = {
  settings: null,

  /**
   * 初始化应用
   */
  init() {
    // 加载设置
    this.settings = store.getSettings();

    // 绑定事件
    this.bindEvents();

    // 更新记录数量
    this.updateRecordCount();

    // 检查隐私政策（可选）
    this.checkPrivacy();
  },

  /**
   * 绑定所有事件
   */
  bindEvents() {
    // ===== 页面导航事件 =====
    document.querySelectorAll('[data-page]').forEach(el => {
      el.onclick = (e) => {
        e.preventDefault();
        const pageId = el.dataset.page;

        // 处理带有模式的跳转（首页三个小按钮）
        if (el.dataset.mode) {
          router.showPage(pageId);
          // 根据模式跳转到对应页面
          setTimeout(() => {
            if (el.dataset.mode === 'breathe') {
              router.showPage('breathe');
            } else if (el.dataset.mode === 'stretch') {
              router.showPage('stretch');
            } else if (el.dataset.mode === 'music') {
              router.showPage('music');
            }
          }, 100);
        } else {
          router.showPage(pageId);
        }
      };
    });

    // ===== 身体扫描 =====
    const startScanBtn = document.getElementById('btn-start-scan');
    if (startScanBtn) {
      startScanBtn.onclick = () => scanModule.start();
    }

    const pauseScanBtn = document.getElementById('btn-pause-scan');
    if (pauseScanBtn) {
      pauseScanBtn.onclick = () => {
        if (scanModule.isPaused) {
          scanModule.resume();
        } else {
          scanModule.pause();
        }
      };
    }

    const endScanBtn = document.getElementById('btn-end-scan');
    if (endScanBtn) {
      endScanBtn.onclick = () => {
        scanModule.stop();
        router.goHome();
      };
    }

    const saveRecordBtn = document.getElementById('btn-save-record');
    if (saveRecordBtn) {
      saveRecordBtn.onclick = () => scanModule.saveRecord();
    }

    const skipRecordBtn = document.getElementById('btn-skip-record');
    if (skipRecordBtn) {
      skipRecordBtn.onclick = () => router.goHome();
    }

    // ===== 深呼吸 =====
    document.querySelectorAll('.time-option').forEach(el => {
      el.onclick = () => {
        const duration = parseInt(el.dataset.duration);
        breatheModule.setDuration(duration);
      };
    });

    const startBreatheBtn = document.getElementById('btn-start-breathe');
    if (startBreatheBtn) {
      startBreatheBtn.onclick = () => {
        if (breatheModule.isPlaying) {
          breatheModule.pause();
        } else {
          breatheModule.start();
        }
      };
    }

    const endBreatheBtn = document.getElementById('btn-end-breathe');
    if (endBreatheBtn) {
      endBreatheBtn.onclick = () => breatheModule.end();
    }

    // ===== 拉伸 =====
    document.querySelectorAll('[data-part]').forEach(el => {
      el.onclick = () => {
        stretchModule.selectPart(el.dataset.part);
      };
    });

    const endStretchBtn = document.getElementById('btn-end-stretch');
    if (endStretchBtn) {
      endStretchBtn.onclick = () => stretchModule.end();
    }

    // ===== 音乐 =====
    document.querySelectorAll('[data-music]').forEach(el => {
      el.onclick = () => {
        musicModule.selectMusic(el.dataset.music);
      };
    });

    const playMusicBtn = document.getElementById('btn-play-music');
    if (playMusicBtn) {
      playMusicBtn.onclick = () => musicModule.toggle();
    }

    // ===== 记录 =====
    const exportBtn = document.getElementById('btn-export');
    if (exportBtn) {
      exportBtn.onclick = () => diaryModule.exportRecords();
    }

    const clearBtn = document.getElementById('btn-clear');
    if (clearBtn) {
      clearBtn.onclick = () => diaryModule.clearAll();
    }

    // ===== 设置 =====
    const voiceToggle = document.getElementById('toggle-voice');
    if (voiceToggle) {
      voiceToggle.onclick = () => {
        this.settings.voiceEnabled = !this.settings.voiceEnabled;
        voiceToggle.classList.toggle('off', !this.settings.voiceEnabled);
        store.saveSettings(this.settings);
      };
    }

    const soundToggle = document.getElementById('toggle-sound');
    if (soundToggle) {
      soundToggle.onclick = () => {
        this.settings.soundEnabled = !this.settings.soundEnabled;
        soundToggle.classList.toggle('off', !this.settings.soundEnabled);
        store.saveSettings(this.settings);
      };
    }

    document.querySelectorAll('[data-speed]').forEach(el => {
      el.onclick = () => {
        this.settings.voiceSpeed = el.dataset.speed;
        document.querySelectorAll('[data-speed]').forEach(opt => {
          opt.classList.toggle('active', opt.dataset.speed === el.dataset.speed);
        });
        store.saveSettings(this.settings);
      };
    });

    const clearDataBtn = document.getElementById('btn-clear-data');
    if (clearDataBtn) {
      clearDataBtn.onclick = () => {
        if (confirm('确定要清除所有数据吗？此操作不可撤销。')) {
          store.clearAll();
          this.settings = store.getSettings();
          this.updateRecordCount();
          alert('数据已清除');
        }
      };
    }
  },

  /**
   * 更新记录数量显示
   */
  updateRecordCount() {
    const countEl = document.getElementById('record-count');
    const count = store.getRecordCount();

    if (countEl) {
      if (count > 0) {
        countEl.textContent = `${count}条`;
        countEl.style.display = 'inline';
      } else {
        countEl.style.display = 'none';
      }
    }
  },

  /**
   * 加载设置到UI
   */
  loadSettings() {
    this.settings = store.getSettings();

    // 更新开关状态
    const voiceToggle = document.getElementById('toggle-voice');
    if (voiceToggle) {
      voiceToggle.classList.toggle('off', !this.settings.voiceEnabled);
    }

    const soundToggle = document.getElementById('toggle-sound');
    if (soundToggle) {
      soundToggle.classList.toggle('off', !this.settings.soundEnabled);
    }

    // 更新速度选项
    document.querySelectorAll('[data-speed]').forEach(el => {
      el.classList.toggle('active', el.dataset.speed === this.settings.voiceSpeed);
    });
  },

  /**
   * 检查隐私政策
   */
  checkPrivacy() {
    // 对于Web版本，不需要强制隐私弹窗
    // 用户可以在设置页查看隐私政策
  }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});

// 导出到全局
window.app = app;