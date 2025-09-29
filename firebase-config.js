// Firebase 설정 및 초기화
let db = null;
let firebaseInitialized = false;

// Firebase 설정 (실제 값으로 교체 필요)
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Firebase 초기화 함수
function initializeFirebase() {
    try {
        // Firebase가 이미 초기화되었는지 확인
        if (firebase.apps.length > 0) {
            console.log('Firebase already initialized');
            db = firebase.firestore();
            firebaseInitialized = true;
            return true;
        }

        // 설정값 검증
        if (!isValidFirebaseConfig(firebaseConfig)) {
            console.log('Invalid Firebase config, using local storage');
            return false;
        }

        // Firebase 초기화
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        
        // Firestore 설정
        db.settings({
            timestampsInSnapshots: true
        });

        firebaseInitialized = true;
        console.log('Firebase initialized successfully');
        return true;

    } catch (error) {
        console.error('Firebase initialization failed:', error);
        firebaseInitialized = false;
        return false;
    }
}

// Firebase 설정값 검증
function isValidFirebaseConfig(config) {
    const requiredFields = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
    
    for (const field of requiredFields) {
        if (!config[field] || config[field].includes('YOUR_') || config[field].trim() === '') {
            return false;
        }
    }
    return true;
}

// Firebase 연결 테스트
async function testFirebaseConnection() {
    if (!firebaseInitialized || !db) {
        return false;
    }

    try {
        // 간단한 읽기 테스트
        await db.collection('test').limit(1).get();
        console.log('Firebase connection test successful');
        return true;
    } catch (error) {
        console.error('Firebase connection test failed:', error);
        return false;
    }
}

// Firebase 초기화 실행
initializeFirebase();