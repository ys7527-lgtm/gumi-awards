// 전역 변수
let awardData = [];
let filteredData = [];

// DOM 요소
const yearFilter = document.getElementById('yearFilter');
const monthFilter = document.getElementById('monthFilter');
const typeFilter = document.getElementById('typeFilter');
const categoryFilter = document.getElementById('categoryFilter');
const resetFilterBtn = document.getElementById('resetFilter');
const awardTableBody = document.getElementById('awardTableBody');
const monthlyAlert = document.getElementById('monthlyAlert');
const monthlySummary = document.getElementById('monthlySummary');

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    // 로컬 스토리지에서 데이터 로드
    const savedData = localStorage.getItem('awardData');
    if (savedData) {
        awardData = JSON.parse(savedData);
        filteredData = [...awardData];
        updateUI();
    }

    // 이벤트 리스너 등록
    yearFilter.addEventListener('change', applyFilters);
    monthFilter.addEventListener('change', applyFilters);
    typeFilter.addEventListener('change', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);
    resetFilterBtn.addEventListener('click', resetFilters);

    // 스토리지 이벤트 리스너 (관리자 페이지에서 데이터 변경 시 실시간 반영)
    window.addEventListener('storage', (e) => {
        if (e.key === 'awardData') {
            const newData = e.newValue ? JSON.parse(e.newValue) : [];
            awardData = newData;
            filteredData = [...awardData];
            updateUI();
            showSyncNotification();
        }
    });
});

