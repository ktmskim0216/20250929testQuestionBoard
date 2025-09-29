// 전역 변수
let questions = [];
let subjects = [];
let currentFilter = '';
let currentSearch = '';

// DOM 요소들
const questionsList = document.getElementById('questionsList');
const questionForm = document.getElementById('questionForm');
const subjectForm = document.getElementById('subjectForm');
const subjectsList = document.getElementById('subjectsList');
const subjectFilter = document.getElementById('subjectFilter');
const questionSubject = document.getElementById('questionSubject');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const modal = document.getElementById('questionModal');
const modalContent = document.getElementById('modalContent');
const closeModal = document.querySelector('.close');

// 탭 기능
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-tab');
        
        // 모든 탭 버튼과 콘텐츠에서 active 클래스 제거
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        // 선택된 탭 활성화
        btn.classList.add('active');
        document.getElementById(tabId).classList.add('active');
        
        // 탭별 초기화
        if (tabId === 'questions') {
            renderQuestions();
        } else if (tabId === 'subjects') {
            renderSubjects();
        }
    });
});

// 로컬 스토리지에서 데이터 로드
function loadData() {
    const savedQuestions = localStorage.getItem('questions');
    const savedSubjects = localStorage.getItem('subjects');
    
    if (savedQuestions) {
        questions = JSON.parse(savedQuestions);
    }
    
    if (savedSubjects) {
        subjects = JSON.parse(savedSubjects);
    } else {
        // 기본 교과목들
        subjects = [
            '수학', '영어', '국어', '과학', '사회', 
            '체육', '음악', '미술', '컴퓨터', '역사'
        ];
        saveSubjects();
    }
    
    updateSubjectSelects();
    renderQuestions();
    renderSubjects();
}

// 로컬 스토리지에 데이터 저장
function saveQuestions() {
    localStorage.setItem('questions', JSON.stringify(questions));
}

function saveSubjects() {
    localStorage.setItem('subjects', JSON.stringify(subjects));
}

// 교과목 선택 옵션 업데이트
function updateSubjectSelects() {
    const options = subjects.map(subject => 
        `<option value="${subject}">${subject}</option>`
    ).join('');
    
    subjectFilter.innerHTML = '<option value="">전체 교과목</option>' + options;
    questionSubject.innerHTML = '<option value="">교과목을 선택하세요</option>' + options;
}

// 질문 목록 렌더링
function renderQuestions() {
    let filteredQuestions = questions;
    
    // 교과목 필터링
    if (currentFilter) {
        filteredQuestions = filteredQuestions.filter(q => q.subject === currentFilter);
    }
    
    // 검색 필터링
    if (currentSearch) {
        const searchLower = currentSearch.toLowerCase();
        filteredQuestions = filteredQuestions.filter(q => 
            q.title.toLowerCase().includes(searchLower) ||
            q.content.toLowerCase().includes(searchLower) ||
            q.author.toLowerCase().includes(searchLower)
        );
    }
    
    if (filteredQuestions.length === 0) {
        questionsList.innerHTML = `
            <div class="empty-state">
                <h3>📝 질문이 없습니다</h3>
                <p>첫 번째 질문을 작성해보세요!</p>
            </div>
        `;
        return;
    }
    
    // 최신순으로 정렬
    filteredQuestions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    questionsList.innerHTML = filteredQuestions.map(question => `
        <div class="question-card" onclick="openQuestionModal(${question.id})">
            <div class="question-header">
                <div>
                    <div class="question-title">${question.title}</div>
                    <div class="question-subject">${question.subject}</div>
                </div>
                <div class="answer-count">답변 ${question.answers.length}개</div>
            </div>
            <div class="question-content">${question.content}</div>
            <div class="question-meta">
                <span class="question-author">👤 ${question.author}</span>
                <span class="question-date">📅 ${formatDate(question.date)}</span>
            </div>
        </div>
    `).join('');
}

// 교과목 목록 렌더링
function renderSubjects() {
    if (subjects.length === 0) {
        subjectsList.innerHTML = `
            <div class="empty-state">
                <h3>📚 교과목이 없습니다</h3>
                <p>새로운 교과목을 추가해보세요!</p>
            </div>
        `;
        return;
    }
    
    subjectsList.innerHTML = subjects.map(subject => `
        <div class="subject-item">
            <span class="subject-name">${subject}</span>
            <button class="delete-subject" onclick="deleteSubject('${subject}')">삭제</button>
        </div>
    `).join('');
}

// 날짜 포맷팅
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
        return '어제';
    } else if (diffDays < 7) {
        return `${diffDays}일 전`;
    } else {
        return date.toLocaleDateString('ko-KR');
    }
}

