/**
 * 身体轻语 - 数据存储模块
 * 使用 localStorage 替代小程序的 wx.setStorageSync
 */

class Store {
  constructor() {
    this.prefix = 'bodywhisper_';
  }

  // ===== 记录相关 =====

  /**
   * 获取所有记录
   */
  getRecords() {
    try {
      const data = localStorage.getItem(this.prefix + 'records');
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('获取记录失败:', e);
      return [];
    }
  }

  /**
   * 保存一条记录
   */
  saveRecord(record) {
    try {
      const records = this.getRecords();
      const newRecord = {
        id: Date.now(),
        date: this.formatDate(new Date()),
        time: this.formatTime(new Date()),
        type: record.type || 'scan',
        duration: record.duration || 0,
        parts: record.parts || [],
        note: record.note || '',
        completed: true
      };
      records.unshift(newRecord);
      localStorage.setItem(this.prefix + 'records', JSON.stringify(records));
      return newRecord;
    } catch (e) {
      console.error('保存记录失败:', e);
      return null;
    }
  }

  /**
   * 删除一条记录
   */
  deleteRecord(id) {
    try {
      const records = this.getRecords();
      const index = records.findIndex(r => r.id === id);
      if (index > -1) {
        records.splice(index, 1);
        localStorage.setItem(this.prefix + 'records', JSON.stringify(records));
        return true;
      }
      return false;
    } catch (e) {
      console.error('删除记录失败:', e);
      return false;
    }
  }

  /**
   * 清空所有记录
   */
  clearRecords() {
    try {
      localStorage.removeItem(this.prefix + 'records');
      return true;
    } catch (e) {
      console.error('清空记录失败:', e);
      return false;
    }
  }

  /**
   * 获取记录数量
   */
  getRecordCount() {
    return this.getRecords().length;
  }

  // ===== 设置相关 =====

  /**
   * 获取设置
   */
  getSettings() {
    try {
      const data = localStorage.getItem(this.prefix + 'settings');
      return data ? JSON.parse(data) : {
        voiceEnabled: true,
        voiceSpeed: 'normal',
        soundEnabled: true,
        bgMusicEnabled: false
      };
    } catch (e) {
      console.error('获取设置失败:', e);
      return {
        voiceEnabled: true,
        voiceSpeed: 'normal',
        soundEnabled: true,
        bgMusicEnabled: false
      };
    }
  }

  /**
   * 保存设置
   */
  saveSettings(settings) {
    try {
      localStorage.setItem(this.prefix + 'settings', JSON.stringify(settings));
      return true;
    } catch (e) {
      console.error('保存设置失败:', e);
      return false;
    }
  }

  /**
   * 更新单个设置项
   */
  updateSetting(key, value) {
    const settings = this.getSettings();
    settings[key] = value;
    return this.saveSettings(settings);
  }

  // ===== 统计相关 =====

  /**
   * 获取统计数据
   */
  getStats() {
    const records = this.getRecords();
    const today = new Date().toDateString();

    return {
      totalSessions: records.length,
      todaySessions: records.filter(r => new Date(r.date).toDateString() === today).length,
      totalMinutes: Math.floor(records.reduce((sum, r) => sum + (r.duration || 0), 0) / 60),
      lastSessionDate: records.length > 0 ? records[0].date : null
    };
  }

  // ===== 隐私政策 =====

  /**
   * 检查是否已同意隐私政策
   */
  hasAgreedPrivacy() {
    return localStorage.getItem(this.prefix + 'privacy_agreed') === 'true';
  }

  /**
   * 同意隐私政策
   */
  agreePrivacy() {
    localStorage.setItem(this.prefix + 'privacy_agreed', 'true');
  }

  // ===== 清除所有数据 =====

  /**
   * 清除所有本地数据
   */
  clearAll() {
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith(this.prefix))
        .forEach(k => localStorage.removeItem(k));
      return true;
    } catch (e) {
      console.error('清除数据失败:', e);
      return false;
    }
  }

  // ===== 导出数据 =====

  /**
   * 导出记录为JSON
   */
  exportRecords() {
    const records = this.getRecords();
    const settings = this.getSettings();
    return JSON.stringify({ records, settings, exportDate: new Date().toISOString() }, null, 2);
  }

  // ===== 工具函数 =====

  formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  formatTime(date) {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }
}

// 创建全局实例
const store = new Store();