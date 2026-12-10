
// ToDoの追加・完了・削除・優先順位・締め切り管理
// 保存先は、このブラウザ内のlocalStorageです。

const STORAGE_KEY = 'class-todo-items-v1';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const priorityInput = document.getElementById('priority-input');
const deadlineInput = document.getElementById('deadline-input');

const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const sortSelect = document.getElementById('sort-select');

const calendarMonth = document.getElementById('calendar-month');
const calendarGrid = document.getElementById('calendar-grid');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

const priorityOrder = {
  high: 1,
  medium: 2,
  low: 3
};

const priorityLabels = {
  high: '高',
  medium: '中',
  low: '低'
};

const today = new Date();

let calendarDate = new Date(
  today.getFullYear(),
  today.getMonth(),
  1
);

let todos = loadTodos();

// 最初の表示
render();

// ToDoの追加
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  todos.push({
    id: crypto.randomUUID(),
    text: text,
    completed: false,
    priority: priorityInput.value,
    deadline: deadlineInput.value,
    createdAt: Date.now()
  });

  input.value = '';
  deadlineInput.value = '';
  priorityInput.value = 'medium';

  saveAndRender();

  input.focus();
});

// 並べ替え
sortSelect.addEventListener('change', () => {
  render();
});

// カレンダーの前月・翌月移動
prevMonthButton.addEventListener('click', () => {
  calendarDate.setMonth(calendarDate.getMonth() - 1);
  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  calendarDate.setMonth(calendarDate.getMonth() + 1);
  renderCalendar();
});

// 保存データの読み込み
function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    // 以前のToDoデータにも対応する
    return stored.map((todo, index) => ({
      ...todo,
      priority: priorityOrder[todo.priority]
        ? todo.priority
        : 'medium',
      deadline: typeof todo.deadline === 'string'
        ? todo.deadline
        : '',
      createdAt: Number.isFinite(todo.createdAt)
        ? todo.createdAt
        : index
    }));

  } catch {
    return [];
  }
}

// 保存して画面を更新
function saveAndRender() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );

  render();
}

// 一覧とカレンダーを更新
function render() {
  renderList();
  renderCalendar();
}

// ToDoの並べ替え
function getSortedTodos() {
  const sorted = [...todos];

  const sortType = sortSelect.value;

  if (sortType === 'priority') {
    sorted.sort((a, b) => {
      const priorityDifference =
        priorityOrder[a.priority] -
        priorityOrder[b.priority];

      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      return a.createdAt - b.createdAt;
    });

  } else if (sortType === 'date') {
    sorted.sort((a, b) => {
      if (!a.deadline && !b.deadline) {
        return a.createdAt - b.createdAt;
      }

      if (!a.deadline) return 1;
      if (!b.deadline) return -1;

      return a.deadline.localeCompare(b.deadline);
    });

  } else {
    sorted.sort((a, b) => {
      return a.createdAt - b.createdAt;
    });
  }

  return sorted;
}

// ToDo一覧の表示
function renderList() {
  list.replaceChildren();

  const sortedTodos = getSortedTodos();

  for (const todo of sortedTodos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = Boolean(todo.completed);

    check.setAttribute(
      'aria-label',
      todo.text + 'を完了にする'
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    // ToDoの内容をまとめる
    const content = document.createElement('div');
    content.className = 'todo-content';

    const text = document.createElement('span');

    text.className = 'todo-text';
    text.textContent = todo.text;

    content.append(text);

    // 優先順位と期限
    const meta = document.createElement('div');
    meta.className = 'todo-meta';

    const priority = document.createElement('span');

    priority.className =
      'priority-badge priority-' + todo.priority;

    priority.textContent =
      '優先度：' + priorityLabels[todo.priority];

    meta.append(priority);

    // 締め切り日の表示
    if (todo.deadline) {
      const deadline = document.createElement('span');

      deadline.className = 'deadline-label';
      deadline.textContent =
        '期限：' + formatDate(todo.deadline);

      meta.append(deadline);
    }

    content.append(meta);

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      todo.text + 'を削除'
    );

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        item => item.id !== todo.id
      );

      saveAndRender();
    });

    item.append(check, content, deleteButton);

    list.append(item);
  }

  emptyMessage.hidden = todos.length > 0;
}

// 日付を読みやすい形式に変換
function formatDate(dateString) {
  const parts = dateString.split('-');

  return Number(parts[1]) + '月' +
         Number(parts[2]) + '日';
}

// カレンダーの表示
function renderCalendar() {
  calendarGrid.replaceChildren();

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  calendarMonth.textContent =
    year + '年 ' + (month + 1) + '月';

  // 月初と月末
  const firstDay = new Date(year, month, 1);

  const lastDay = new Date(year, month + 1, 0);

  // 月曜日始まりにする
  const startOffset = (firstDay.getDay() + 6) % 7;

  // その月の日数
  const daysInMonth = lastDay.getDate();

  // カレンダーのマスを作成
  const totalCells = Math.ceil(
    (startOffset + daysInMonth) / 7
  ) * 7;

  for (let i = 0; i < totalCells; i++) {
    const dayNumber = i - startOffset + 1;

    const cell = document.createElement('div');

    // 前月・翌月の空白部分
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      cell.className = 'calendar-day empty';

      calendarGrid.append(cell);
      continue;
    }

    cell.className = 'calendar-day';

    // 今日の日付を強調
    if (
      year === today.getFullYear() &&
      month === today.getMonth() &&
      dayNumber === today.getDate()
    ) {
      cell.classList.add('today');
    }

    // 日付の表示
    const dateLabel = document.createElement('span');

    dateLabel.className = 'calendar-date';
    dateLabel.textContent = dayNumber;

    cell.append(dateLabel);

    // その日のToDoを取得
    const dateString =
      year + '-' +
      String(month + 1).padStart(2, '0') + '-' +
      String(dayNumber).padStart(2, '0');

    const dayTodos = todos.filter(todo => {
      return todo.deadline === dateString;
    });

    // 締め切りのあるToDoを表示
    for (const todo of dayTodos) {
      const task = document.createElement('span');

      task.className =
        'calendar-task ' + todo.priority;

      if (todo.completed) {
        task.classList.add('completed-task');
      }

      task.textContent = todo.text;

      task.title =
        todo.text +
        '（優先度：' +
        priorityLabels[todo.priority] +
        '）';

      cell.append(task);
    }

    calendarGrid.append(cell);
  }
}
