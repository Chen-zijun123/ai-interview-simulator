/* ============================
   AI Mock Interview - App Logic
   ============================ */

// ---------- 全局状态 ----------
const state = {
  currentPage: 'home',
  position: '',
  customPosition: '',
  interviewType: '',
  timeLimit: false,
  timeMinutes: 3,
  apiKey: '',
  language: 'zh',
  questions: [],
  currentQuestionIndex: 0,
  answers: [],
  timerInterval: null,
  timeRemaining: 0,
  interviewStartTime: null,
  isInterviewing: false,
  chatHistory: [],
  isAiTyping: false
};

// ---------- 初始化 ----------
document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  loadQuestions();
  updateSettingsUI();
});

// ---------- 页面导航 ----------
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');
  state.currentPage = pageId;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function goToHome() {
  showPage('home');
  resetInterviewState();
}

function goToPosition() {
  showPage('position');
  document.getElementById('custom-input-wrapper').classList.add('hidden');
  document.getElementById('btn-next-type').disabled = true;
  // Reset selection
  document.querySelectorAll('#position-grid .select-card').forEach(c => c.classList.remove('selected'));
  state.position = '';
  state.customPosition = '';
}

function goToType() {
  showPage('type');
  document.getElementById('btn-next-settings').disabled = true;
  document.querySelectorAll('#type-grid .select-card').forEach(c => c.classList.remove('selected'));
  state.interviewType = '';
}

function goToSettings() {
  showPage('settings');
  updateSettingsSummary();
  // Load API key if saved
  if (state.apiKey) {
    document.getElementById('api-key-input').value = state.apiKey;
  }
}

function goToHistory() {
  showPage('history');
  renderHistory();
}

// ---------- 岗位选择 ----------
function selectPosition(card) {
  document.querySelectorAll('#position-grid .select-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  state.position = card.dataset.value;
  document.getElementById('custom-input-wrapper').classList.add('hidden');
  
  if (state.position === 'custom') {
    document.getElementById('custom-input-wrapper').classList.remove('hidden');
    document.getElementById('btn-next-type').disabled = true;
  } else {
    document.getElementById('btn-next-type').disabled = false;
  }
}

function toggleCustomInput() {
  const card = document.querySelector('#position-grid .select-card[data-value="custom"]');
  selectPosition(card);
  document.getElementById('custom-position').focus();
}

function confirmCustomPosition() {
  const input = document.getElementById('custom-position').value.trim();
  if (input) {
    state.customPosition = input;
    state.position = input;
    document.getElementById('btn-next-type').disabled = false;
    // Update the card text
    const card = document.querySelector('#position-grid .select-card[data-value="custom"]');
    card.querySelector('h3').textContent = input;
    card.querySelector('p').textContent = 'Custom Position';
  }
}

// 监听自定义输入回车
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('custom-position')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirmCustomPosition();
  });
});

// ---------- 面试类型选择 ----------
function selectType(card) {
  document.querySelectorAll('#type-grid .select-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  state.interviewType = card.dataset.value;
  document.getElementById('btn-next-settings').disabled = false;
}

// ---------- 面试设置 ----------
function toggleTimeLimit() {
  const toggle = document.getElementById('time-limit-toggle');
  const options = document.getElementById('time-limit-options');
  state.timeLimit = toggle.checked;
  if (state.timeLimit) {
    options.classList.remove('hidden');
    // 默认选中3分钟
    const defaultChip = options.querySelector('[data-time="3"]');
    if (defaultChip && !defaultChip.classList.contains('selected')) {
      selectTime(defaultChip);
    }
  } else {
    options.classList.add('hidden');
    state.timeMinutes = 0;
  }
  updateSettingsSummary();
}

function selectTime(chip) {
  document.querySelectorAll('.time-chip').forEach(c => c.classList.remove('selected'));
  chip.classList.add('selected');
  state.timeMinutes = parseInt(chip.dataset.time);
  updateSettingsSummary();
}

function updateSettingsSummary() {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  document.getElementById('summary-position').textContent = posName || '-';
  document.getElementById('summary-type').textContent = state.interviewType || '-';
  document.getElementById('summary-time').textContent = state.timeLimit ? `${state.timeMinutes} 分钟` : '不限时';
}

function toggleSettingsModal() {
  const modal = document.getElementById('settings-modal');
  modal.classList.toggle('hidden');
  if (!modal.classList.contains('hidden')) {
    document.getElementById('modal-api-key').value = state.apiKey || '';
    // Update language buttons
    document.querySelectorAll('.lang-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === state.language);
    });
  }
}