// 질문 모달 열기
function openQuestionModal(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;
    
    modalContent.innerHTML = `
        <div class="modal-question">
            <div class="modal-question-title">${question.title}</div>
            <div class="question-subject">${question.subject}</div>
            <div class="modal-question-content">${question.content}</div>
            <div class="modal-question-meta">
                <span class="question-author">👤 ${question.author}</span>
                <span class="question-date">📅 ${formatDate(question.date)}</span>
            </div>
        </div>
        
        <div class="answers-section">
            <h3>💬 답변 (${question.answers.length}개)</h3>
            ${question.answers.length === 0 ? 
                '<div class="empty-state"><p>아직 답변이 없습니다. 첫 번째 답변을 작성해보세요!</p></div>' :
                question.answers.map(answer => `
                    <div class="answer-item">
                        <div class="answer-content">${answer.content}</div>
                        <div class="answer-meta">
                            <span class="answer-author">👤 ${answer.author}</span>
                            <span class="answer-date">📅 ${formatDate(answer.date)}</span>
                        </div>
                    </div>
                `).join('')
            }
            
            <div class="add-answer-form">
                <h4>답변 작성</h4>
                <textarea id="answerContent" placeholder="답변을 입력하세요..."></textarea>
                <input type="text" id="answerAuthor" placeholder="이름을 입력하세요" style="width: 200px; margin-right: 10px;">
                <button onclick="addAnswer(${questionId})">답변 등록</button>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

// 답변 추가
function addAnswer(questionId) {
    const content = document.getElementById('answerContent').value.trim();
    const author = document.getElementById('answerAuthor').value.trim();
    
    if (!content || !author) {
        alert('답변 내용과 작성자를 모두 입력해주세요.');
        return;
    }
    
    const question = questions.find(q => q.id === questionId);
    if (!question) return;
    
    const newAnswer = {
        id: Date.now(),
        content: content,
        author: author,
        date: new Date().toISOString()
    };
    
    question.answers.push(newAnswer);
    saveQuestions();
    
    // 모달 새로고침
    openQuestionModal(questionId);
    
    // 질문 목록 새로고침
    renderQuestions();
}

// 교과목 삭제
function deleteSubject(subjectName) {
    if (confirm(`"${subjectName}" 교과목을 삭제하시겠습니까?\n이 교과목의 모든 질문도 함께 삭제됩니다.`)) {
        // 해당 교과목의 질문들도 삭제
        questions = questions.filter(q => q.subject !== subjectName);
        saveQuestions();
        
        // 교과목 삭제
        subjects = subjects.filter(s => s !== subjectName);
        saveSubjects();
        
        updateSubjectSelects();
        renderQuestions();
        renderSubjects();
    }
}

// 이벤트 리스너들
questionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('questionTitle').value.trim();
    const content = document.getElementById('questionContent').value.trim();
    const author = document.getElementById('questionAuthor').value.trim();
    const subject = document.getElementById('questionSubject').value;
    
    if (!title || !content || !author || !subject) {
        alert('모든 필드를 입력해주세요.');
        return;
    }
    
    const newQuestion = {
        id: Date.now(),
        title: title,
        content: content,
        author: author,
        subject: subject,
        date: new Date().toISOString(),
        answers: []
    };
    
    questions.unshift(newQuestion);
    saveQuestions();
    
    // 폼 초기화
    questionForm.reset();
    
    // 질문 목록 탭으로 이동
    document.querySelector('[data-tab="questions"]').click();
    
    // 질문 목록 새로고침
    renderQuestions();
    
    alert('질문이 성공적으로 등록되었습니다!');
});

subjectForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const subjectName = document.getElementById('subjectName').value.trim();
    
    if (!subjectName) {
        alert('교과목명을 입력해주세요.');
        return;
    }
    
    if (subjects.includes(subjectName)) {
        alert('이미 존재하는 교과목입니다.');
        return;
    }
    
    subjects.push(subjectName);
    saveSubjects();
    updateSubjectSelects();
    renderSubjects();
    
    // 폼 초기화
    subjectForm.reset();
    
    alert('교과목이 성공적으로 추가되었습니다!');
});

subjectFilter.addEventListener('change', (e) => {
    currentFilter = e.target.value;
    renderQuestions();
});

searchBtn.addEventListener('click', () => {
    currentSearch = searchInput.value.trim();
    renderQuestions();
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        currentSearch = searchInput.value.trim();
        renderQuestions();
    }
});

// 모달 닫기
closeModal.addEventListener('click', () => {
    modal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
    }
});

// 페이지 로드 시 데이터 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadData();
});
