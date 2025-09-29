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
            loadData();
        } else if (tabId === 'subjects') {
            loadData();
        }
    });
});

// 데이터 로드 함수들
async function loadData() {
    try {
        // Firebase 연결 테스트
        const firebaseConnected = await testFirebaseConnection();
        
        if (firebaseConnected) {
            console.log('Using Firebase for data storage');
            await Promise.all([
                loadQuestionsFromFirebase(),
                loadSubjectsFromFirebase()
            ]);
        } else {
            console.log('Using local storage for data storage');
            await Promise.all([
                loadQuestionsFromLocalStorage(),
                loadSubjectsFromLocalStorage()
            ]);
        }
    } catch (error) {
        console.error('데이터 로드 중 오류:', error);
        // 오류 발생 시 로컬 스토리지 사용
        await Promise.all([
            loadQuestionsFromLocalStorage(),
            loadSubjectsFromLocalStorage()
        ]);
    }
}

// Firebase에서 질문 로드
async function loadQuestionsFromFirebase() {
    try {
        const snapshot = await db.collection('questions').orderBy('date', 'desc').get();
        questions = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            questions.push({
                id: doc.id,
                ...data
            });
        });
        renderQuestions();
    } catch (error) {
        console.error('Firebase 질문 로드 실패:', error);
        throw error;
    }
}

// 로컬 스토리지에서 질문 로드
function loadQuestionsFromLocalStorage() {
    const savedQuestions = localStorage.getItem('questions');
    
    if (savedQuestions) {
        questions = JSON.parse(savedQuestions);
    } else {
        questions = [];
    }
    
    renderQuestions();
}

// Firebase에서 교과목 로드
async function loadSubjectsFromFirebase() {
    try {
        const snapshot = await db.collection('subjects').get();
        subjects = [];
        snapshot.forEach(doc => {
            subjects.push(doc.data().name);
        });
        
        // 기본 교과목이 없으면 추가
        if (subjects.length === 0) {
            await addDefaultSubjectsToFirebase();
        }
        
        updateSubjectSelects();
        renderSubjects();
    } catch (error) {
        console.error('Firebase 교과목 로드 실패:', error);
        throw error;
    }
}

// 로컬 스토리지에서 교과목 로드
function loadSubjectsFromLocalStorage() {
    const savedSubjects = localStorage.getItem('subjects');
    
    if (savedSubjects) {
        subjects = JSON.parse(savedSubjects);
    } else {
        // 기본 교과목들
        subjects = [
            '수학', '영어', '국어', '과학', '사회', 
            '체육', '음악', '미술', '컴퓨터', '역사'
        ];
        saveSubjectsToLocalStorage();
    }
    
    updateSubjectSelects();
    renderSubjects();
}

// Firebase에 기본 교과목 추가
async function addDefaultSubjectsToFirebase() {
    const defaultSubjects = [
        '수학', '영어', '국어', '과학', '사회', 
        '체육', '음악', '미술', '컴퓨터', '역사'
    ];
    
    const batch = db.batch();
    
    for (const subject of defaultSubjects) {
        const docRef = db.collection('subjects').doc();
        batch.set(docRef, { name: subject });
    }
    
    await batch.commit();
    subjects = defaultSubjects;
}

// 로컬 스토리지에 교과목 저장
function saveSubjectsToLocalStorage() {
    localStorage.setItem('subjects', JSON.stringify(subjects));
}