function setLanguage(lang) {
  state.language = lang;
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === lang);
  });
}

function saveSettings() {
  state.apiKey = document.getElementById('modal-api-key').value.trim();
  saveSettingsToStorage();
  toggleSettingsModal();
  // Also update the settings page input
  if (document.getElementById('api-key-input')) {
    document.getElementById('api-key-input').value = state.apiKey;
  }
}

function toggleApiKeyVisibility() {
  const input = document.getElementById('api-key-input');
  input.type = input.type === 'password' ? 'text' : 'password';
}

// ---------- 题库加载 ----------
async function loadQuestions() {
  try {
    const response = await fetch('questions.json');
    const data = await response.json();
    state.questionBank = data;
  } catch (e) {
    console.warn('题库加载失败，将使用内置题库', e);
    state.questionBank = null;
  }
}

function getQuestionsForInterview() {
  const posKey = ['AI产品经理', 'AI内容运营', '营销增长运营'].includes(state.position)
    ? state.position
    : '自定义';
  
  const typeKey = state.interviewType;
  
  if (state.questionBank && state.questionBank[posKey] && state.questionBank[posKey][typeKey]) {
    return state.questionBank[posKey][typeKey];
  }
  
  // Fallback
  return [
    { id: 1, zh: '请做一个简短的自我介绍。', en: 'Please give a brief self-introduction.' },
    { id: 2, zh: '你为什么选择这个岗位？', en: 'Why did you choose this position?' },
    { id: 3, zh: '请描述你最有成就感的一个项目。', en: 'Describe a project you are most proud of.' },
    { id: 4, zh: '你如何应对工作中的压力？', en: 'How do you handle work-related stress?' },
    { id: 5, zh: '你的职业规划是什么？', en: 'What are your career plans?' }
  ];
}

// ---------- 面试开始 ----------
function startInterview() {
  const apiKey = document.getElementById('api-key-input').value.trim() || state.apiKey;
  state.apiKey = apiKey;
  saveSettingsToStorage();
  
  if (!state.apiKey) {
    showLoading(false);
    alert('请先配置 DeepSeek API Key');
    return;
  }
  
  if (!state.position || !state.interviewType) {
    alert('请先选择岗位和面试类型');
    return;
  }
  
  state.questions = getQuestionsForInterview();
  state.currentQuestionIndex = 0;
  state.answers = [];
  state.chatHistory = [];
  state.isInterviewing = true;
  state.interviewStartTime = Date.now();
  
  showPage('interview');
  updateInterviewInfo();
  
  // 清空聊天
  document.getElementById('chat-messages').innerHTML = '';
  
  // 发送第一道题
  setTimeout(() => askQuestion(), 500);
}

function updateInterviewInfo() {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  document.getElementById('interview-info').textContent = `${posName} · ${state.interviewType}`;
  
  if (state.timeLimit) {
    document.getElementById('timer-display').classList.remove('hidden');
    startTimer();
  } else {
    document.getElementById('timer-display').classList.add('hidden');
  }
}

// ---------- 计时器 ----------
function startTimer() {
  state.timeRemaining = state.timeMinutes * 60;
  updateTimerDisplay();
  
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    state.timeRemaining--;
    updateTimerDisplay();
    
    if (state.timeRemaining <= 30) {
      document.getElementById('timer-display').classList.add('warning');
    }
    
    if (state.timeRemaining <= 0) {
      clearInterval(state.timerInterval);
      addSystemMessage('⏰ 时间到！当前题目回答时间已结束。');
      moveToNextQuestion();
    }
  }, 1000);
}

