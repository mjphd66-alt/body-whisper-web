/**
 * 身体轻语 - 深呼吸模块
 * 4-2-6 呼吸法：吸气4秒 - 屏住2秒 - 呼气6秒
 */

class BreatheModule {
  constructor() {
    // 呼吸阶段配置
    this.phases = [
      { name: 'inhale', text: '吸气...', duration: 4 },
      { name: 'hold', text: '屏住...', duration: 2 },
      { name: 'exhale', text: '呼气...', duration: 6 }
    ];

    this.currentPhaseIndex = 0;
    this.countdown = 0;
    this.timer = null;
    this.cycleTimer = null;
    this.isPlaying = false;
    this.duration = 3; // 分钟
    this.startTime = null;
    this.elapsedTime = 0;
  }

  /**
   * 重置状态
   */
  reset() {
    this.stop();
    this.currentPhaseIndex = 0;
    this.isPlaying = false;
    this.elapsedTime = 0;
    this.updateUI();
  }

  /**
   * 设置时长
   */
  setDuration(minutes) {
    this.duration = minutes;

    // 更新UI
    document.querySelectorAll('.time-option').forEach(el => {
      el.classList.toggle('active', parseInt(el.dataset.duration) === minutes);
    });
  }

  /**
   * 更新UI显示
   */
  updateUI() {
    const circleEl = document.getElementById('breathe-circle');
    const phaseEl = document.getElementById('breathe-phase');
    const countEl = document.getElementById('breathe-count');
    const btnEl = document.getElementById('btn-start-breathe');

    if (!this.isPlaying) {
      // 准备状态
      if (circleEl) {
        circleEl.classList.remove('inhale', 'hold', 'exhale');
        circleEl.style.transform = 'scale(1)';
        circleEl.style.opacity = '0.8';
      }
      if (phaseEl) phaseEl.textContent = '准备开始';
      if (countEl) countEl.textContent = '--';
      if (btnEl) btnEl.textContent = '开始';
    }
  }

  /**
   * 开始呼吸练习
   */
  start() {
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.startTime = Date.now();
    this.elapsedTime = 0;
    this.currentPhaseIndex = 0;

    // 更新按钮
    const btnEl = document.getElementById('btn-start-breathe');
    if (btnEl) btnEl.textContent = '暂停';

    // 开始第一个周期
    this.runCycle();

    // 总时长计时
    this.cycleTimer = setInterval(() => {
      this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
      const targetSeconds = this.duration * 60;

      if (this.elapsedTime >= targetSeconds) {
        this.complete();
      }
    }, 1000);
  }

  /**
   * 运行一个呼吸周期
   */
  runCycle() {
    this.currentPhaseIndex = 0;
    this.executePhase();
  }

  /**
   * 执行当前阶段
   */
  executePhase() {
    const phase = this.phases[this.currentPhaseIndex];
    this.countdown = phase.duration;

    // 更新UI
    this.updatePhaseUI(phase);

    // 计时
    this.timer = setInterval(() => {
      this.countdown--;

      // 更新倒计时显示
      const countEl = document.getElementById('breathe-count');
      if (countEl) {
        countEl.textContent = this.countdown;
        countEl.classList.add('countdown-number');
        setTimeout(() => countEl.classList.remove('countdown-number'), 100);
      }

      if (this.countdown <= 0) {
        clearInterval(this.timer);
        this.timer = null;

        // 进入下一阶段
        this.currentPhaseIndex++;
        if (this.currentPhaseIndex >= this.phases.length) {
          // 完成一个周期，开始下一个
          this.runCycle();
        } else {
          this.executePhase();
        }
      }
    }, 1000);
  }

  /**
   * 更新阶段UI
   */
  updatePhaseUI(phase) {
    const circleEl = document.getElementById('breathe-circle');
    const phaseEl = document.getElementById('breathe-phase');
    const countEl = document.getElementById('breathe-count');

    // 更新圆圈动画
    if (circleEl) {
      circleEl.classList.remove('inhale', 'hold', 'exhale');
      circleEl.classList.add(phase.name);

      // 根据阶段调整大小
      if (phase.name === 'inhale') {
        circleEl.style.transform = 'scale(1.3)';
        circleEl.style.opacity = '1';
      } else if (phase.name === 'hold') {
        circleEl.style.transform = 'scale(1.3)';
        circleEl.style.opacity = '1';
      } else if (phase.name === 'exhale') {
        circleEl.style.transform = 'scale(1)';
        circleEl.style.opacity = '0.7';
      }
    }

    // 更新文字
    if (phaseEl) phaseEl.textContent = phase.text;
    if (countEl) countEl.textContent = this.countdown;
  }

  /**
   * 暂停
   */
  pause() {
    this.isPlaying = false;

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.cycleTimer) {
      clearInterval(this.cycleTimer);
      this.cycleTimer = null;
    }

    // 更新按钮
    const btnEl = document.getElementById('btn-start-breathe');
    if (btnEl) btnEl.textContent = '继续';
  }

  /**
   * 继续
   */
  resume() {
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.startTime = Date.now() - this.elapsedTime * 1000;

    // 更新按钮
    const btnEl = document.getElementById('btn-start-breathe');
    if (btnEl) btnEl.textContent = '暂停';

    // 继续当前阶段
    this.executePhase();

    // 总时长计时
    this.cycleTimer = setInterval(() => {
      this.elapsedTime = Math.floor((Date.now() - this.startTime) / 1000);
      const targetSeconds = this.duration * 60;

      if (this.elapsedTime >= targetSeconds) {
        this.complete();
      }
    }, 1000);
  }

  /**
   * 停止
   */
  stop() {
    this.isPlaying = false;

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.cycleTimer) {
      clearInterval(this.cycleTimer);
      this.cycleTimer = null;
    }
  }

  /**
   * 完成
   */
  complete() {
    this.stop();
    this.updateUI();

    // 保存记录
    if (store) {
      store.saveRecord({
        type: 'breathe',
        duration: this.elapsedTime
      });
    }

    // 返回首页
    router.goHome();
  }

  /**
   * 结束（用户主动结束）
   */
  end() {
    this.stop();
    this.updateUI();

    // 保存记录
    if (store && this.elapsedTime > 30) {
      store.saveRecord({
        type: 'breathe',
        duration: this.elapsedTime
      });
    }

    router.goHome();
  }
}

// 创建全局实例
const breatheModule = new BreatheModule();