// 로컬 스토리지에 질문 저장
function saveQuestionsToLocalStorage() {
    localStorage.setItem('questions', JSON.stringify(questions));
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
    
    questionsList.innerHTML = filteredQuestions.map(question => `
        <div class="question-card" onclick="openQuestionModal('${question.id}')">
            <div class="question-header">
                <div>
                    <div class="question-title">${question.title}</div>
                    <div class="question-subject">${question.subject}</div>
                </div>
                <div class="answer-count">답변 ${question.answers ? question.answers.length : 0}개</div>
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
async function openQuestionModal(questionId) {
    try {
        let question;
        
        // Firebase 연결 상태에 따라 다른 방식으로 질문 로드
        if (firebaseInitialized && db) {
            const doc = await db.collection('questions').doc(questionId).get();
            if (!doc.exists) {
                showError('질문을 찾을 수 없습니다.');
                return;
            }
            question = { id: doc.id, ...doc.data() };
        } else {
            question = questions.find(q => q.id == questionId);
            if (!question) {
                showError('질문을 찾을 수 없습니다.');
                return;
            }
        }
        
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
                <h3>💬 답변 (${question.answers ? question.answers.length : 0}개)</h3>
                ${question.answers && question.answers.length > 0 ? 
                    question.answers.map(answer => `
                        <div class="answer-item">
                            <div class="answer-content">${answer.content}</div>
                            <div class="answer-meta">
                                <span class="answer-author">👤 ${answer.author}</span>
                                <span class="answer-date">📅 ${formatDate(answer.date)}</span>
                            </div>
                        </div>
                    `).join('') :
                    '<div class="empty-state"><p>아직 답변이 없습니다. 첫 번째 답변을 작성해보세요!</p></div>'
                }
                
                <div class="add-answer-form">
                    <h4>답변 작성</h4>
                    <textarea id="answerContent" placeholder="답변을 입력하세요..."></textarea>
                    <input type="text" id="answerAuthor" placeholder="이름을 입력하세요" style="width: 200px; margin-right: 10px;">
                    <button onclick="addAnswer('${questionId}')">답변 등록</button>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
    } catch (error) {
        console.error('질문 모달 열기 중 오류:', error);
        showError('질문을 불러오는 중 오류가 발생했습니다.');
    }
}

// 답변 추가
async function addAnswer(questionId) {
    const content = document.getElementById('answerContent').value.trim();
    const author = document.getElementById('answerAuthor').value.trim();
    
    if (!content || !author) {
        alert('답변 내용과 작성자를 모두 입력해주세요.');
        return;
    }
    
    try {
        const newAnswer = {
            content: content,
            author: author,
            date: new Date().toISOString()
        };
        
        if (firebaseInitialized && db) {
            // Firebase 사용
            const questionRef = db.collection('questions').doc(questionId);
            const questionDoc = await questionRef.get();
            
            if (!questionDoc.exists) {
                showError('질문을 찾을 수 없습니다.');
                return;
            }
            
            const question = questionDoc.data();
            const answers = question.answers || [];
            answers.push(newAnswer);
            
            await questionRef.update({
                answers: answers
            });
        } else {
            // 로컬 스토리지 사용
            const question = questions.find(q => q.id == questionId);
            if (!question) {
                showError('질문을 찾을 수 없습니다.');
                return;
            }
            
            if (!question.answers) {
                question.answers = [];
            }
            question.answers.push(newAnswer);
            saveQuestionsToLocalStorage();
        }
        
        // 모달 새로고침
        await openQuestionModal(questionId);
        
        // 질문 목록 새로고침
        await loadData();
        
        // 입력 필드 초기화
        document.getElementById('answerContent').value = '';
        document.getElementById('answerAuthor').value = '';
        
    } catch (error) {
        console.error('답변 추가 중 오류:', error);
        showError('답변을 추가하는 중 오류가 발생했습니다.');
    }
}

// 교과목 삭제
async function deleteSubject(subjectName) {
    if (confirm(`"${subjectName}" 교과목을 삭제하시겠습니까?\n이 교과목의 모든 질문도 함께 삭제됩니다.`)) {
        try {
            if (firebaseInitialized && db) {
                // Firebase 사용
                const questionsSnapshot = await db.collection('questions').where('subject', '==', subjectName).get();
                const subjectsSnapshot = await db.collection('subjects').where('name', '==', subjectName).get();
                
                const batch = db.batch();
                
                questionsSnapshot.forEach(doc => {
                    batch.delete(doc.ref);
                });
                
                subjectsSnapshot.forEach(doc => {
                    batch.delete(doc.ref);
                });
                
                await batch.commit();
            } else {
                // 로컬 스토리지 사용
                questions = questions.filter(q => q.subject !== subjectName);
                saveQuestionsToLocalStorage();
            }
            
            // 로컬 데이터 업데이트
            subjects = subjects.filter(s => s !== subjectName);
            
            updateSubjectSelects();
            renderQuestions();
            renderSubjects();
            
        } catch (error) {
            console.error('교과목 삭제 중 오류:', error);
            showError('교과목을 삭제하는 중 오류가 발생했습니다.');
        }
    }
}

// 오류 메시지 표시
function showError(message) {
    alert(message);
}

// 질문 등록 이벤트 리스너
questionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('questionTitle').value.trim();
    const content = document.getElementById('questionContent').value.trim();
    const author = document.getElementById('questionAuthor').value.trim();
    const subject = document.getElementById('questionSubject').value;
    
    if (!title || !content || !author || !subject) {
        alert('모든 필드를 입력해주세요.');
        return;
    }
    
    try {
        const newQuestion = {
            title: title,
            content: content,
            author: author,
            subject: subject,
            date: new Date().toISOString(),
            answers: []
        };
        
        if (firebaseInitialized && db) {
            // Firebase 사용
            await db.collection('questions').add(newQuestion);
        } else {
            // 로컬 스토리지 사용
            newQuestion.id = Date.now();
            questions.unshift(newQuestion);
            saveQuestionsToLocalStorage();
        }
        
        // 폼 초기화
        questionForm.reset();
        
        // 질문 목록 탭으로 이동
        document.querySelector('[data-tab="questions"]').click();
        
        // 질문 목록 새로고침
        await loadData();
        
        alert('질문이 성공적으로 등록되었습니다!');
        
    } catch (error) {
        console.error('질문 등록 중 오류:', error);
        showError('질문을 등록하는 중 오류가 발생했습니다.');
    }
});

// 교과목 추가 이벤트 리스너
subjectForm.addEventListener('submit', async (e) => {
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
    
    try {
        if (firebaseInitialized && db) {
            // Firebase 사용
            await db.collection('subjects').add({
                name: subjectName
            });
        } else {
            // 로컬 스토리지 사용
            subjects.push(subjectName);
            saveSubjectsToLocalStorage();
        }
        
        subjects.push(subjectName);
        updateSubjectSelects();
        renderSubjects();
        
        // 폼 초기화
        subjectForm.reset();
        
        alert('교과목이 성공적으로 추가되었습니다!');
        
    } catch (error) {
        console.error('교과목 추가 중 오류:', error);
        showError('교과목을 추가하는 중 오류가 발생했습니다.');
    }
});

// 필터 및 검색 이벤트 리스너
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

// 모달 닫기 이벤트 리스너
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