function resetTimer() {
  clearInterval(state.timerInterval);
  document.getElementById('timer-display').classList.remove('warning');
  if (state.timeLimit) {
    state.timeRemaining = state.timeMinutes * 60;
    updateTimerDisplay();
    startTimer();
  }
}

function updateTimerDisplay() {
  const mins = Math.floor(state.timeRemaining / 60);
  const secs = state.timeRemaining % 60;
  document.getElementById('timer-text').textContent = 
    `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ---------- 提问 ----------
async function askQuestion() {
  if (state.currentQuestionIndex >= state.questions.length) {
    endInterview();
    return;
  }
  
  const question = state.questions[state.currentQuestionIndex];
  const qNum = state.currentQuestionIndex + 1;
  const total = state.questions.length;
  
  // 构建问题文本
  let questionText = '';
  if (state.language === 'en') {
    questionText = question.en;
  } else if (state.language === 'mixed') {
    questionText = question.zh + '\n\n' + question.en;
  } else {
    questionText = question.zh;
  }
  
  // 如果有API Key，使用AI增强问题
  if (state.apiKey && state.currentQuestionIndex === 0) {
    // 第一题用AI增强
    addChatMessage('ai', questionText, `Question ${qNum}/${total}`);
    await generateAIQuestion(question, qNum, total);
  } else {
    addChatMessage('ai', questionText, `Question ${qNum}/${total}`);
  }
  
  // 重置计时器
  if (state.timeLimit) {
    resetTimer();
  }
  
  // 聚焦输入框
  setTimeout(() => {
    const input = document.getElementById('chat-input');
    if (input) input.focus();
  }, 100);
}

async function generateAIQuestion(baseQuestion, qNum, total) {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  const systemPrompt = `你是一位专业的AI面试官，正在对候选人进行${posName}岗位的${state.interviewType}。
面试语言偏好：${state.language === 'en' ? '英语' : state.language === 'mixed' ? '中英混合' : '中文'}。
请根据以下基础题目，生成一个更具体、更有深度的面试问题。你可以在问题中加入适当的追问引导。
请直接输出问题，不要添加任何前缀或说明。`;

  const userPrompt = `基础题目：${baseQuestion.zh}\n这是第${qNum}/${total}题。请生成一个更具体的问题。`;

  try {
    const aiQuestion = await callDeepSeek(systemPrompt, userPrompt);
    if (aiQuestion && aiQuestion !== baseQuestion.zh) {
      // 替换最后一条AI消息
      const messages = document.getElementById('chat-messages');
      const lastAiMsg = messages.querySelector('.chat-message.ai:last-child .chat-bubble');
      if (lastAiMsg) {
        const qLabel = lastAiMsg.querySelector('.question-number');
        lastAiMsg.innerHTML = '';
        if (qLabel) {
          lastAiMsg.appendChild(qLabel.cloneNode(true));
        }
        lastAiMsg.appendChild(document.createTextNode(aiQuestion));
      }
      // 更新存储的问题
      state.questions[state.currentQuestionIndex].aiEnhanced = aiQuestion;
    }
  } catch (e) {
    console.warn('AI增强问题失败，使用基础题目', e);
  }
}

// ---------- 发送消息 ----------
async function sendMessage() {
  if (state.isAiTyping) return;
  
  const input = document.getElementById('chat-input');
  const answer = input.value.trim();
  if (!answer) return;
  
  // 保存答案
  const question = state.questions[state.currentQuestionIndex];
  state.answers.push({
    question: question.aiEnhanced || (state.language === 'en' ? question.en : question.zh),
    questionZh: question.zh,
    questionEn: question.en,
    answer: answer,
    timestamp: Date.now()
  });
  
  // 显示用户消息
  addChatMessage('user', answer);
  input.value = '';
  input.style.height = 'auto';
  
  // AI 追问（如果有API Key）
  if (state.apiKey) {
    state.isAiTyping = true;
    disableInput(true);
    showTypingIndicator();
    
    try {
      const followUp = await generateFollowUp(answer);
      removeTypingIndicator();
      if (followUp) {
        addChatMessage('ai', followUp);
      }
    } catch (e) {
      removeTypingIndicator();
      console.warn('追问生成失败', e);
    }
    
    state.isAiTyping = false;
    disableInput(false);
  }
  
  // 自动进入下一题
  setTimeout(() => {
    if (state.currentQuestionIndex < state.questions.length - 1) {
      addDivider();
      state.currentQuestionIndex++;
      askQuestion();
    } else {
      // 所有题目回答完毕
      if (state.isInterviewing) {
        addSystemMessage('所有题目已回答完毕，正在生成反馈报告...');
        endInterview();
      }
    }
  }, state.apiKey ? 2000 : 800);
}

async function generateFollowUp(answer) {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  const question = state.questions[state.currentQuestionIndex];
  const questionText = question.aiEnhanced || question.zh;
  
  const systemPrompt = `你是一位专业的AI面试官，正在对候选人进行${posName}岗位的${state.interviewType}。
候选人刚刚回答了问题："${questionText}"
候选人的回答是："${answer}"

请根据候选人的回答，给出一个简短的追问或反馈（1-2句话），引导候选人更深入地思考或补充。如果回答已经很完整，可以简单肯定并过渡到下一题。
语言偏好：${state.language === 'en' ? '英语' : state.language === 'mixed' ? '中文' : '中文'}。
请直接输出，不要添加前缀。`;

  return await callDeepSeek(systemPrompt, '请给出追问或反馈。');
}

async function moveToNextQuestion() {
  // 保存当前空答案（如果超时且未回答）
  const question = state.questions[state.currentQuestionIndex];
  const alreadyAnswered = state.answers.some(a => 
    a.questionZh === question.zh && a.questionEn === question.en
  );
  
  if (!alreadyAnswered) {
    state.answers.push({
      question: question.aiEnhanced || (state.language === 'en' ? question.en : question.zh),
      questionZh: question.zh,
      questionEn: question.en,
      answer: '(超时未回答)',
      timestamp: Date.now()
    });
  }
  
  if (state.currentQuestionIndex < state.questions.length - 1) {
    addDivider();
    state.currentQuestionIndex++;
    askQuestion();
  } else {
    if (state.isInterviewing) {
      endInterview();
    }
  }
}

// ---------- 结束面试 ----------
async function endInterview() {
  state.isInterviewing = false;
  clearInterval(state.timerInterval);
  
  showPage('report');
  showLoading(true, '正在生成反馈报告...');
  
  // 生成报告
  let reportData;
  if (state.apiKey) {
    try {
      reportData = await generateAIReport();
    } catch (e) {
      console.warn('AI报告生成失败，使用本地报告', e);
      reportData = generateLocalReport();
    }
  } else {
    reportData = generateLocalReport();
  }
  
  showLoading(false);
  renderReport(reportData);
  
  // 保存历史记录
  saveHistory(reportData);
}

function generateLocalReport() {
  const dimensions = ['逻辑表达', '专业度', '应变能力', '岗位匹配度', '英语能力'];
  const scores = {};
  dimensions.forEach(d => {
    scores[d] = Math.floor(Math.random() * 30) + 55; // 55-85
  });
  
  const totalScore = Math.round(
    Object.values(scores).reduce((a, b) => a + b, 0) / dimensions.length
  );
  
  return {
    totalScore,
    dimensions,
    scores,
    summary: '面试已完成。建议在专业知识和逻辑表达方面继续加强，多进行模拟练习提升面试表现。',
    feedback: dimensions.map(d => ({
      dimension: d,
      score: scores[d],
      comment: getDefaultComment(d, scores[d])
    }))
  };
}

function getDefaultComment(dimension, score) {
  const comments = {
    '逻辑表达': '回答结构清晰，建议在表达时更多地使用STAR法则来组织语言，使逻辑更加严密。',
    '专业度': '展现了不错的专业基础，建议进一步深化对行业趋势和前沿技术的学习。',
    '应变能力': '面对问题能够较好地应对，建议多进行压力场景下的模拟练习。',
    '岗位匹配度': '整体能力与岗位要求有一定匹配度，建议深入研究目标岗位的核心要求。',
    '英语能力': '英语表达基本流畅，建议多进行英语口语练习，提升专业英语词汇量。'
  };
  return comments[dimension] || '建议继续提升该项能力。';
}

async function generateAIReport() {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  
  // 构建对话摘要
  let qaSummary = state.answers.map((a, i) => {
    return `Q${i + 1}: ${a.questionZh}\nA${i + 1}: ${a.answer}`;
  }).join('\n\n');

  const systemPrompt = `你是一位资深的面试评估专家。请根据以下面试对话记录，对候选人进行5个维度的评分（满分100分）：
1. 逻辑表达 (Logic & Expression)
2. 专业度 (Professionalism)
3. 应变能力 (Adaptability)
4. 岗位匹配度 (Position Fit)
5. 英语能力 (English Ability)

岗位：${posName}
面试类型：${state.interviewType}

请严格按照以下JSON格式返回，不要添加任何其他内容：
{
  "totalScore": 80,
  "dimensions": ["逻辑表达", "专业度", "应变能力", "岗位匹配度", "英语能力"],
  "scores": {
    "逻辑表达": 80,
    "专业度": 75,
    "应变能力": 82,
    "岗位匹配度": 78,
    "英语能力": 70
  },
  "summary": "总体评价...",
  "feedback": [
    {"dimension": "逻辑表达", "score": 80, "comment": "具体评价..."},
    {"dimension": "专业度", "score": 75, "comment": "具体评价..."}
  ]
}`;

  const userPrompt = `面试对话记录：\n${qaSummary}\n\n请对候选人进行评估。`;

  try {
    const response = await callDeepSeek(systemPrompt, userPrompt);
    // 尝试解析JSON
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    console.warn('AI报告解析失败', e);
  }
  return generateLocalReport();
}

// ---------- 渲染报告 ----------
function renderReport(reportData) {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  const duration = Math.floor((Date.now() - state.interviewStartTime) / 60000);
  
  document.getElementById('report-meta').textContent = 
    `${posName} · ${state.interviewType} · 用时约${duration}分钟`;
  
  // 综合评分圆环
  const totalScore = reportData.totalScore;
  const circumference = 2 * Math.PI * 52; // r=52
  const dashOffset = circumference - (totalScore / 100) * circumference;
  const ring = document.getElementById('score-ring');
  ring.setAttribute('stroke-dasharray', `${circumference} ${circumference}`);
  ring.setAttribute('stroke-dashoffset', dashOffset);
  document.getElementById('score-text').textContent = totalScore;
  
  // 雷达图
  drawRadarChart(reportData.dimensions, reportData.scores);
  
  // 详细反馈
  const feedbackHtml = reportData.feedback.map(f => {
    const barColor = getScoreColor(f.score);
    return `
      <div class="feedback-item">
        <div class="feedback-dimension">
          <span>${f.dimension}</span>
          <span class="feedback-score">${f.score}</span>
        </div>
        <div class="feedback-bar">
          <div class="feedback-bar-fill" style="width:${f.score}%;background:${barColor}"></div>
        </div>
        <div class="feedback-comment">${f.comment}</div>
      </div>
    `;
  }).join('');
  
  document.getElementById('feedback-content').innerHTML = feedbackHtml + 
    `<div class="feedback-summary">${reportData.summary}</div>`;
  
  // 问答回顾
  const qaHtml = state.answers.map((a, i) => `
    <div class="qa-item">
      <div class="qa-question">Q${i + 1}: ${a.questionZh}</div>
      <div class="qa-answer">${escapeHtml(a.answer)}</div>
    </div>
  `).join('');
  
  document.getElementById('qa-content').innerHTML = qaHtml;
}

function drawRadarChart(dimensions, scores) {
  const canvas = document.getElementById('radar-chart');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = 120;
  const count = dimensions.length;
  const angleStep = (Math.PI * 2) / count;
  
  ctx.clearRect(0, 0, width, height);
  
  // 绘制网格
  for (let level = 1; level <= 5; level++) {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = angleStep * i - Math.PI / 2;
      const r = (radius / 5) * level;
      const x = centerX + r * Math.cos(angle);
      const y = centerY + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // 标签
    if (level === 5) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('100', centerX, centerY - radius - 4);
    }
  }
  
  // 绘制轴线
  for (let i = 0; i < count; i++) {
    const angle = angleStep * i - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle));
    ctx.strokeStyle = '#e5e7eb';
    ctx.stroke();
  }
  
  // 绘制数据区域
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const angle = angleStep * i - Math.PI / 2;
    const score = (scores[dimensions[i]] || 50) / 100;
    const r = radius * score;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
  ctx.fill();
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // 绘制数据点
  for (let i = 0; i < count; i++) {
    const angle = angleStep * i - Math.PI / 2;
    const score = (scores[dimensions[i]] || 50) / 100;
    const r = radius * score;
    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);
    
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
  }
  
  // 维度标签
  const colors = ['#6366f1', '#22c55e', '#f59e0b', '#ec4899', '#3b82f6'];
  for (let i = 0; i < count; i++) {
    const angle = angleStep * i - Math.PI / 2;
    const labelR = radius + 28;
    const x = centerX + labelR * Math.cos(angle);
    const y = centerY + labelR * Math.sin(angle);
    
    ctx.fillStyle = colors[i];
    ctx.font = 'bold 12px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dimensions[i], x, y);
    
    // 分数
    const scoreR = radius + 14;
    const sx = centerX + scoreR * Math.cos(angle);
    const sy = centerY + scoreR * Math.sin(angle);
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px -apple-system, sans-serif';
    ctx.fillText(scores[dimensions[i]], sx, sy);
  }
}

function getScoreColor(score) {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#6366f1';
  if (score >= 40) return '#f59e0b';
  return '#ef4444';
}

// ---------- 聊天功能 ----------
function addChatMessage(role, text, label) {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `chat-message ${role}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'chat-avatar';
  avatar.innerHTML = role === 'ai' 
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  
  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  
  if (label) {
    const labelSpan = document.createElement('span');
    labelSpan.className = 'question-number';
    labelSpan.textContent = label;
    bubble.appendChild(labelSpan);
  }
  
  bubble.appendChild(document.createTextNode(text));
  
  div.appendChild(avatar);
  div.appendChild(bubble);
  messages.appendChild(div);
  
  scrollToBottom();
}

