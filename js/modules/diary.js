/**
 * 身体轻语 - 记录模块
 * 显示和管理用户的觉察记录
 */

class DiaryModule {
  constructor() {
    this.records = [];
  }

  /**
   * 加载记录
   */
  loadRecords() {
    this.records = store.getRecords();
    this.updateUI();
  }

  /**
   * 更新UI显示
   */
  updateUI() {
    const emptyEl = document.getElementById('diary-empty');
    const listEl = document.getElementById('diary-list');
    const countEl = document.getElementById('diary-count');
    const itemsEl = document.getElementById('diary-items');

    if (this.records.length === 0) {
      // 显示空状态
      if (emptyEl) emptyEl.style.display = 'block';
      if (listEl) listEl.style.display = 'none';
    } else {
      // 显示列表
      if (emptyEl) emptyEl.style.display = 'none';
      if (listEl) listEl.style.display = 'block';
      if (countEl) countEl.textContent = `共 ${this.records.length} 条`;

      // 渲染记录列表
      if (itemsEl) {
        itemsEl.innerHTML = this.records.map(record => this.renderRecordItem(record)).join('');

        // 绑定删除事件
        itemsEl.querySelectorAll('.action-delete').forEach(el => {
          el.onclick = () => this.deleteRecord(parseInt(el.dataset.id));
        });
      }
    }
  }

  /**
   * 渲染单条记录
   */
  renderRecordItem(record) {
    const typeIcon = this.getTypeIcon(record.type);
    const partsHtml = record.parts && record.parts.length > 0
      ? record.parts.map(p => `<div class="part-tag">${scanModule.getPartName(p)}</div>`).join('')
      : '';
    const noteHtml = record.note ? `<div class="record-note">${record.note}</div>` : '';

    return `
      <div class="record-item fade-in">
        <div class="record-header">
          <div class="record-date">${record.date} ${typeIcon}</div>
          <div class="record-time">${record.time}</div>
        </div>
        ${partsHtml ? `<div class="record-parts">${partsHtml}</div>` : ''}
        ${noteHtml}
        <div class="record-actions">
          <div class="action-delete touchable" data-id="${record.id}">删除</div>
        </div>
      </div>
    `;
  }

  /**
   * 获取类型图标
   */
  getTypeIcon(type) {
    const icons = {
      scan: '🧘',
      breathe: '🌬️',
      stretch: '🤸',
      music: '🎵'
    };
    return icons[type] || '📝';
  }

  /**
   * 删除记录
   */
  deleteRecord(id) {
    if (confirm('确定要删除这条记录吗？')) {
      store.deleteRecord(id);
      this.loadRecords();

      // 更新首页的记录数量
      if (window.app) {
        app.updateRecordCount();
      }
    }
  }

  /**
   * 清空所有记录
   */
  clearAll() {
    if (confirm('确定要清空所有记录吗？此操作不可撤销。')) {
      store.clearRecords();
      this.records = [];
      this.updateUI();

      // 更新首页的记录数量
      if (window.app) {
        app.updateRecordCount();
      }
    }
  }

  /**
   * 导出记录
   */
  exportRecords() {
    const data = store.exportRecords();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // 创建下载链接
    const a = document.createElement('a');
    a.href = url;
    a.download = `身体轻语记录_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();

    // 清理
    URL.revokeObjectURL(url);
  }
}

// 创建全局实例
const diaryModule = new DiaryModule();