// 실시간 동기화 알림
function showSyncNotification() {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #4caf50 0%, #66bb6a 100%);
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
    `;
    notification.innerHTML = '🔄 데이터가 동기화되었습니다';
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// 슬라이드 애니메이션 스타일 추가
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// 필터 적용
function applyFilters() {
    const yearValue = yearFilter.value;
    const monthValue = monthFilter.value;
    const typeValue = typeFilter.value;
    const categoryValue = categoryFilter.value;

    filteredData = awardData.filter(item => {
        const yearMatch = !yearValue || item.year.toString() === yearValue;
        const monthMatch = !monthValue || item.month.toString() === monthValue;
        const typeMatch = !typeValue || item.type === typeValue;
        const categoryMatch = !categoryValue || item.category === categoryValue;
        return yearMatch && monthMatch && typeMatch && categoryMatch;
    });

    updateUI();
}

// 필터 초기화
function resetFilters() {
    yearFilter.value = '';
    monthFilter.value = '';
    typeFilter.value = '';
    categoryFilter.value = '';
    filteredData = [...awardData];
    updateUI();
}

// UI 업데이트
function updateUI() {
    updateYearFilter();
    updateTable();
    updateStats();
    updateCategoryStats();
    updateMonthlyChart();
    checkMonthlyAlert();
    updateLastUpdate();
}

// 연도 필터 업데이트
function updateYearFilter() {
    const years = [...new Set(awardData.map(item => item.year))].sort((a, b) => b - a);
    const currentValue = yearFilter.value;
    
    yearFilter.innerHTML = '<option value="">전체</option>';
    years.forEach(year => {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year + '년';
        yearFilter.appendChild(option);
    });
    
    if (years.includes(parseInt(currentValue))) {
        yearFilter.value = currentValue;
    }
}

// 테이블 업데이트
function updateTable() {
    if (filteredData.length === 0) {
        awardTableBody.innerHTML = `
            <tr class="no-data">
                <td colspan="9">
                    <div class="empty-state">
                        <span class="empty-icon">📁</span>
                        <p>데이터가 없습니다</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    awardTableBody.innerHTML = filteredData.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${item.year}</td>
            <td>${item.month}월</td>
            <td><span class="${getTypeClass(item.type)}">${item.type}</span></td>
            <td><span class="${getCategoryClass(item.category)}">${item.category}</span></td>
            <td>${item.recipient}</td>
            <td>${item.department || '-'}</td>
            <td>${item.reason}</td>
            <td>${item.note || '-'}</td>
        </tr>
    `).join('');
}

// 수상유형별 CSS 클래스 반환
function getTypeClass(type) {
    switch (type) {
        case '개인': return 'type-personal';
        case '단체': return 'type-team';
        case '관리자': return 'type-admin';
        default: return '';
    }
}

// 수상부문별 CSS 클래스 반환
function getCategoryClass(category) {
    switch (category) {
        case 'AI·혁신': return 'category-ai';
        case '도전': return 'category-challenge';
        case '성장': return 'category-growth';
        case '협력': return 'category-coop';
        default: return '';
    }
}

// 통계 업데이트
function updateStats() {
    const total = filteredData.length;
    const personal = filteredData.filter(item => item.type === '개인').length;
    const team = filteredData.filter(item => item.type === '단체').length;
    const admin = filteredData.filter(item => item.type === '관리자').length;

    animateNumber('totalAwards', total);
    animateNumber('personalAwards', personal);
    animateNumber('teamAwards', team);
    animateNumber('adminAwards', admin);
}

// 숫자 애니메이션
function animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const startValue = parseInt(element.textContent) || 0;
    const duration = 500;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const currentValue = Math.floor(startValue + (targetValue - startValue) * progress);
        element.textContent = currentValue;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// 수상부문별 통계 업데이트
function updateCategoryStats() {
    const ai = filteredData.filter(item => item.category === 'AI·혁신').length;
    const challenge = filteredData.filter(item => item.category === '도전').length;
    const growth = filteredData.filter(item => item.category === '성장').length;
    const cooperation = filteredData.filter(item => item.category === '협력').length;

    document.getElementById('aiInnovation').textContent = ai;
    document.getElementById('challenge').textContent = challenge;
    document.getElementById('growth').textContent = growth;
    document.getElementById('cooperation').textContent = cooperation;
}

// 월별 차트 업데이트
function updateMonthlyChart() {
    const chartContainer = document.getElementById('monthlyChart');
    
    if (filteredData.length === 0) {
        chartContainer.innerHTML = '<p style="text-align: center; color: #5f6368;">데이터가 없습니다</p>';
        return;
    }

    // 월별 데이터 집계
    const monthlyStats = {};
    for (let i = 1; i <= 12; i++) {
        monthlyStats[i] = 0;
    }
    
    filteredData.forEach(item => {
        if (item.month >= 1 && item.month <= 12) {
            monthlyStats[item.month]++;
        }
    });

    const maxValue = Math.max(...Object.values(monthlyStats), 1);
    const maxBarHeight = 200;

    chartContainer.innerHTML = Object.entries(monthlyStats).map(([month, count]) => {
        const height = (count / maxValue) * maxBarHeight;
        return `
            <div class="chart-bar">
                <div class="chart-bar-value">${count}</div>
                <div class="chart-bar-fill" style="height: ${Math.max(height, count > 0 ? 20 : 0)}px;"></div>
                <div class="chart-bar-label">${month}월</div>
            </div>
        `;
    }).join('');
}

// 이달의 수상현황 체크
function checkMonthlyAlert() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;

    const monthlyAwards = awardData.filter(item => 
        item.year === currentYear && item.month === currentMonth
    );

    if (monthlyAwards.length > 0) {
        const personalCount = monthlyAwards.filter(item => item.type === '개인').length;
        const teamCount = monthlyAwards.filter(item => item.type === '단체').length;
        const adminCount = monthlyAwards.filter(item => item.type === '관리자').length;

        monthlySummary.innerHTML = `
            <strong>${currentMonth}월</strong> 수상 건수: <strong>${monthlyAwards.length}건</strong><br>
            개인 ${personalCount}건 | 단체 ${teamCount}건 | 관리자 ${adminCount}건
        `;
        monthlyAlert.classList.remove('hidden');
    } else {
        monthlyAlert.classList.add('hidden');
    }
}

// 마지막 업데이트 시간
function updateLastUpdate() {
    const now = new Date();
    const formatted = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    document.getElementById('lastUpdate').textContent = formatted;
}

// 샘플 데이터 로드 (개발용)
function loadSampleData() {
    awardData = [
        { id: 1, year: 2024, month: 1, type: '개인', category: 'AI·혁신', recipient: '홍길동', department: '개발1팀', reason: 'AI 기술 혁신에 기여', note: '' },
        { id: 2, year: 2024, month: 1, type: '단체', category: '협력', recipient: '개발1팀', department: '개발부서', reason: '팀 협력을 통한 프로젝트 성공', note: '' },
        { id: 3, year: 2024, month: 2, type: '개인', category: '도전', recipient: '김철수', department: 'EHS팀', reason: '어려운 과제 해결', note: '' },
        { id: 4, year: 2024, month: 2, type: '관리자', category: '성장', recipient: '박관리', department: '지원센터', reason: '팀 성과 향상 리더십', note: '' },
        { id: 5, year: 2024, month: 3, type: '개인', category: 'AI·혁신', recipient: '이영희', department: '개발2팀', reason: '프로세스 자동화 개선', note: '' },
        { id: 6, year: 2024, month: 3, type: '단체', category: '협력', recipient: 'EHS팀', department: '안전관리부', reason: '안전 관리 시스템 구축', note: '' },
        { id: 7, year: 2024, month: 4, type: '개인', category: '성장', recipient: '최수진', department: '지원센터', reason: '업무 효율성 개선', note: '' },
        { id: 8, year: 2024, month: 4, type: '단체', category: '도전', recipient: '지원센터', department: '구미지원센터', reason: '고객 만족도 향상', note: '' },
        { id: 9, year: 2026, month: 4, type: '개인', category: 'AI·혁신', recipient: '정혁신', department: '개발1팀', reason: '생성형 AI 활용 프로세스 개선', note: '' },
        { id: 10, year: 2026, month: 4, type: '단체', category: '협력', recipient: '구미팀', department: '구미지원센터', reason: '부서간 협업 강화', note: '' }
    ];
    
    filteredData = [...awardData];
    localStorage.setItem('awardData', JSON.stringify(awardData));
    updateUI();
}

// 개발용: 샘플 데이터 자동 로드
// 데이터가 없을 때만 샘플 데이터 로드
if (!localStorage.getItem('awardData')) {
    loadSampleData();
}