function addSystemMessage(text) {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'chat-divider';
  div.innerHTML = `<span>${text}</span>`;
  messages.appendChild(div);
  scrollToBottom();
}

function addDivider() {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'chat-divider';
  div.innerHTML = '<span>下一题</span>';
  messages.appendChild(div);
  scrollToBottom();
}

function showTypingIndicator() {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'chat-message ai';
  div.id = 'typing-indicator-msg';
  div.innerHTML = `
    <div class="chat-avatar">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/></svg>
    </div>
    <div class="chat-bubble">
      <div class="typing-indicator">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  messages.appendChild(div);
  scrollToBottom();
}

function removeTypingIndicator() {
  const el = document.getElementById('typing-indicator-msg');
  if (el) el.remove();
}

function scrollToBottom() {
  const container = document.getElementById('chat-messages');
  setTimeout(() => {
    container.scrollTop = container.scrollHeight;
  }, 50);
}

function disableInput(disabled) {
  document.getElementById('chat-input').disabled = disabled;
  document.getElementById('btn-send').disabled = disabled;
}

function handleChatKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
}

// ---------- DeepSeek API ----------
async function callDeepSeek(systemPrompt, userPrompt) {
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${state.apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1024
    })
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `API请求失败: ${response.status}`);
  }
  
  const data = await response.json();
  return data.choices[0].message.content;
}

// ---------- 历史记录 ----------
function saveHistory(reportData) {
  const posName = state.position === 'custom' ? state.customPosition : state.position;
  const record = {
    id: Date.now(),
    date: new Date().toISOString(),
    position: posName,
    type: state.interviewType,
    totalScore: reportData.totalScore,
    dimensions: reportData.dimensions,
    scores: reportData.scores,
    summary: reportData.summary,
    feedback: reportData.feedback,
    answers: state.answers,
    duration: Math.floor((Date.now() - state.interviewStartTime) / 1000)
  };
  
  let history = [];
  try {
    history = JSON.parse(localStorage.getItem('interview_history') || '[]');
  } catch (e) {}
  
  history.unshift(record);
  // 最多保留50条
  if (history.length > 50) history = history.slice(0, 50);
  
  localStorage.setItem('interview_history', JSON.stringify(history));
}

function renderHistory() {
  const container = document.getElementById('history-list');
  let history = [];
  try {
    history = JSON.parse(localStorage.getItem('interview_history') || '[]');
  } catch (e) {}
  
  if (history.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <p>暂无面试记录</p>
      </div>`;
    return;
  }
  
  container.innerHTML = history.map(h => {
    const date = new Date(h.date);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    const mins = Math.floor(h.duration / 60);
    const secs = h.duration % 60;
    const durationStr = mins > 0 ? `${mins}分${secs}秒` : `${secs}秒`;
    
    return `
      <div class="history-card" onclick="viewHistoryDetail('${h.id}')">
        <div class="history-card-header">
          <div>
            <div class="history-card-position">${escapeHtml(h.position)}</div>
            <div class="history-card-date">${dateStr} · ${durationStr}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="history-card-type">${h.type}</span>
            <span class="history-card-score">${h.totalScore}分</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function viewHistoryDetail(id) {
  let history = [];
  try {
    history = JSON.parse(localStorage.getItem('interview_history') || '[]');
  } catch (e) {}
  
  const record = history.find(h => h.id === parseInt(id));
  if (!record) return;
  
  state.position = record.position;
  state.interviewType = record.type;
  state.answers = record.answers || [];
  state.interviewStartTime = record.date;
  
  showPage('report');
  renderReport({
    totalScore: record.totalScore,
    dimensions: record.dimensions,
    scores: record.scores,
    summary: record.summary,
    feedback: record.feedback
  });
}

function retryInterview() {
  goToPosition();
}

// ---------- 设置持久化 ----------
function saveSettingsToStorage() {
  const settings = {
    apiKey: state.apiKey,
    language: state.language
  };
  localStorage.setItem('interview_settings', JSON.stringify(settings));
}

function loadSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem('interview_settings') || '{}');
    if (settings.apiKey) state.apiKey = settings.apiKey;
    if (settings.language) state.language = settings.language;
  } catch (e) {}
}

function updateSettingsUI() {
  if (state.apiKey) {
    const apiInput = document.getElementById('api-key-input');
    if (apiInput) apiInput.value = state.apiKey;
    const modalInput = document.getElementById('modal-api-key');
    if (modalInput) modalInput.value = state.apiKey;
  }
}

// ---------- 辅助函数 ----------
function resetInterviewState() {
  clearInterval(state.timerInterval);
  state.isInterviewing = false;
  state.currentQuestionIndex = 0;
  state.answers = [];
  state.isAiTyping = false;
  document.getElementById('timer-display')?.classList.remove('warning');
}

function showLoading(show, text) {
  const overlay = document.getElementById('loading-overlay');
  if (show) {
    overlay.classList.remove('hidden');
    if (text) document.getElementById('loading-text').textContent = text;
  } else {
    overlay.classList.add('hidden');
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- 键盘快捷键 ----------
document.addEventListener('keydown', (e) => {
  // ESC 关闭弹窗
  if (e.key === 'Escape') {
    const modal = document.getElementById('settings-modal');
    if (!modal.classList.contains('hidden')) {
      toggleSettingsModal();
    }
  }
});