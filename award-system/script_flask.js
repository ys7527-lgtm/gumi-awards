// 전역 변수
let awardData = [];
let filteredData = [];

// API 기본 URL
const API_BASE = '/api';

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
    loadData();
    
    // 이벤트 리스너 등록
    yearFilter.addEventListener('change', applyFilters);
    monthFilter.addEventListener('change', applyFilters);
    typeFilter.addEventListener('change', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);
    resetFilterBtn.addEventListener('click', resetFilters);
});

// 서버에서 데이터 로드
async function loadData() {
    try {
        const response = await fetch(`${API_BASE}/awards`);
        awardData = await response.json();
        filteredData = [...awardData];
        updateUI();
    } catch (error) {
        console.error('데이터 로드 오류:', error);
    }
}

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