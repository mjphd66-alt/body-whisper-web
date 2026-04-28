/**
 * 身体轻语 - 身体扫描模块
 * 13个身体部位从头到脚引导觉察
 */

class ScanModule {
  constructor() {
    // 13个身体部位配置
    this.parts = [
      { id: 'head', name: '头顶', guide: '感受你的头顶...有没有紧绷的感觉？', duration: 5000 },
      { id: 'forehead', name: '额头', guide: '注意你的额头...皱眉了吗？', duration: 4000 },
      { id: 'eyes', name: '眼睛', guide: '感受眼睛周围...它们累了吗？', duration: 4000 },
      { id: 'chin', name: '下巴/脸颊', guide: '放松你的下巴...让它自然垂下', duration: 4000 },
      { id: 'neck', name: '脖子', guide: '感受脖子...是不是有点僵硬？', duration: 5000 },
      { id: 'shoulders', name: '肩膀', guide: '注意你的肩膀...让它们放下', duration: 5000 },
      { id: 'chest', name: '胸口', guide: '感受胸口...呼吸是否顺畅？', duration: 4000 },
      { id: 'arms', name: '手臂', guide: '感受你的手臂和手...放松它们', duration: 4000 },
      { id: 'abdomen', name: '腹部', guide: '注意你的肚子...有没有紧张？', duration: 4000 },
      { id: 'lowerBack', name: '下背', guide: '感受下背部...久坐累了吗？', duration: 5000 },
      { id: 'thighs', name: '大腿', guide: '感受大腿的重量...', duration: 4000 },
      { id: 'calves', name: '小腿', guide: '注意小腿...', duration: 4000 },
      { id: 'feet', name: '脚', guide: '感受你的双脚...脚踏实地', duration: 5000 }
    ];

    this.currentIndex = 0;
    this.timer = null;
    this.isPaused = false;
    this.startTime = null;
    this.state = 'prepare'; // prepare, scanning, complete
  }

  /**
   * 重置扫描状态
   */
  reset() {
    this.stop();
    this.currentIndex = 0;
    this.state = 'prepare';
    this.updateUI();
  }

  /**
   * 更新UI显示
   */
  updateUI() {
    const prepareEl = document.getElementById('scan-prepare');
    const activeEl = document.getElementById('scan-active');
    const completeEl = document.getElementById('scan-complete');

    if (prepareEl) prepareEl.style.display = this.state === 'prepare' ? 'block' : 'none';
    if (activeEl) activeEl.style.display = this.state === 'scanning' ? 'block' : 'none';
    if (completeEl) completeEl.style.display = this.state === 'complete' ? 'block' : 'none';
  }

  /**
   * 开始扫描
   */
  start() {
    this.state = 'scanning';
    this.currentIndex = 0;
    this.startTime = Date.now();
    this.isPaused = false;
    this.updateUI();
    this.showPart();
    this.runTimer();
  }

  /**
   * 运行计时器
   */
  runTimer() {
    const part = this.parts[this.currentIndex];
    this.timer = setTimeout(() => {
      if (this.isPaused) return;

      this.currentIndex++;
      if (this.currentIndex >= this.parts.length) {
        this.complete();
      } else {
        this.showPart();
        this.runTimer();
      }
    }, part.duration);
  }

  /**
   * 显示当前部位
   */
  showPart() {
    const part = this.parts[this.currentIndex];

    // 清除所有active状态
    document.querySelectorAll('.body-part').forEach(el => {
      el.classList.remove('active');
    });

    // 添加当前部位active
    const partEl = document.getElementById('part-' + part.id);
    if (partEl) {
      partEl.classList.add('active');
    }

    // 更新文字
    const nameEl = document.getElementById('part-name');
    const guideEl = document.getElementById('part-guide');
    if (nameEl) nameEl.textContent = part.name;
    if (guideEl) guideEl.textContent = part.guide;

    // 更新进度条
    const progress = ((this.currentIndex + 1) / this.parts.length) * 100;
    const progressEl = document.getElementById('scan-progress-fill');
    if (progressEl) {
      progressEl.style.width = progress + '%';
    }
  }

  /**
   * 暂停扫描
   */
  pause() {
    this.isPaused = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    // 更新按钮文字
    const pauseBtn = document.getElementById('btn-pause-scan');
    if (pauseBtn) {
      pauseBtn.textContent = '继续';
      pauseBtn.onclick = () => this.resume();
    }
  }

  /**
   * 继续扫描
   */
  resume() {
    this.isPaused = false;
    this.runTimer();

    // 更新按钮文字
    const pauseBtn = document.getElementById('btn-pause-scan');
    if (pauseBtn) {
      pauseBtn.textContent = '暂停';
      pauseBtn.onclick = () => this.pause();
    }
  }

  /**
   * 结束扫描
   */
  stop() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.isPaused = false;
  }

  /**
   * 完成扫描
   */
  complete() {
    this.stop();
    this.state = 'complete';
    this.updateUI();

    // 清除所有active
    document.querySelectorAll('.body-part').forEach(el => {
      el.classList.remove('active');
    });

    // 计算时长
    const duration = Math.floor((Date.now() - this.startTime) / 1000);
    this.completedDuration = duration;
  }

  /**
   * 保存记录
   */
  saveRecord() {
    if (store) {
      store.saveRecord({
        type: 'scan',
        duration: this.completedDuration || 60
      });
    }
    router.goHome();
  }

  /**
   * 获取部位名称
   */
  getPartName(id) {
    const part = this.parts.find(p => p.id === id);
    return part ? part.name : id;
  }
}

// 创建全局实例
const scanModule = new ScanModule();