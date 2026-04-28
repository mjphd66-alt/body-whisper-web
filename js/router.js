/**
 * 身体轻语 - 路由模块
 * 简单的 Hash 路由系统
 */

class Router {
  constructor() {
    this.currentPage = 'home';
    this.history = ['home'];
    this.pageTransitionDuration = 300;

    // 监听 hash 变化
    window.addEventListener('hashchange', () => this.onHashChange());

    // 初始化
    this.init();
  }

  init() {
    // 根据当前 hash 显示页面
    const hash = location.hash.slice(1) || 'home';
    this.showPage(hash, false);
  }

  onHashChange() {
    const hash = location.hash.slice(1) || 'home';
    if (hash !== this.currentPage) {
      this.showPage(hash, true);
    }
  }

  /**
   * 显示指定页面
   * @param {string} pageId - 页面ID（不含 'page-' 前缀）
   * @param {boolean} animate - 是否使用动画
   */
  showPage(pageId, animate = true) {
    const prevPage = document.getElementById('page-' + this.currentPage);
    const nextPage = document.getElementById('page-' + pageId);

    if (!nextPage) {
      console.warn('页面不存在:', pageId);
      return;
    }

    // 更新历史
    if (this.currentPage !== pageId) {
      this.history.push(pageId);
    }

    // 更新 hash
    location.hash = pageId;

    // 执行页面切换
    if (animate && prevPage) {
      // 添加退出动画
      prevPage.classList.add('exit');
      prevPage.classList.remove('active');

      // 显示新页面并添加进入动画
      nextPage.classList.add('active');
      nextPage.classList.add('fade-in');

      // 移除动画类
      setTimeout(() => {
        prevPage.classList.remove('exit');
        nextPage.classList.remove('fade-in');
      }, this.pageTransitionDuration);
    } else {
      // 无动画直接切换
      if (prevPage) {
        prevPage.classList.remove('active');
      }
      nextPage.classList.add('active');
    }

    this.currentPage = pageId;

    // 触发页面事件
    this.onPageChange(pageId);
  }

  /**
   * 返回上一页
   */
  back() {
    if (this.history.length > 1) {
      this.history.pop(); // 移除当前页
      const prevPage = this.history[this.history.length - 1];
      this.showPage(prevPage, true);
    } else {
      this.showPage('home', true);
    }
  }

  /**
   * 返回首页
   */
  goHome() {
    this.history = ['home'];
    this.showPage('home', true);
  }

  /**
   * 页面切换回调
   */
  onPageChange(pageId) {
    // 根据页面执行特定操作
    switch (pageId) {
      case 'home':
        // 更新记录数量
        if (window.app) {
          app.updateRecordCount();
        }
        break;
      case 'diary':
        // 刷新日记列表
        if (window.diaryModule) {
          diaryModule.loadRecords();
        }
        break;
      case 'settings':
        // 加载设置
        if (window.app) {
          app.loadSettings();
        }
        break;
      case 'scan':
        // 重置扫描页面
        if (window.scanModule) {
          scanModule.reset();
        }
        break;
      case 'breathe':
        // 重置呼吸页面
        if (window.breatheModule) {
          breatheModule.reset();
        }
        break;
      case 'stretch':
        // 重置拉伸页面
        if (window.stretchModule) {
          stretchModule.reset();
        }
        break;
      case 'music':
        // 重置音乐页面
        if (window.musicModule) {
          musicModule.reset();
        }
        break;
    }
  }

  /**
   * 获取当前页面ID
   */
  getCurrentPage() {
    return this.currentPage;
  }
}

// 创建全局实例
const router = new Router();