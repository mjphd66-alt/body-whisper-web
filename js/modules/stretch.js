/**
 * 身体轻语 - 拉伸引导模块
 * 颈/肩/腰/全身拉伸动作
 */

class StretchModule {
  constructor() {
    // 各部位拉伸动作配置
    this.stretches = {
      neck: [
        { name: '颈部前倾', guide: '慢慢将头向前低下，感受后颈的拉伸...', duration: 15, icon: '🗣️' },
        { name: '颈部后仰', guide: '慢慢抬头向后，感受前颈的拉伸...', duration: 15, icon: '🗣️' },
        { name: '左侧拉伸', guide: '将右耳靠近右肩，感受左侧颈部的拉伸...', duration: 15, icon: '🗣️' },
        { name: '右侧拉伸', guide: '将左耳靠近左肩，感受右侧颈部的拉伸...', duration: 15, icon: '🗣️' },
        { name: '颈部旋转', guide: '慢慢转动头部，顺时针方向...', duration: 20, icon: '🗣️' }
      ],
      shoulders: [
        { name: '耸肩放松', guide: '深吸气时耸起肩膀，呼气时放下...', duration: 15, icon: '💪' },
        { name: '肩部绕环', guide: '肩膀向后绕环，幅度尽量大...', duration: 20, icon: '💪' },
        { name: '右臂拉伸', guide: '右手横过胸前，左手轻压...', duration: 15, icon: '💪' },
        { name: '左臂拉伸', guide: '左手横过胸前，右手轻压...', duration: 15, icon: '💪' }
      ],
      back: [
        { name: '腰部扭转', guide: '坐直，慢慢向左扭转上半身...', duration: 20, icon: '🧘' },
        { name: '右侧扭转', guide: '慢慢向右扭转上半身...', duration: 20, icon: '🧘' },
        { name: '侧腰拉伸', guide: '举起右手，向左弯腰...', duration: 15, icon: '🧘' },
        { name: '另一侧拉伸', guide: '举起左手，向右弯腰...', duration: 15, icon: '🧘' }
      ],
      full: [
        { name: '颈部放松', guide: '慢慢转动头部，放松颈部...', duration: 15, icon: '✨' },
        { name: '肩部绕环', guide: '肩膀向后绕环...', duration: 15, icon: '✨' },
        { name: '手臂伸展', guide: '双手向上伸展，感受全身拉伸...', duration: 20, icon: '✨' },
        { name: '腰部扭转', guide: '向左右扭转腰部...', duration: 15, icon: '✨' },
        { name: '腿部伸展', guide: '伸展双腿，放松肌肉...', duration: 15, icon: '✨' }
      ]
    };

    this.currentPart = null;
    this.currentIndex = 0;
    this.timer = null;
    this.isStretching = false;
    this.startTime = null;
  }

  /**
   * 重置状态
   */
  reset() {
    this.stop();
    this.currentPart = null;
    this.currentIndex = 0;
    this.isStretching = false;
    this.updateUI();
  }

  /**
   * 更新UI显示
   */
  updateUI() {
    const selectEl = document.getElementById('stretch-select');
    const actionEl = document.getElementById('stretch-action');

    if (selectEl) selectEl.style.display = this.isStretching ? 'none' : 'grid';
    if (actionEl) actionEl.style.display = this.isStretching ? 'block' : 'none';
  }

  /**
   * 选择拉伸部位
   */
  selectPart(partId) {
    if (!this.stretches[partId]) return;

    this.currentPart = partId;
    this.currentIndex = 0;
    this.isStretching = true;
    this.startTime = Date.now();
    this.updateUI();
    this.runAction();
  }

  /**
   * 执行当前动作
   */
  runAction() {
    const actions = this.stretches[this.currentPart];
    if (this.currentIndex >= actions.length) {
      this.complete();
      return;
    }

    const action = actions[this.currentIndex];
    let countdown = action.duration;

    // 更新UI
    this.updateActionUI(action, countdown);

    // 计时
    this.timer = setInterval(() => {
      countdown--;

      // 更新倒计时
      const countEl = document.getElementById('stretch-count');
      if (countEl) countEl.textContent = countdown;

      if (countdown <= 0) {
        clearInterval(this.timer);
        this.timer = null;

        // 进入下一个动作
        this.currentIndex++;
        this.runAction();
      }
    }, 1000);
  }

  /**
   * 更新动作UI
   */
  updateActionUI(action, countdown) {
    const figureEl = document.getElementById('stretch-figure');
    const nameEl = document.getElementById('stretch-name');
    const guideEl = document.getElementById('stretch-guide');
    const countEl = document.getElementById('stretch-count');

    if (figureEl) figureEl.textContent = action.icon;
    if (nameEl) nameEl.textContent = action.name;
    if (guideEl) guideEl.textContent = action.guide;
    if (countEl) countEl.textContent = countdown;
  }

  /**
   * 停止
   */
  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isStretching = false;
  }

  /**
   * 完成
   */
  complete() {
    this.stop();
    this.updateUI();

    // 计算时长
    const duration = Math.floor((Date.now() - this.startTime) / 1000);

    // 保存记录
    if (store) {
      store.saveRecord({
        type: 'stretch',
        duration: duration
      });
    }

    // 返回首页
    router.goHome();
  }

  /**
   * 用户主动结束
   */
  end() {
    this.stop();
    this.updateUI();

    // 计算时长
    const duration = Math.floor((Date.now() - this.startTime) / 1000);

    // 保存记录（超过10秒才保存）
    if (store && duration > 10) {
      store.saveRecord({
        type: 'stretch',
        duration: duration
      });
    }

    router.goHome();
  }
}

// 创建全局实例
const stretchModule = new StretchModule();